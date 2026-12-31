from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.common.api_response import ApiResponse
from app.core.security.dependencies import AuthenticatedContext, get_current_auth
from app.db.db_connection import Database
from app.db.models import GameRecord, PlaySession
from app.schemas.profile_schema import (
    CharacterConfigSchema,
    GameSaveRequest,
    PlayHistoryRequest,
    PlaySessionEndRequest,
    PlaySessionHeartbeatRequest,
    PlaySessionStartRequest,
    SaveRestoreRequest,
)
from app.services.auth_service import AuthService
from app.services.builds import runtime_path
from app.services.game_service import GameService
from app.services.profile_service import ProfileService

router = APIRouter()


@router.get("")
async def get_profile(
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await AuthService.build_user_payload(db, auth.user, auth.email)
    return ApiResponse.success(data=data)


@router.put("/character")
async def update_character(
    payload: CharacterConfigSchema,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    char = await ProfileService.upsert_character(db, auth.user, payload)
    return ApiResponse.success(data=char, message="Character saved")


@router.post("/favorites/{game_id}")
async def toggle_favorite(
    game_id: str,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, game_id)
    data = await ProfileService.toggle_favorite(db, auth.user, game_id)
    return ApiResponse.success(data=data)


@router.get("/games/{game_id}/access")
async def check_game_launch(
    game_id: str,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, game_id)
    game = await db.get(GameRecord, game_id)
    runtime = game.runtime_url or ""
    url = runtime_path(runtime.split("/")[2], auth) if runtime.startswith("/runtime/") else None
    response = ApiResponse.success(data={"gameId": game_id, "runtime": url})
    response.headers["Cache-Control"] = "no-store"
    return response


@router.post("/runtime/{game_id}/sessions", status_code=status.HTTP_201_CREATED)
async def start_runtime_session(
    game_id: str,
    payload: PlaySessionStartRequest | None = None,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, game_id)
    game = await db.get(GameRecord, game_id)
    runtime = (game.runtime_url or "") if game else ""
    url = runtime_path(runtime.split("/")[2], auth) if runtime.startswith("/runtime/") else None
    ps = await ProfileService.start_play_session(
        db, auth.user, game_id, build_id=payload.buildId if payload else None
    )
    response = ApiResponse.success(
        data={
            "sessionId": ps.id,
            "profileId": ps.profile_id,
            "gameId": ps.game_id,
            "status": ps.status,
            "runtime": url,
            "startedAt": ps.started_at.isoformat(),
        },
        status_code=status.HTTP_201_CREATED,
    )
    response.headers["Cache-Control"] = "no-store"
    return response


@router.post("/runtime/sessions/{session_id}/heartbeat")
async def heartbeat_runtime_session(
    session_id: str,
    payload: PlaySessionHeartbeatRequest,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    existing = (
        await db.execute(
            select(PlaySession).where(
                PlaySession.id == session_id, PlaySession.user_id == auth.user.id
            )
        )
    ).scalar_one_or_none()
    if not existing:
        raise HTTPException(status_code=404, detail="Play session not found")

    try:
        await GameService.check_access(db, auth.user.id, existing.game_id)
    except HTTPException:
        await ProfileService.terminate_play_session(db, session_id, auth.user.id)
        raise

    ps = await ProfileService.heartbeat_play_session(
        db,
        auth.user,
        session_id,
        score=payload.score,
        delta_seconds=payload.deltaSeconds,
    )
    return ApiResponse.success(
        data={
            "sessionId": ps.id,
            "status": ps.status,
            "score": ps.score,
            "durationSeconds": ps.duration_seconds,
            "lastHeartbeatAt": ps.last_heartbeat_at.isoformat(),
        }
    )


@router.post("/runtime/sessions/{session_id}/end")
async def end_runtime_session(
    session_id: str,
    payload: PlaySessionEndRequest,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await ProfileService.end_play_session(
        db,
        auth.user,
        session_id,
        score=payload.score,
        duration_seconds=payload.durationSeconds,
    )
    return ApiResponse.success(data=data, message="Play session ended")


@router.post("/history")
async def record_history(
    payload: PlayHistoryRequest,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, payload.gameId)
    data = await ProfileService.record_play_session(db, auth.user, payload.gameId, payload.score)
    return ApiResponse.success(data=data)


@router.get("/saves/{game_id}")
async def get_game_save(
    game_id: str,
    slot: str = Query(default="primary", max_length=32),
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, game_id, save=True)
    data = await ProfileService.get_save(db, auth.user, game_id, slot=slot)
    if not data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Save slot not found")
    return ApiResponse.success(data=data)


@router.put("/saves/{game_id}")
async def upsert_game_save(
    game_id: str,
    payload: GameSaveRequest,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, game_id, save=True)
    data = await ProfileService.upsert_save(db, auth.user, game_id, payload)
    return ApiResponse.success(data=data, message="Game save synced")


@router.get("/saves/{game_id}/{slot}/versions")
async def list_game_save_versions(
    game_id: str,
    slot: str,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, game_id, save=True)
    data = await ProfileService.list_save_versions(db, auth.user, game_id, slot)
    return ApiResponse.success(data=data)


@router.post("/saves/{game_id}/{slot}/restore")
async def restore_game_save_version(
    game_id: str,
    slot: str,
    payload: SaveRestoreRequest,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, game_id, save=True)
    data = await ProfileService.restore_save_version(
        db, auth.user, game_id, slot, payload.revision
    )
    return ApiResponse.success(data=data, message="Game save restored")


@router.delete("/saves/{game_id}/{slot}")
async def delete_game_save(
    game_id: str,
    slot: str,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await GameService.check_access(db, auth.user.id, game_id, save=True)
    data = await ProfileService.delete_save(db, auth.user, game_id, slot)
    return ApiResponse.success(data=data, message="Game save deleted")
