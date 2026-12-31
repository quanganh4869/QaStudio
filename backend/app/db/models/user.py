from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import CheckConstraint
from sqlmodel import Field, SQLModel


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex[:12]}"


class User(SQLModel, table=True):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('user', 'admin')", name="ck_users_role"),
    )

    id: str = Field(default_factory=lambda: new_id("usr"), primary_key=True)
    display_name: str = Field(max_length=80)
    # PII encrypted at rest with AES-256-GCM; NEVER store plaintext email in DB
    email_encrypted: str = Field(nullable=False)
    # Deterministic HMAC-SHA256 blind index for O(1) lookup & uniqueness
    email_blind_index: str = Field(max_length=64, unique=True, index=True, nullable=False)
    email_masked: str = Field(max_length=120, nullable=False)
    # Argon2id password hash
    password_hash: str = Field(nullable=False)
    provider: str = Field(default="password", max_length=32)
    status: str = Field(default="active", max_length=24, index=True)  # active | suspended
    role: str = Field(default="user", max_length=16, index=True)  # user | admin
    is_admin: bool = Field(default=False, index=True)
    admin_role: str | None = Field(default=None, max_length=48)
    failed_login_attempts: int = Field(default=0)
    locked_until: datetime | None = Field(default=None)
    level: int = Field(default=1)
    xp_percent: int = Field(default=0)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)
    updated_at: datetime = Field(default_factory=utcnow, nullable=False)
    last_login_at: datetime | None = Field(default=None)


class UserSession(SQLModel, table=True):
    __tablename__ = "user_sessions"

    id: str = Field(default_factory=lambda: new_id("sess"), primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    # SHA-256 digest of opaque refresh token
    refresh_token_hash: str = Field(max_length=64, unique=True, index=True, nullable=False)
    # Previous rotated refresh token hash for reuse detection
    previous_refresh_hash: str | None = Field(default=None, max_length=64, index=True)
    session_type: str = Field(default="auth_web", max_length=24)  # auth_web | game_runtime
    status: str = Field(default="active", max_length=24, index=True)  # active | revoked | expired
    ip_masked: str = Field(default="127.0.***.1", max_length=64)
    user_agent: str = Field(default="", max_length=256)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)
    last_activity_at: datetime = Field(default_factory=utcnow, nullable=False)
    expires_at: datetime = Field(nullable=False)
    revoked_at: datetime | None = Field(default=None)


class LoginHistory(SQLModel, table=True):
    __tablename__ = "login_history"

    id: str = Field(default_factory=lambda: new_id("lgn"), primary_key=True)
    user_id: str | None = Field(default=None, foreign_key="users.id", index=True)
    email_blind_index: str = Field(max_length=64, index=True)
    provider: str = Field(default="password", max_length=32)
    success: bool = Field(default=False, index=True)
    failure_reason: str | None = Field(default=None, max_length=64)
    ip_masked: str = Field(default="127.0.***.1", max_length=64)
    user_agent: str = Field(default="", max_length=256)
    created_at: datetime = Field(default_factory=utcnow, index=True, nullable=False)


class PasswordResetToken(SQLModel, table=True):
    __tablename__ = "password_reset_tokens"

    id: str = Field(default_factory=lambda: new_id("rst"), primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    token_hash: str = Field(max_length=64, unique=True, index=True, nullable=False)
    purpose: str = Field(default="reset_password", max_length=32)  # reset_password | verify_email
    expires_at: datetime = Field(nullable=False)
    used_at: datetime | None = Field(default=None)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)
