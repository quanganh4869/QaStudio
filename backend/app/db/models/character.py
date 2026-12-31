from __future__ import annotations

from datetime import datetime

from sqlmodel import Field, SQLModel

from app.db.models.user import new_id, utcnow


class Character(SQLModel, table=True):
    __tablename__ = "characters"

    id: str = Field(default_factory=lambda: new_id("chr"), primary_key=True)
    user_id: str = Field(foreign_key="users.id", unique=True, index=True, nullable=False)
    name: str = Field(default="Kaelen", max_length=40)
    body_type: str = Field(default="athletic", max_length=24)
    face: str = Field(default="sharp", max_length=24)
    hairstyle: str = Field(default="swept", max_length=24)
    hair_color: str = Field(default="#1E1D21", max_length=16)
    skin_tone: str = Field(default="#D4A582", max_length=16)
    eyes: str = Field(default="focused", max_length=24)
    outfit: str = Field(default="drifter-coat", max_length=40)
    accessory: str = Field(default="vermilion-scarf", max_length=40)
    is_confirmed: bool = Field(default=False)
    created_at: datetime = Field(default_factory=utcnow, nullable=False)
    updated_at: datetime = Field(default_factory=utcnow, nullable=False)
