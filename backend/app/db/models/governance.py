from __future__ import annotations

from datetime import datetime

from sqlmodel import Field, SQLModel

from app.db.models.user import new_id, utcnow


class ActivityLog(SQLModel, table=True):
    __tablename__ = "activity_logs"

    id: str = Field(default_factory=lambda: new_id("evt"), primary_key=True)
    user_id: str | None = Field(default=None, foreign_key="users.id", index=True)
    game_id: str | None = Field(default=None, max_length=64, index=True)
    action: str = Field(max_length=48, index=True)
    created_at: datetime = Field(default_factory=utcnow, index=True)


class SaveLock(SQLModel, table=True):
    __tablename__ = "save_locks"

    save_id: str = Field(foreign_key="game_saves.id", primary_key=True)
    created_at: datetime = Field(default_factory=utcnow)


class GameRestriction(SQLModel, table=True):
    __tablename__ = "game_restrictions"

    user_id: str = Field(foreign_key="users.id", primary_key=True)
    game_id: str = Field(foreign_key="games.id", primary_key=True)
    created_at: datetime = Field(default_factory=utcnow)


class UserReport(SQLModel, table=True):
    __tablename__ = "user_reports"

    id: str = Field(default_factory=lambda: new_id("rpt"), primary_key=True)
    user_id: str | None = Field(default=None, foreign_key="users.id", index=True)
    topic: str = Field(default="bug", max_length=32)  # bug | idea | studio | game
    game_id: str | None = Field(default=None, foreign_key="games.id", max_length=64, index=True)
    contact_email_encrypted: str | None = Field(default=None)
    message: str = Field(max_length=2000)
    status: str = Field(default="New", max_length=24, index=True)  # New | Triaging | Resolved
    created_at: datetime = Field(default_factory=utcnow, nullable=False)
    updated_at: datetime = Field(default_factory=utcnow, nullable=False)


class AuditLog(SQLModel, table=True):
    """Append-only immutable administrative audit trail."""

    __tablename__ = "audit_logs"

    id: str = Field(default_factory=lambda: new_id("aud"), primary_key=True)
    actor_user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    actor_role: str = Field(max_length=48)
    action: str = Field(max_length=80, index=True)
    target_resource: str = Field(max_length=48)
    target_id: str = Field(max_length=80, index=True)
    reason: str = Field(max_length=500)
    request_id: str = Field(default="", max_length=64)
    result: str = Field(default="success", max_length=24)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)


class FeatureFlag(SQLModel, table=True):
    __tablename__ = "feature_flags"

    key: str = Field(primary_key=True, max_length=64)
    description: str = Field(default="", max_length=255)
    enabled: bool = Field(default=True)
    updated_at: datetime = Field(default_factory=utcnow, nullable=False)
