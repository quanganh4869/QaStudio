from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.configuration.settings import get_settings
from app.core.security.crypto import (
    compute_email_blind_index,
    decrypt_email,
    encrypt_email,
    generate_opaque_token,
    hash_password,
    hash_token,
    is_admin_email,
    mask_email,
    mask_ip,
    needs_password_rehash,
    verify_password,
)
from app.core.security.jwt import create_access_token
from app.db.models import (
    ActivityLog,
    Character,
    GameRestriction,
    LoginHistory,
    PasswordResetToken,
    PlayHistory,
    PlayerFavorite,
    User,
    UserSession,
)
from app.services.admin_service import AdminService
from app.db.models.user import utcnow

MAX_FAILED_LOGIN_ATTEMPTS = 5
ACCOUNT_LOCKOUT_MINUTES = 15
PASSWORD_RESET_TTL_MINUTES = 30


class AuthService:
    @staticmethod
    async def build_user_payload(db: AsyncSession, user: User, email_plain: str) -> dict:
        char = (
            await db.execute(select(Character).where(Character.user_id == user.id))
        ).scalar_one_or_none()
        favs = (
            await db.execute(select(PlayerFavorite.game_id).where(PlayerFavorite.user_id == user.id))
        ).scalars().all()
        hist_rows = (
            await db.execute(
                select(PlayHistory)
                .where(PlayHistory.user_id == user.id)
                .order_by(PlayHistory.last_played_at.desc())
            )
        ).scalars().all()

        restricted = (await db.scalars(
            select(GameRestriction.game_id).where(GameRestriction.user_id == user.id)
        )).all()
        admin = bool(user.is_admin and is_admin_email(email_plain))
        library = list(dict.fromkeys([*favs, *(h.game_id for h in hist_rows)]))
        character_dict = (
            {
                "name": char.name,
                "bodyType": char.body_type,
                "face": char.face,
                "hairstyle": char.hairstyle,
                "hairColor": char.hair_color,
                "skinTone": char.skin_tone,
                "eyes": char.eyes,
                "outfit": char.outfit,
                "accessory": char.accessory,
            }
            if char
            else None
        )

        return {
            "id": user.id,
            "displayName": user.display_name,
            "email": email_plain,
            "emailMasked": user.email_masked,
            "role": "admin" if admin else "user",
            "isAdmin": admin,
            "adminRole": "admin" if admin else None,
            "restrictedGames": list(restricted),
            "hasCharacter": bool(char and char.is_confirmed),
            "character": character_dict,
            "level": user.level,
            "xpPercent": user.xp_percent,
            "favorites": list(favs),
            "library": library,
            "history": [
                {
                    "gameId": h.game_id,
                    "lastPlayed": h.last_played_at.isoformat(),
                    "sessions": h.sessions_count,
                    "bestScore": h.best_score,
                }
                for h in hist_rows
            ],
        }

    @staticmethod
    async def _issue_session_tokens(
        db: AsyncSession,
        user: User,
        email_plain: str,
        client_ip: str,
        user_agent: str,
    ) -> dict:
        settings = get_settings()
        refresh_raw = generate_opaque_token(32)
        expires_at = utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

        sess = UserSession(
            user_id=user.id,
            refresh_token_hash=hash_token(refresh_raw),
            status="active",
            ip_masked=mask_ip(client_ip),
            user_agent=user_agent[:250],
            expires_at=expires_at,
        )
        db.add(sess)
        db.add(ActivityLog(user_id=user.id, action="login"))
        admin = user.is_admin and is_admin_email(email_plain)
        user.role = "admin" if admin else "user"
        user.admin_role = "admin" if admin else None
        user.is_admin = admin
        user.last_login_at = utcnow()
        user.updated_at = utcnow()
        await db.commit()
        await db.refresh(sess)

        admin_flag = bool(user.is_admin and is_admin_email(email_plain))
        access_token, expires_in = create_access_token(
            user_id=user.id,
            session_id=sess.id,
            role="admin" if admin_flag else "user",
            is_admin=admin_flag,
        )
        user_payload = await AuthService.build_user_payload(db, user, email_plain)
        return {
            "accessToken": access_token,
            "refreshToken": refresh_raw,
            "tokenType": "Bearer",
            "expiresIn": expires_in,
            "sessionId": sess.id,
            "user": user_payload,
        }

    @staticmethod
    async def register(
        db: AsyncSession,
        *,
        email: str,
        password: str,
        display_name: str,
        client_ip: str,
        user_agent: str,
    ) -> dict:
        blind_idx = compute_email_blind_index(email)
        existing = (
            await db.execute(select(User).where(User.email_blind_index == blind_idx))
        ).scalar_one_or_none()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists",
            )

        if is_admin_email(email):
            raise HTTPException(403, "Email quản trị cần đăng nhập Google đã xác minh.")
        pw_hash = await run_in_threadpool(hash_password, password)
        user = User(
            display_name=display_name.strip(),
            email_encrypted=encrypt_email(email),
            email_blind_index=blind_idx,
            email_masked=mask_email(email),
            password_hash=pw_hash,
            provider="password",
            status="active",
        )
        db.add(user)
        await db.flush()

        db.add(ActivityLog(user_id=user.id, action="register"))
        # Default unconfirmed character scaffold
        db.add(Character(user_id=user.id, name=display_name.strip()[:40], is_confirmed=False))
        await db.commit()
        await db.refresh(user)

        return await AuthService._issue_session_tokens(
            db, user, decrypt_email(user.email_encrypted), client_ip, user_agent
        )

    @staticmethod
    async def login(
        db: AsyncSession,
        *,
        email: str,
        password: str,
        client_ip: str,
        user_agent: str,
    ) -> dict:
        await AdminService.expire_bans(db)
        blind_idx = compute_email_blind_index(email)
        ip_masked = mask_ip(client_ip)
        ua_short = user_agent[:250]
        user = (
            await db.execute(select(User).where(User.email_blind_index == blind_idx))
        ).scalar_one_or_none()

        now = utcnow()
        if user and user.locked_until:
            locked_until = user.locked_until
            if locked_until.tzinfo is None:
                locked_until = locked_until.replace(tzinfo=timezone.utc)
            if locked_until > now:
                db.add(
                    LoginHistory(
                        user_id=user.id,
                        email_blind_index=blind_idx,
                        provider="password",
                        success=False,
                        failure_reason="account_locked",
                        ip_masked=ip_masked,
                        user_agent=ua_short,
                    )
                )
                await db.commit()
                raise HTTPException(
                    status_code=status.HTTP_423_LOCKED,
                    detail="Account temporarily locked due to too many failed login attempts",
                )
            # Lockout expired -> reset counter
            user.failed_login_attempts = 0
            user.locked_until = None

        password_ok = (
            await run_in_threadpool(verify_password, password, user.password_hash)
            if user
            else False
        )
        if not user or not password_ok:
            if user:
                user.failed_login_attempts += 1
                if user.failed_login_attempts >= MAX_FAILED_LOGIN_ATTEMPTS:
                    user.locked_until = now + timedelta(minutes=ACCOUNT_LOCKOUT_MINUTES)
                user.updated_at = now
            db.add(
                LoginHistory(
                    user_id=user.id if user else None,
                    email_blind_index=blind_idx,
                    provider="password",
                    success=False,
                    failure_reason="invalid_credentials",
                    ip_masked=ip_masked,
                    user_agent=ua_short,
                )
            )
            await db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        if user.status != "active":
            db.add(
                LoginHistory(
                    user_id=user.id,
                    email_blind_index=blind_idx,
                    provider="password",
                    success=False,
                    failure_reason="account_suspended",
                    ip_masked=ip_masked,
                    user_agent=ua_short,
                )
            )
            await db.commit()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is suspended",
            )

        # Reset lockout state on success
        user.failed_login_attempts = 0
        user.locked_until = None
        db.add(
            LoginHistory(
                user_id=user.id,
                email_blind_index=blind_idx,
                provider="password",
                success=True,
                ip_masked=ip_masked,
                user_agent=ua_short,
            )
        )

        # Transparently rehash if Argon2 parameters upgraded
        if needs_password_rehash(user.password_hash):
            user.password_hash = await run_in_threadpool(hash_password, password)

        email_plain = decrypt_email(user.email_encrypted)
        return await AuthService._issue_session_tokens(db, user, email_plain, client_ip, user_agent)

    @staticmethod
    async def refresh(db: AsyncSession, *, refresh_token: str) -> dict:
        token_digest = hash_token(refresh_token)
        sess = (
            await db.execute(
                select(UserSession).where(UserSession.refresh_token_hash == token_digest)
            )
        ).scalar_one_or_none()

        # Reuse detection: if an already-rotated token is presented again, revoke ALL sessions for that user
        if not sess:
            reused = (
                await db.execute(
                    select(UserSession).where(UserSession.previous_refresh_hash == token_digest)
                )
            ).scalar_one_or_none()
            if reused:
                await db.execute(
                    update(UserSession)
                    .where(UserSession.user_id == reused.user_id, UserSession.status == "active")
                    .values(status="revoked", revoked_at=utcnow())
                )
                await db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or revoked refresh token",
            )

        now = datetime.now(timezone.utc)
        expires_at = sess.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)

        if sess.status != "active" or expires_at <= now:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session expired or revoked",
            )

        user = (await db.execute(select(User).where(User.id == sess.user_id))).scalar_one_or_none()
        if not user or user.status != "active":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is inactive",
            )

        # Rotate refresh token
        new_refresh_raw = generate_opaque_token(32)
        sess.previous_refresh_hash = sess.refresh_token_hash
        sess.refresh_token_hash = hash_token(new_refresh_raw)
        sess.last_activity_at = utcnow()
        await db.commit()

        email_plain = decrypt_email(user.email_encrypted)
        admin_flag = bool(user.is_admin and is_admin_email(email_plain))
        access_token, expires_in = create_access_token(
            user_id=user.id,
            session_id=sess.id,
            role="admin" if admin_flag else "user",
            is_admin=admin_flag,
        )
        return {
            "accessToken": access_token,
            "refreshToken": new_refresh_raw,
            "tokenType": "Bearer",
            "expiresIn": expires_in,
            "sessionId": sess.id,
            "user": await AuthService.build_user_payload(db, user, email_plain),
        }

    @staticmethod
    async def login_or_register_google(
        db: AsyncSession,
        *,
        email: str,
        display_name: str,
        client_ip: str,
        user_agent: str,
    ) -> tuple[dict, bool]:
        """Find or create a user from a verified Google OAuth profile.
        Returns (session_payload, is_new_user).
        """
        await AdminService.expire_bans(db)
        blind_idx = compute_email_blind_index(email)
        user = (
            await db.execute(select(User).where(User.email_blind_index == blind_idx))
        ).scalar_one_or_none()

        is_new_user = False
        admin_allowed = is_admin_email(email)

        if not user:
            is_new_user = True
            clean_name = (display_name or email.split("@", 1)[0]).strip()[:80]
            user = User(
                display_name=clean_name,
                email_encrypted=encrypt_email(email),
                email_blind_index=blind_idx,
                email_masked=mask_email(email),
                # Random unguessable Argon2id hash for OAuth-only account
                password_hash=hash_password(generate_opaque_token(32)),
                provider="google",
                status="active",
                role="admin" if admin_allowed else "user",
                is_admin=admin_allowed,
                admin_role="admin" if admin_allowed else None,
            )
            db.add(user)
            await db.flush()
            db.add(ActivityLog(user_id=user.id, action="register"))
            db.add(Character(user_id=user.id, name=clean_name[:40], is_confirmed=False))
            await db.commit()
            await db.refresh(user)
        else:
            if user.status != "active":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Account is suspended",
                )
            # Never elevate an unverified password account through account linking.
            if user.provider == "google":
                user.is_admin = admin_allowed

        email_plain = decrypt_email(user.email_encrypted)
        payload = await AuthService._issue_session_tokens(
            db, user, email_plain, client_ip, user_agent
        )
        return payload, is_new_user

    @staticmethod
    async def logout(db: AsyncSession, session: UserSession) -> None:
        db.add(ActivityLog(user_id=session.user_id, action="logout"))
        session.status = "revoked"
        session.revoked_at = utcnow()
        await db.commit()

    @staticmethod
    async def logout_all(db: AsyncSession, user: User) -> int:
        now = utcnow()
        result = await db.execute(
            update(UserSession)
            .where(UserSession.user_id == user.id, UserSession.status == "active")
            .values(status="revoked", revoked_at=now)
        )
        db.add(ActivityLog(user_id=user.id, action="logout_all"))
        await db.commit()
        return int(result.rowcount or 0)

    @staticmethod
    async def change_password(
        db: AsyncSession,
        *,
        user: User,
        current_session: UserSession,
        current_password: str,
        new_password: str,
    ) -> dict:
        if user.provider != "password":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password change is only available for password-based accounts",
            )
        valid = await run_in_threadpool(verify_password, current_password, user.password_hash)
        if not valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect",
            )
        now = utcnow()
        user.password_hash = await run_in_threadpool(hash_password, new_password)
        user.failed_login_attempts = 0
        user.locked_until = None
        user.updated_at = now
        res = await db.execute(
            update(UserSession)
            .where(
                UserSession.user_id == user.id,
                UserSession.status == "active",
                UserSession.id != current_session.id,
            )
            .values(status="revoked", revoked_at=now)
        )
        db.add(ActivityLog(user_id=user.id, action="password_change"))
        await db.commit()
        return {"changed": True, "revokedOtherSessions": int(res.rowcount or 0)}

    @staticmethod
    async def request_password_reset(db: AsyncSession, *, email: str) -> str | None:
        blind_idx = compute_email_blind_index(email)
        user = (
            await db.execute(select(User).where(User.email_blind_index == blind_idx))
        ).scalar_one_or_none()
        if not user or user.status != "active":
            return None

        raw_token = generate_opaque_token(32)
        token_record = PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            purpose="reset_password",
            expires_at=utcnow() + timedelta(minutes=PASSWORD_RESET_TTL_MINUTES),
        )
        db.add(token_record)
        db.add(ActivityLog(user_id=user.id, action="password_reset_requested"))
        await db.commit()
        return raw_token

    @staticmethod
    async def reset_password(db: AsyncSession, *, raw_token: str, new_password: str) -> dict:
        token_digest = hash_token(raw_token)
        record = (
            await db.execute(
                select(PasswordResetToken).where(
                    PasswordResetToken.token_hash == token_digest,
                    PasswordResetToken.purpose == "reset_password",
                )
            )
        ).scalar_one_or_none()

        now = utcnow()
        if not record or record.used_at is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or already used password reset token",
            )
        expires_at = record.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= now:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset token has expired",
            )

        user = await db.get(User, record.user_id)
        if not user or user.status != "active":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is inactive",
            )

        user.password_hash = await run_in_threadpool(hash_password, new_password)
        user.provider = "password"
        user.failed_login_attempts = 0
        user.locked_until = None
        user.updated_at = now
        record.used_at = now

        await db.execute(
            update(UserSession)
            .where(UserSession.user_id == user.id, UserSession.status == "active")
            .values(status="revoked", revoked_at=now)
        )
        db.add(ActivityLog(user_id=user.id, action="password_reset_completed"))
        await db.commit()
        return {"reset": True}
