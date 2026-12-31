from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import FeatureFlag, GameRecord, GameRestriction


class GameService:
    @staticmethod
    async def flags(db: AsyncSession) -> dict:
        return {f.key: f.enabled for f in (await db.scalars(select(FeatureFlag))).all()
                if f.key in {"maintenance_mode", "enable_hover_preview", "enable_cloud_saves", "enable_reports"}}

    @staticmethod
    async def check_access(db: AsyncSession, user_id: str, game_id: str, *, save=False) -> None:
        flags = await GameService.flags(db)
        if flags.get("maintenance_mode") or (save and not flags.get("enable_cloud_saves", True)):
            raise HTTPException(503, "Tính năng đang bảo trì.")
        game = await db.get(GameRecord, game_id)
        if not game or game.publication_status != "Published":
            raise HTTPException(404, "Game chưa phát hành.")
        if await db.get(GameRestriction, (user_id, game_id)):
            raise HTTPException(403, "Tài khoản bị hạn chế trong game này.")

    @staticmethod
    def _serialize(game: GameRecord) -> dict:
        return {
            "id": game.id,
            "slug": game.slug,
            "title": game.title,
            "subtitle": game.subtitle,
            "studio": game.studio,
            "genre": game.genre,
            "version": game.version,
            "status": "playable" if game.publication_status == "Published" else "upcoming",
            "publicationStatus": game.publication_status,
            "thumbnail": game.thumbnail,
            "runtimeUrl": game.runtime_url,
            "createdAt": game.created_at.isoformat(),
            "updatedAt": game.updated_at.isoformat(),
        }

    @staticmethod
    async def list_games(db: AsyncSession, include_all: bool = False) -> list[dict]:
        stmt = select(GameRecord).order_by(GameRecord.created_at.asc())
        if not include_all:
            stmt = stmt.where(GameRecord.publication_status == "Published")
        rows = (await db.execute(stmt)).scalars().all()
        return [GameService._serialize(g) for g in rows]

    @staticmethod
    async def get_by_slug(db: AsyncSession, slug: str) -> dict | None:
        game = (
            await db.execute(select(GameRecord).where(GameRecord.slug == slug))
        ).scalar_one_or_none()
        return GameService._serialize(game) if game and game.publication_status == "Published" else None
