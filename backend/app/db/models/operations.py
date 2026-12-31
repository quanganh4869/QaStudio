from datetime import datetime

from sqlmodel import Field, SQLModel, UniqueConstraint

from app.db.models.user import new_id, utcnow


class GameBuild(SQLModel, table=True):
    __tablename__ = "game_builds"
    __table_args__ = (UniqueConstraint("game_id", "version"),)

    id: str = Field(default_factory=lambda: new_id("build"), primary_key=True)
    game_id: str = Field(foreign_key="games.id", index=True)
    version: str = Field(max_length=24)
    notes: str = Field(max_length=500)
    size: int
    files: int
    entry: str = Field(default="", max_length=255)
    thumbnail: str = Field(default="", max_length=255)
    created_at: datetime = Field(default_factory=utcnow)


class BuildFile(SQLModel, table=True):
    __tablename__ = "build_files"

    build_id: str = Field(foreign_key="game_builds.id", primary_key=True)
    path: str = Field(primary_key=True, max_length=240)
    content: bytes


class Broadcast(SQLModel, table=True):
    __tablename__ = "broadcasts"

    id: str = Field(default_factory=lambda: new_id("msg"), primary_key=True)
    title: str = Field(max_length=100)
    message: str = Field(max_length=1500)
    level: str = Field(max_length=20)
    starts: datetime = Field(index=True)
    ends: datetime = Field(index=True)
    stopped: bool = Field(default=False)
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)


class PlayerBan(SQLModel, table=True):
    __tablename__ = "player_bans"

    id: str = Field(default_factory=lambda: new_id("ban"), primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True)
    reason: str = Field(max_length=500)
    created_at: datetime = Field(default_factory=utcnow)
    expires: datetime | None = Field(default=None, index=True)
    lifted_at: datetime | None = None
