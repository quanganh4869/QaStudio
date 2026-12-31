from __future__ import annotations

from datetime import timedelta

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security.crypto import decrypt_email, is_admin_email
from app.db.models import (
    AuditLog,
    FeatureFlag,
    GameRecord,
    PlayerBan,
    User,
    UserReport,
    UserSession,
)
from app.db.models.user import utcnow


class AdminService:
    @staticmethod
    async def expire_bans(db: AsyncSession) -> None:
        now = utcnow()
        expired = (await db.scalars(select(PlayerBan.user_id).where(
            PlayerBan.lifted_at.is_(None), PlayerBan.expires <= now
        ).with_for_update())).all()
        if expired:
            await db.execute(update(PlayerBan).where(
                PlayerBan.lifted_at.is_(None), PlayerBan.expires <= now,
                PlayerBan.user_id.in_(expired)
            ).values(lifted_at=now))
            await db.execute(update(User).where(
                User.id.in_(expired), User.status == "suspended"
            ).values(status="active", updated_at=now))
            await db.commit()

    @staticmethod
    async def write_audit(
        db: AsyncSession,
        *,
        actor: User,
        action: str,
        target_resource: str,
        target_id: str,
        reason: str,
        request_id: str = "",
    ) -> AuditLog:
        entry = AuditLog(
            actor_user_id=actor.id,
            actor_role="admin",
            action=action,
            target_resource=target_resource,
            target_id=target_id,
            reason=reason,
            request_id=request_id,
            result="success",
        )
        db.add(entry)
        return entry

    @staticmethod
    async def get_overview(db: AsyncSession) -> dict:
        total_users = (await db.execute(select(func.count(User.id)))).scalar_one()
        suspended_users = (
            await db.execute(select(func.count(User.id)).where(User.status == "suspended"))
        ).scalar_one()
        active_sessions = (
            await db.execute(
                select(func.count(UserSession.id)).where(UserSession.status == "active", UserSession.expires_at > utcnow())
            )
        ).scalar_one()
        total_games = (await db.execute(select(func.count(GameRecord.id)))).scalar_one()
        published_games = (
            await db.execute(
                select(func.count(GameRecord.id)).where(GameRecord.publication_status == "Published")
            )
        ).scalar_one()
        open_reports = (
            await db.execute(
                select(func.count(UserReport.id)).where(UserReport.status != "Resolved")
            )
        ).scalar_one()

        recent_audit = (
            await db.execute(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(10))
        ).scalars().all()

        return {
            "metrics": {
                "totalUsers": total_users,
                "suspendedUsers": suspended_users,
                "activeSessions": active_sessions,
                "totalGames": total_games,
                "publishedGames": published_games,
                "openReports": open_reports,
            },
            "recentAudit": [
                {
                    "auditId": a.id,
                    "actorRole": a.actor_role,
                    "action": a.action,
                    "targetResource": a.target_resource,
                    "targetId": a.target_id,
                    "reason": a.reason,
                    "timestamp": a.created_at.isoformat(),
                }
                for a in recent_audit
            ],
        }

    @staticmethod
    async def list_users(db: AsyncSession, reveal_email: bool = False) -> list[dict]:
        active = (
            select(UserSession.user_id, func.count().label("count"))
            .where(UserSession.status == "active", UserSession.expires_at > utcnow())
            .group_by(UserSession.user_id).subquery()
        )
        rows = await db.execute(
            select(User, active.c.count).outerjoin(active, User.id == active.c.user_id)
            .order_by(User.created_at.desc())
        )
        result = []
        for u, sess_count in rows:
            admin = u.is_admin and is_admin_email(decrypt_email(u.email_encrypted))
            result.append(
                {
                    "id": u.id,
                    "displayName": u.display_name,
                    "email": decrypt_email(u.email_encrypted) if reveal_email else u.email_masked,
                    "emailMasked": u.email_masked,
                    "status": u.status,
                    "provider": u.provider,
                    "role": "admin" if admin else "user",
                    "isAdmin": admin,
                    "activeSessionCount": sess_count or 0,
                    "registeredAt": u.created_at.isoformat(),
                    "lastLogin": u.last_login_at.isoformat() if u.last_login_at else None,
                }
            )
        return result

    @staticmethod
    async def toggle_user_suspension(
        db: AsyncSession,
        *,
        actor: User,
        target_user_id: str,
        suspended: bool | None = None,
        hours: int | None = None,
        reason: str,
        request_id: str,
    ) -> dict:
        await AdminService.expire_bans(db)
        target = await db.get(User, target_user_id, with_for_update=True)
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        if target.id == actor.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot suspend your own administrator account",
            )

        next_status = "active" if target.status == "suspended" else "suspended"
        if suspended is not None and suspended == (target.status == "suspended"):
            raise HTTPException(409, "Trạng thái đã thay đổi. Hãy tải lại dữ liệu.")
        target.status = next_status
        target.updated_at = utcnow()

        if next_status == "suspended":
            db.add(PlayerBan(user_id=target.id, reason=reason,
                             expires=utcnow() + timedelta(hours=hours) if hours else None))
            await db.execute(
                update(UserSession)
                .where(UserSession.user_id == target.id, UserSession.status == "active")
                .values(status="revoked", revoked_at=utcnow())
            )

        else:
            await db.execute(update(PlayerBan).where(
                PlayerBan.user_id == target.id, PlayerBan.lifted_at.is_(None)
            ).values(lifted_at=utcnow()))

        await AdminService.write_audit(
            db,
            actor=actor,
            action="users.suspend" if next_status == "suspended" else "users.restore",
            target_resource="user",
            target_id=target.id,
            reason=reason,
            request_id=request_id,
        )
        await db.commit()
        return {"id": target.id, "status": target.status}

    @staticmethod
    async def list_sessions(db: AsyncSession) -> list[dict]:
        rows = (
            await db.execute(
                select(UserSession).order_by(UserSession.created_at.desc()).limit(100)
            )
        ).scalars().all()
        return [
            {
                "id": s.id,
                "userId": s.user_id,
                "type": s.session_type,
                "status": s.status,
                "ipMasked": s.ip_masked,
                "userAgent": s.user_agent,
                "createdAt": s.created_at.isoformat(),
                "lastActivity": s.last_activity_at.isoformat(),
                "expiresAt": s.expires_at.isoformat(),
            }
            for s in rows
        ]

    @staticmethod
    async def revoke_session(
        db: AsyncSession, *, actor: User, session_id: str, reason: str, request_id: str
    ) -> dict:
        sess = (
            await db.execute(select(UserSession).where(UserSession.id == session_id))
        ).scalar_one_or_none()
        if not sess:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

        sess.status = "revoked"
        sess.revoked_at = utcnow()
        await AdminService.write_audit(
            db,
            actor=actor,
            action="sessions.revoke",
            target_resource="session",
            target_id=sess.id,
            reason=reason,
            request_id=request_id,
        )
        await db.commit()
        return {"id": sess.id, "status": sess.status}

    @staticmethod
    async def update_game_status(
        db: AsyncSession,
        *,
        actor: User,
        game_id: str,
        new_status: str,
        reason: str,
        request_id: str,
    ) -> dict:
        game = (
            await db.execute(select(GameRecord).where(GameRecord.id == game_id))
        ).scalar_one_or_none()
        if not game:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")

        previous = game.publication_status
        game.publication_status = new_status
        game.updated_at = utcnow()
        await AdminService.write_audit(
            db,
            actor=actor,
            action=f"games.{previous}.{new_status}",
            target_resource="game",
            target_id=game.id,
            reason=reason,
            request_id=request_id,
        )
        await db.commit()
        return {"id": game.id, "status": game.publication_status}

    @staticmethod
    async def list_reports(db: AsyncSession) -> list[dict]:
        rows = (
            await db.execute(select(UserReport).order_by(UserReport.created_at.desc()).limit(100))
        ).scalars().all()
        return [
            {
                "id": r.id,
                "userId": r.user_id,
                "topic": r.topic,
                "gameId": r.game_id,
                "message": r.message,
                "status": r.status,
                "createdAt": r.created_at.isoformat(),
            }
            for r in rows
        ]

    @staticmethod
    async def update_report_status(
        db: AsyncSession,
        *,
        actor: User,
        report_id: str,
        new_status: str,
        reason: str,
        request_id: str,
    ) -> dict:
        report = (
            await db.execute(select(UserReport).where(UserReport.id == report_id))
        ).scalar_one_or_none()
        if not report:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

        report.status = new_status
        report.updated_at = utcnow()
        await AdminService.write_audit(
            db,
            actor=actor,
            action=f"reports.{new_status}",
            target_resource="report",
            target_id=report.id,
            reason=reason,
            request_id=request_id,
        )
        await db.commit()
        return {"id": report.id, "status": report.status}

    @staticmethod
    async def list_audit_logs(db: AsyncSession) -> list[dict]:
        rows = (
            await db.execute(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(100))
        ).scalars().all()
        return [
            {
                "auditId": a.id,
                "actorUserId": a.actor_user_id,
                "actorRole": a.actor_role,
                "action": a.action,
                "targetResource": a.target_resource,
                "targetId": a.target_id,
                "reason": a.reason,
                "requestId": a.request_id,
                "result": a.result,
                "timestamp": a.created_at.isoformat(),
            }
            for a in rows
        ]

    @staticmethod
    async def list_flags(db: AsyncSession) -> list[dict]:
        rows = (await db.execute(select(FeatureFlag).order_by(FeatureFlag.key))).scalars().all()
        return [
            {
                "key": f.key,
                "description": f.description,
                "enabled": f.enabled,
                "updatedAt": f.updated_at.isoformat(),
            }
            for f in rows
        ]

    @staticmethod
    async def update_flag(
        db: AsyncSession, *, actor: User, key: str, enabled: bool, reason: str, request_id: str
    ) -> dict:
        flag = (
            await db.execute(select(FeatureFlag).where(FeatureFlag.key == key))
        ).scalar_one_or_none()
        if not flag:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flag not found")
        flag.enabled = enabled
        flag.updated_at = utcnow()
        await AdminService.write_audit(
            db,
            actor=actor,
            action="flags.enable" if enabled else "flags.disable",
            target_resource="feature_flag",
            target_id=flag.key,
            reason=reason,
            request_id=request_id,
        )
        await db.commit()
        return {"key": flag.key, "enabled": flag.enabled}
