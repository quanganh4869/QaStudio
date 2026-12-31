from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.common.api_response import ApiResponse
from app.db.db_connection import Database
from app.services.game_service import GameService

router = APIRouter()


@router.get("")
async def list_games(db: AsyncSession = Depends(Database.get_async_db_session)):
    flags = await GameService.flags(db)
    items = [] if flags.get("maintenance_mode") else await GameService.list_games(db)
    return ApiResponse.success(data={"items": items, "total": len(items), "flags": flags})


@router.get("/{slug}")
async def get_game(slug: str, db: AsyncSession = Depends(Database.get_async_db_session)):
    game = await GameService.get_by_slug(db, slug)
    if not game or (await GameService.flags(db)).get("maintenance_mode"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
    return ApiResponse.success(data=game)
