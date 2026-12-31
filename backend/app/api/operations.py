from datetime import timedelta, timezone
from pathlib import PurePosixPath

import jwt
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, Response, UploadFile
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.configuration.settings import get_settings
from app.core.common.api_response import ApiResponse
from app.core.security.crypto import decrypt_email, is_admin_email
from app.core.security.dependencies import AuthenticatedContext, require_admin
from app.db.db_connection import Database
from app.db.models import Broadcast, BuildFile, GameBuild, GameRecord, User, UserSession
from app.db.models.user import utcnow
from app.schemas.admin_schema import AdminReasonRequest, BroadcastRequest, UploadRequest
from app.services.admin_service import AdminService
from app.services.builds import TYPES, runtime_path, stage
from app.services.game_service import GameService

router = APIRouter()
admin = APIRouter(prefix="/admin", dependencies=[Depends(require_admin)])
database = Depends(Database.get_async_db_session)


@admin.post("/builds")
async def upload(
    request: Request, metadata: str = Form(...), package: UploadFile = File(...),
    cover: UploadFile | None = File(None), existing: bool = Form(False),
    auth: AuthenticatedContext = Depends(require_admin),
    db: AsyncSession = database,
):
    try:
        meta = UploadRequest.model_validate_json(metadata)
    except ValidationError as exc:
        raise HTTPException(422, "Kiểm tra tên, phiên bản, mô tả và mã game viết thường.") from exc
    result = await stage(db, auth, request.state.request_id, meta, package, cover, existing)
    return ApiResponse.success(data=result)


@admin.get("/builds")
async def builds(db: AsyncSession = database):
    rows = await db.execute(select(GameBuild, GameRecord).join(
        GameRecord, GameRecord.id == GameBuild.game_id
    ).order_by(GameBuild.created_at.desc()))
    return ApiResponse.success(data=[{
        "id": b.id, "gameId": g.id, "title": g.title, "version": b.version, "files": b.files,
        "size": b.size, "notes": b.notes, "active": g.runtime_url == b.entry,
        "time": b.created_at.isoformat(), "thumbnail": b.thumbnail,
    } for b, g in rows])


@admin.get("/builds/{build_id}/preview")
async def preview(build_id: str, db: AsyncSession = database,
                  auth: AuthenticatedContext = Depends(require_admin)):
    build = await db.get(GameBuild, build_id)
    if not build or not build.files:
        raise HTTPException(404, "Không có bản xem thử.")
    return ApiResponse.success(data=runtime_path(build_id, auth, preview=True))


@admin.patch("/builds/{build_id}/activate")
async def activate(build_id: str, payload: AdminReasonRequest, request: Request,
                   auth: AuthenticatedContext = Depends(require_admin), db: AsyncSession = database):
    build = await db.get(GameBuild, build_id)
    if not build:
        raise HTTPException(404, "Không tìm thấy phiên bản.")
    game = await db.get(GameRecord, build.game_id, with_for_update=True)
    if game.runtime_url == build.entry:
        raise HTTPException(409, "Phiên bản đã được chọn.")
    game.version, game.runtime_url, game.thumbnail = build.version, build.entry, build.thumbnail
    game.updated_at = utcnow()
    await AdminService.write_audit(db, actor=auth.user, action="games.activate." + build.version,
                                   target_resource="game", target_id=game.id, reason=payload.reason,
                                   request_id=request.state.request_id)
    await db.commit()
    return ApiResponse.success(data={"id": game.id})


@router.get("/covers/{build_id}.{ext}")
async def cover(build_id: str, ext: str, db: AsyncSession = database):
    build = await db.get(GameBuild, build_id)
    if not build or ext not in ("png", "jpg", "webp") or build.thumbnail != f"/covers/{build_id}.{ext}":
        raise HTTPException(404)
    asset = await db.get(BuildFile, (build_id, "@cover"))
    if not asset:
        raise HTTPException(404)
    return Response(asset.content, media_type=TYPES[ext])


