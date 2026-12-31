from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class CharacterConfigSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=40)
    bodyType: str = Field(min_length=1, max_length=24)
    face: str = Field(min_length=1, max_length=24)
    hairstyle: str = Field(min_length=1, max_length=24)
    hairColor: str = Field(min_length=4, max_length=16)
    skinTone: str = Field(min_length=4, max_length=16)
    eyes: str = Field(min_length=1, max_length=24)
    outfit: str = Field(min_length=1, max_length=40)
    accessory: str = Field(min_length=1, max_length=40)


class PlayHistoryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    gameId: str = Field(min_length=1, max_length=64)
    score: int = Field(default=0, ge=0, le=10_000_000)


class GameSaveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    slot: str = Field(default="primary", min_length=1, max_length=32)
    saveType: str = Field(default="manual", pattern="^(manual|auto)$")
    expectedRevision: int | None = Field(default=None, ge=0)
    gameVersion: str = Field(default="v0.1.0", max_length=24)
    schemaVersion: str = Field(default="v1", max_length=24)
    payload: dict[str, Any]


class SaveRestoreRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    revision: int = Field(ge=1)


class PlaySessionStartRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    buildId: str | None = Field(default=None, max_length=64)


class PlaySessionHeartbeatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    score: int = Field(default=0, ge=0, le=10_000_000)
    deltaSeconds: int = Field(default=0, ge=0, le=300)


class PlaySessionEndRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    score: int = Field(default=0, ge=0, le=10_000_000)
    durationSeconds: int | None = Field(default=None, ge=0, le=86400)


class ReportCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    topic: str = Field(default="bug", pattern="^(bug|idea|studio|game)$")
    gameId: str | None = Field(default=None, max_length=64)
    email: EmailStr | None = None
    message: str = Field(min_length=5, max_length=2000)
