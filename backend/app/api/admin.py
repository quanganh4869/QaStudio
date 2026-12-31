from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.common.api_response import ApiResponse
from app.core.security.dependencies import AuthenticatedContext, require_admin
from app.db.db_connection import Database
from app.db.models import Character, GameRecord, GameRestriction, GameSave, SaveLock, User, UserSession
from app.db.models.user import utcnow
from app.services import console
from app.schemas.admin_schema import (
    AdminFlagToggleRequest,
    AdminGameRequest,
    AdminNameRequest,
    AdminSuspensionRequest,
    AdminGameStatusRequest,
    AdminReasonRequest,
    AdminReportStatusRequest,
)
from app.services.admin_service import AdminService
from app.services.game_service import GameService

router = APIRouter(dependencies=[Depends(require_admin)])


@router.get("/overview")
async def admin_overview(
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await AdminService.expire_bans(db)
    data = await AdminService.get_overview(db)
    return ApiResponse.success(data=data)


@router.get("/users")
async def admin_users(
    reveal_email: bool = Query(default=False),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await AdminService.expire_bans(db)
    items = await AdminService.list_users(db, reveal_email=reveal_email)
    return ApiResponse.success(data={"items": items, "total": len(items)})


@router.post("/users/{user_id}/suspend")
async def admin_toggle_suspend(
    user_id: str,
    payload: AdminSuspensionRequest,
    request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await AdminService.toggle_user_suspension(
        db,
        actor=auth.user,
        target_user_id=user_id,
        suspended=payload.suspended,
        hours=payload.hours,
        reason=payload.reason,
        request_id=getattr(request.state, "request_id", ""),
    )
    return ApiResponse.success(data=data, message="User status updated")


@router.get("/sessions")
async def admin_sessions(db: AsyncSession = Depends(Database.get_async_db_session)):
    items = await AdminService.list_sessions(db)
    return ApiResponse.success(data={"items": items, "total": len(items)})


@router.post("/sessions/{session_id}/revoke")
async def admin_revoke_session(
    session_id: str,
    payload: AdminReasonRequest,
    request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await AdminService.revoke_session(
        db,
        actor=auth.user,
        session_id=session_id,
        reason=payload.reason,
        request_id=getattr(request.state, "request_id", ""),
    )
    return ApiResponse.success(data=data, message="Session revoked")


@router.get("/games")
async def admin_games(db: AsyncSession = Depends(Database.get_async_db_session)):
    items = await GameService.list_games(db, include_all=True)
    return ApiResponse.success(data={"items": items, "total": len(items)})


@router.patch("/games/{game_id}/status")
async def admin_game_status(
    game_id: str,
    payload: AdminGameStatusRequest,
    request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await AdminService.update_game_status(
        db,
        actor=auth.user,
        game_id=game_id,
        new_status=payload.status,
        reason=payload.reason,
        request_id=getattr(request.state, "request_id", ""),
    )
    return ApiResponse.success(data=data, message="Game status updated")


@router.get("/reports")
async def admin_reports(db: AsyncSession = Depends(Database.get_async_db_session)):
    items = await AdminService.list_reports(db)
    return ApiResponse.success(data={"items": items, "total": len(items)})


@router.patch("/reports/{report_id}")
async def admin_update_report(
    report_id: str,
    payload: AdminReportStatusRequest,
    request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await AdminService.update_report_status(
        db,
        actor=auth.user,
        report_id=report_id,
        new_status=payload.status,
        reason=payload.reason,
        request_id=getattr(request.state, "request_id", ""),
    )
    return ApiResponse.success(data=data, message="Report updated")


@router.get("/audit")
async def admin_audit_logs(db: AsyncSession = Depends(Database.get_async_db_session)):
    items = await AdminService.list_audit_logs(db)
    return ApiResponse.success(data={"items": items, "total": len(items)})


@router.get("/flags")
async def admin_flags(db: AsyncSession = Depends(Database.get_async_db_session)):
    items = await AdminService.list_flags(db)
    return ApiResponse.success(data={"items": items, "total": len(items)})


@router.patch("/flags/{key}")
async def admin_toggle_flag(
    key: str,
    payload: AdminFlagToggleRequest,
    request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await AdminService.update_flag(
        db,
        actor=auth.user,
        key=key,
        enabled=payload.enabled,
        reason=payload.reason,
        request_id=getattr(request.state, "request_id", ""),
    )
    return ApiResponse.success(data=data, message="Feature flag updated")


@router.get("/dashboard")
async def dashboard(
    days: int = Query(14, ge=1, le=90),
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await AdminService.expire_bans(db)
    data = await console.dashboard(db, days)
    return ApiResponse.success(data={**data, "me": auth.user.id, "session": auth.session.id})


@router.get("/records/{kind}")
async def records(
    kind: str, q: str = Query("", max_length=120), category: str = Query("", max_length=64),
    user: str = Query("", max_length=64), game: str = Query("", max_length=64),
    page: int = Query(1, ge=1), limit: int = Query(15, ge=1, le=100),
    days: int = Query(0, ge=0, le=365),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    if kind in ("users", "bans"):
        await AdminService.expire_bans(db)
    return ApiResponse.success(data=await console.records(
        db, kind, q.strip(), category, page, limit, user, game, days
    ))


@router.get("/traffic")
async def traffic(request: Request):
    return ApiResponse.success(data=list(request.app.state.recent_requests))


async def audited(db, request, auth, payload, action, resource, target):
    await AdminService.write_audit(
        db, actor=auth.user, action=action, target_resource=resource, target_id=target,
        reason=payload.reason, request_id=request.state.request_id,
    )
    await db.commit()
    return ApiResponse.success(data={"id": target})


@router.post("/users/{user_id}/notes")
async def add_note(
    user_id: str, payload: AdminReasonRequest, request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    if not await db.get(User, user_id):
        raise HTTPException(404, "Không tìm thấy tài khoản.")
    return await audited(db, request, auth, payload, "users.note", "user", user_id)


@router.post("/users/{user_id}/revoke")
async def revoke_all(
    user_id: str, payload: AdminReasonRequest, request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    result = await db.execute(
        update(UserSession).where(UserSession.user_id == user_id, UserSession.status == "active",
                                  UserSession.id != auth.session.id, UserSession.expires_at > utcnow())
        .values(status="revoked", revoked_at=utcnow())
    )
    if not result.rowcount:
        raise HTTPException(409, "Không còn phiên khác để thu hồi.")
    return await audited(db, request, auth, payload, "sessions.revoke_all", "user", user_id)


@router.patch("/users/{user_id}/games/{game_id}")
async def restrict_game(
    user_id: str, game_id: str, payload: AdminFlagToggleRequest, request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    if user_id == auth.user.id:
        raise HTTPException(400, "Không thể hạn chế chính mình.")
    if not await db.get(User, user_id) or not await db.get(GameRecord, game_id):
        raise HTTPException(404, "Không tìm thấy tài khoản hoặc game.")
    rule = await db.get(GameRestriction, (user_id, game_id))
    if bool(rule) == payload.enabled:
        raise HTTPException(409, "Hạn chế đã ở trạng thái này.")
    if rule:
        await db.delete(rule)
    else:
        db.add(GameRestriction(user_id=user_id, game_id=game_id))
    action = "games.restrict" if payload.enabled else "games.unrestrict"
    return await audited(db, request, auth, payload, action, "restriction", user_id + "/" + game_id)


@router.patch("/characters/{character_id}")
async def rename_character(
    character_id: str, payload: AdminNameRequest, request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    character = await db.get(Character, character_id)
    if not character:
        raise HTTPException(404, "Không tìm thấy nhân vật.")
    character.name = payload.name
    character.updated_at = utcnow()
    return await audited(db, request, auth, payload, "characters.rename", "character", character.id)


@router.patch("/games/{game_id}")
async def edit_game(
    game_id: str, payload: AdminGameRequest, request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    game = await db.get(GameRecord, game_id)
    if not game:
        raise HTTPException(404, "Không tìm thấy game.")
    if (game.runtime_url or "").startswith("/runtime/") and game.version != payload.version:
        raise HTTPException(409, "Hãy chọn phiên bản từ danh sách bản dựng.")
    game.title, game.studio, game.version = payload.title, payload.studio, payload.version
    if payload.subtitle is not None:
        game.subtitle = payload.subtitle
    game.updated_at = utcnow()
    return await audited(db, request, auth, payload, "games.edit", "game", game.id)


@router.patch("/saves/{save_id}/lock")
async def protect_save(
    save_id: str, payload: AdminFlagToggleRequest, request: Request,
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    if not await db.get(GameSave, save_id, with_for_update=True):
        raise HTTPException(404, "Không tìm thấy ô lưu.")
    lock = await db.get(SaveLock, save_id)
    if bool(lock) == payload.enabled:
        raise HTTPException(409, "Ô lưu đã ở trạng thái này.")
    if lock:
        await db.delete(lock)
    else:
        db.add(SaveLock(save_id=save_id))
    action = "saves.lock" if payload.enabled else "saves.unlock"
    return await audited(db, request, auth, payload, action, "save", save_id)