@router.get("/runtime/{ticket}/{path:path}")
async def asset(ticket: str, path: str, db: AsyncSession = database):
    settings = get_settings()
    try:
        grant = jwt.decode(ticket, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM],
                           audience="game-assets", options={"require": ["exp", "build", "sid", "preview"]})
    except jwt.InvalidTokenError as exc:
        raise HTTPException(403, "Liên kết đã hết hạn hoặc không hợp lệ.") from exc
    session = await db.get(UserSession, grant["sid"])
    if not session or session.status != "active" or session.expires_at.replace(tzinfo=timezone.utc) <= utcnow():
        raise HTTPException(403)
    user = await db.get(User, session.user_id)
    build = await db.get(GameBuild, grant["build"])
    if not user or user.status != "active" or not build or path == "@cover":
        raise HTTPException(403)
    if grant["preview"]:
        if not user.is_admin or not is_admin_email(decrypt_email(user.email_encrypted)):
            raise HTTPException(403)
    else:
        await GameService.check_access(db, user.id, build.game_id)
        game = await db.get(GameRecord, build.game_id)
        if game.runtime_url != build.entry:
            raise HTTPException(410, "Phiên bản đã được thay thế.")
    resource = await db.get(BuildFile, (build.id, path))
    if not resource:
        raise HTTPException(404)
    # Opaque iframe origin. Permit relative game assets, never platform storage or API credentials.
    return Response(resource.content, media_type=TYPES[PurePosixPath(path).suffix[1:].lower()], headers={
        "Content-Security-Policy": "sandbox allow-scripts allow-pointer-lock; default-src 'self' data: blob:; "
            "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; "
            "object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'",
        "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
    })


async def list_broadcasts(db, public=False):
    now = utcnow()
    stmt = select(Broadcast).order_by(Broadcast.starts.desc())
    if public:
        stmt = stmt.where(~Broadcast.stopped, Broadcast.starts <= now, Broadcast.ends > now)
    items = []
    for msg in await db.scalars(stmt):
        start = msg.starts.replace(tzinfo=timezone.utc)
        end = msg.ends.replace(tzinfo=timezone.utc)
        state = "stopped" if msg.stopped else "expired" if end <= now else "scheduled" if start > now else "live"
        items.append({"id": msg.id, "title": msg.title, "message": msg.message, "level": msg.level,
                      "starts": start.isoformat(), "ends": end.isoformat(), "state": state,
                      "updated": msg.updated_at.replace(tzinfo=timezone.utc).isoformat()})
    return ApiResponse.success(data=items)


@router.get("/broadcasts")
async def current_broadcasts(db: AsyncSession = database):
    response = await list_broadcasts(db, public=True)
    response.headers["Cache-Control"] = "no-store"
    return response


@admin.get("/broadcasts")
async def broadcasts(db: AsyncSession = database):
    return await list_broadcasts(db)


@admin.post("/broadcasts")
@admin.patch("/broadcasts/{message_id}")
async def publish(payload: BroadcastRequest, request: Request, message_id: str | None = None,
                  auth: AuthenticatedContext = Depends(require_admin), db: AsyncSession = database):
    if request.method == "POST" and message_id:
        raise HTTPException(400)
    now = utcnow()
    start = (payload.starts or now).astimezone(timezone.utc)
    end = (payload.ends or start + timedelta(days=1)).astimezone(timezone.utc)
    if end <= max(start, now):
        raise HTTPException(422, "Thời điểm kết thúc phải sau hiện tại và thời điểm bắt đầu.")
    msg = await db.get(Broadcast, message_id) if message_id else Broadcast()
    if not msg:
        raise HTTPException(404, "Không tìm thấy thông báo.")
    msg.title, msg.message, msg.level = payload.title, payload.message, payload.level
    msg.starts, msg.ends, msg.stopped, msg.updated_at = start, end, False, now
    db.add(msg)
    await AdminService.write_audit(db, actor=auth.user, action="broadcast.edit" if message_id else "broadcast.send",
                                   target_resource="broadcast", target_id=msg.id, reason=payload.reason,
                                   request_id=request.state.request_id)
    await db.commit()
    return ApiResponse.success(data={"id": msg.id})


@admin.patch("/broadcasts/{message_id}/stop")
async def stop(message_id: str, payload: AdminReasonRequest, request: Request,
               auth: AuthenticatedContext = Depends(require_admin), db: AsyncSession = database):
    msg = await db.get(Broadcast, message_id)
    if not msg:
        raise HTTPException(404)
    msg.stopped, msg.updated_at = True, utcnow()
    await AdminService.write_audit(db, actor=auth.user, action="broadcast.stop", target_resource="broadcast",
                                   target_id=msg.id, reason=payload.reason, request_id=request.state.request_id)
    await db.commit()
    return ApiResponse.success(data={"id": msg.id})


router.include_router(admin)
