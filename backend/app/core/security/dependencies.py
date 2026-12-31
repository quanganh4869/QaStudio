from __future__ import annotations

from datetime import datetime, timezone

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security.crypto import decrypt_email, is_admin_email
from app.core.security.jwt import decode_access_token
from app.db.db_connection import Database
from app.db.models import User, UserSession

bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedContext:
    def __init__(self, user: User, session: UserSession, email_plain: str):
        self.user = user
        self.session = session
        self.email = email_plain


def _extract_access_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None,
) -> str | None:
    if credentials and credentials.scheme.lower() == "bearer":
        return credentials.credentials
    return request.cookies.get("qastudio_access")


async def get_current_auth(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(Database.get_async_db_session),
) -> AuthenticatedContext:
    token = _extract_access_token(request, credentials)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    try:
        payload = decode_access_token(token)
    except InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token",
        ) from exc

    user_id = payload.get("sub")
    session_id = payload.get("sid")

    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account not found")

    if user.status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended",
        )

    sess = (
        await db.execute(
            select(UserSession).where(
                UserSession.id == session_id,
                UserSession.user_id == user.id,
            )
        )
    ).scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if not sess or sess.status != "active":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has been revoked",
        )

    expires_at = sess.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired",
        )

    email_plain = decrypt_email(user.email_encrypted)
    return AuthenticatedContext(user=user, session=sess, email_plain=email_plain)


async def get_optional_auth(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(Database.get_async_db_session),
) -> AuthenticatedContext | None:
    token = _extract_access_token(request, credentials)
    if not token:
        return None
    try:
        return await get_current_auth(request=request, credentials=credentials, db=db)
    except HTTPException:
        return None


async def require_admin(
    auth: AuthenticatedContext = Depends(get_current_auth),
) -> AuthenticatedContext:
    """Strict server-side Admin Console guard.
    Only accounts whose decrypted email is in ADMIN_ALLOWLIST_EMAILS AND have is_admin=True pass.
    """
    if not auth.user.is_admin or not is_admin_email(auth.email):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin console access is restricted to authorized administrators",
        )
    return auth
