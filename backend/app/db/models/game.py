from __future__ import annotations

from datetime import datetime

from sqlmodel import Field, SQLModel, UniqueConstraint

from app.db.models.user import new_id, utcnow


class GameRecord(SQLModel, table=True):
    __tablename__ = "games"

    id: str = Field(primary_key=True, max_length=64)
    slug: str = Field(unique=True, index=True, max_length=64)
    title: str = Field(max_length=120)
    subtitle: str = Field(default="", max_length=200)
    studio: str = Field(default="QAStudio", max_length=80)
    genre: str = Field(default="Action", max_length=40)
    version: str = Field(default="v0.1.0", max_length=24)
    publication_status: str = Field(default="Published", max_length=24, index=True)
    thumbnail: str = Field(default="", max_length=255)
    runtime_url: str | None = Field(default=None, max_length=255)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)
    updated_at: datetime = Field(default_factory=utcnow, nullable=False)


class GameProfile(SQLModel, table=True):
    """Per-game player profile isolating progress across games for a single account."""

    __tablename__ = "game_profiles"
    __table_args__ = (UniqueConstraint("user_id", "game_id", name="uq_game_profile_user_game"),)

    id: str = Field(default_factory=lambda: new_id("prf"), primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    game_id: str = Field(foreign_key="games.id", index=True, max_length=64, nullable=False)
    status: str = Field(default="active", max_length=24, index=True)  # active | restricted
    sessions_count: int = Field(default=0)
    total_play_seconds: int = Field(default=0)
    best_score: int = Field(default=0)
    last_played_at: datetime | None = Field(default=None)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)
    updated_at: datetime = Field(default_factory=utcnow, nullable=False)


class PlayerFavorite(SQLModel, table=True):
    __tablename__ = "player_favorites"
    __table_args__ = (UniqueConstraint("user_id", "game_id", name="uq_user_favorite_game"),)

    id: str = Field(default_factory=lambda: new_id("fav"), primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    game_id: str = Field(foreign_key="games.id", index=True, max_length=64, nullable=False)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)


class PlayHistory(SQLModel, table=True):
    __tablename__ = "play_history"
    __table_args__ = (UniqueConstraint("user_id", "game_id", name="uq_user_history_game"),)

    id: str = Field(default_factory=lambda: new_id("hist"), primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    game_id: str = Field(foreign_key="games.id", index=True, max_length=64, nullable=False)
    sessions_count: int = Field(default=1)
    best_score: int = Field(default=0)
    last_played_at: datetime = Field(default_factory=utcnow, nullable=False)


class PlaySession(SQLModel, table=True):
    """Individual gameplay run with heartbeat and duration tracking."""

    __tablename__ = "play_sessions"

    id: str = Field(default_factory=lambda: new_id("psess"), primary_key=True)
    profile_id: str = Field(foreign_key="game_profiles.id", index=True, nullable=False)
    user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    game_id: str = Field(foreign_key="games.id", index=True, max_length=64, nullable=False)
    build_id: str | None = Field(default=None, foreign_key="game_builds.id", index=True)
    status: str = Field(default="active", max_length=24, index=True)  # active | ended | timed_out | terminated
    score: int = Field(default=0)
    duration_seconds: int = Field(default=0)
    started_at: datetime = Field(default_factory=utcnow, index=True, nullable=False)
    last_heartbeat_at: datetime = Field(default_factory=utcnow, index=True, nullable=False)
    ended_at: datetime | None = Field(default=None)


class GameSave(SQLModel, table=True):
    __tablename__ = "game_saves"
    __table_args__ = (UniqueConstraint("user_id", "game_id", "slot", name="uq_user_game_slot"),)

    id: str = Field(default_factory=lambda: new_id("save"), primary_key=True)
    profile_id: str | None = Field(default=None, foreign_key="game_profiles.id", index=True)
    user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    game_id: str = Field(foreign_key="games.id", index=True, max_length=64, nullable=False)
    slot: str = Field(default="primary", max_length=32)
    save_type: str = Field(default="manual", max_length=16)  # manual | auto
    revision: int = Field(default=1)
    game_version: str = Field(default="v0.1.0", max_length=24)
    schema_version: str = Field(default="v1", max_length=24)
    payload_json: str = Field(default="{}")
    size_bytes: int = Field(default=0)
    checksum: str = Field(default="", max_length=64)
    updated_at: datetime = Field(default_factory=utcnow, nullable=False)


class SaveVersion(SQLModel, table=True):
    """Historical snapshot of a cloud save slot for rollback & recovery."""

    __tablename__ = "save_versions"
    __table_args__ = (UniqueConstraint("save_id", "revision", name="uq_save_version_revision"),)

    id: str = Field(default_factory=lambda: new_id("sv"), primary_key=True)
    save_id: str = Field(foreign_key="game_saves.id", index=True, nullable=False)
    revision: int = Field(nullable=False)
    game_version: str = Field(default="v0.1.0", max_length=24)
    schema_version: str = Field(default="v1", max_length=24)
    payload_json: str = Field(default="{}")
    size_bytes: int = Field(default=0)
    checksum: str = Field(default="", max_length=64)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)
