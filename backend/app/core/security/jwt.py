from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

import jwt
from jwt import InvalidTokenError

from app.configuration.settings import get_settings


def create_access_token(
    *,
    user_id: str,
    session_id: str,
    role: str,
    is_admin: bool,
    expires_minutes: int | None = None,
) -> tuple[str, int]:
    """Create a signed short-lived JWT access token. Returns (token, expires_in_seconds)."""
    settings = get_settings()
    ttl_minutes = expires_minutes or settings.ACCESS_TOKEN_EXPIRE_MINUTES
    now = datetime.now(timezone.utc)
    exp = now + timedelta(minutes=ttl_minutes)
    payload: dict[str, Any] = {
        "sub": user_id,
        "sid": session_id,
        "role": role,
        "is_admin": is_admin,
        "type": "access",
        "jti": uuid4().hex,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    token = jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return token, ttl_minutes * 60


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate an access JWT. Raises InvalidTokenError on failure."""
    settings = get_settings()
    payload = jwt.decode(
        token,
        settings.JWT_SECRET,
        algorithms=[settings.JWT_ALGORITHM],
        options={"require": ["sub", "sid", "exp", "iat", "jti", "type"]},
    )
    if payload.get("type") != "access":
        raise InvalidTokenError("Invalid token type")
    return payload
