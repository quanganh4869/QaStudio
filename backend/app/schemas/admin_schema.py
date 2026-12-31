from __future__ import annotations

from typing import Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field


class AdminReasonRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    reason: str = Field(min_length=3, max_length=500)


class AdminGameStatusRequest(AdminReasonRequest):
    status: str = Field(
        pattern="^(Draft|Processing|Testing|Ready|Published|Unlisted|Maintenance|Archived|Withdrawn|Failed)$"
    )


class AdminReportStatusRequest(AdminReasonRequest):
    status: str = Field(pattern="^(New|Triaging|Resolved)$")
    reason: str = Field(default="Updated report triage status", min_length=3, max_length=500)


class AdminFlagToggleRequest(AdminReasonRequest):
    enabled: bool


class AdminNameRequest(AdminReasonRequest):
    name: str = Field(min_length=1, max_length=40)


class AdminGameRequest(AdminReasonRequest):
    subtitle: str | None = Field(default=None, max_length=200)
    title: str = Field(min_length=1, max_length=120)
    studio: str = Field(min_length=1, max_length=80)
    version: str = Field(min_length=1, max_length=24)


class AdminSuspensionRequest(AdminReasonRequest):
    suspended: bool | None = None
    hours: int | None = Field(default=None, ge=1, le=87600)


class BroadcastRequest(AdminReasonRequest):
    title: str = Field(min_length=1, max_length=100)
    message: str = Field(min_length=1, max_length=1500)
    level: Literal["info", "warning", "critical"]
    starts: AwareDatetime | None = None
    ends: AwareDatetime | None = None


class UploadRequest(AdminReasonRequest):
    slug: str = Field(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=64)
    title: str = Field(min_length=1, max_length=120)
    studio: str = Field(min_length=1, max_length=80)
    version: str = Field(min_length=1, max_length=24)
    genre: Literal["Action", "Adventure", "Strategy", "Puzzle", "Racing", "Roguelike", "Survival", "Experimental"]
    subtitle: str = Field(min_length=1, max_length=200)
