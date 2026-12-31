"""HTML5 bundles stay in database storage and are never extracted to a web root."""
from datetime import timedelta
from io import BytesIO
from pathlib import PurePosixPath
from stat import S_ISLNK
from zipfile import BadZipFile, ZipFile, ZIP_DEFLATED, ZIP_STORED
from zlib import error as ZlibError

import jwt
from fastapi import HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.configuration.settings import get_settings
from app.core.security.dependencies import AuthenticatedContext
from app.db.models import BuildFile, GameBuild, GameRecord
from app.db.models.user import utcnow
from app.schemas.admin_schema import UploadRequest
from app.services.admin_service import AdminService

MB = 1024 * 1024
TYPES = {
    "html": "text/html", "css": "text/css", "js": "text/javascript", "mjs": "text/javascript",
    "json": "application/json", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
    "webp": "image/webp", "gif": "image/gif", "svg": "image/svg+xml", "ico": "image/x-icon",
    "mp3": "audio/mpeg", "wav": "audio/wav", "ogg": "audio/ogg", "m4a": "audio/mp4",
    "webm": "video/webm", "mp4": "video/mp4", "wasm": "application/wasm",
    "ttf": "font/ttf", "woff": "font/woff", "woff2": "font/woff2", "otf": "font/otf",
    "glb": "model/gltf-binary", "gltf": "model/gltf+json", "txt": "text/plain",
    "xml": "application/xml", "csv": "text/csv", "map": "application/json",
    **dict.fromkeys(("data", "bin", "pck", "atlas", "frag", "vert", "glsl"), "application/octet-stream"),
}


def unpack(filename: str, content: bytes) -> dict[str, bytes]:
    if not content or len(content) > 64 * MB:
        raise HTTPException(413, "Chọn gói game khác rỗng, tối đa 64 MB.")
    files = {}
    if filename.lower().endswith(".html"):
        files["index.html"] = content
    elif filename.lower().endswith(".zip"):
        try:
            with ZipFile(BytesIO(content)) as archive:
                if len(archive.infolist()) > 1500:
                    raise HTTPException(413, "Gói ZIP vượt quá 1.500 mục.")
                total = 0
                seen = set()
                for item in archive.infolist():
                    name = item.filename
                    path = PurePosixPath(name)
                    if (len(name) > 240 or path.is_absolute() or ".." in path.parts
                            or any(c in name for c in "\\:%#?\0") or item.flag_bits & 1
                            or item.orig_filename != name or S_ISLNK(item.external_attr >> 16)):
                        raise HTTPException(422, "Gói game có đường dẫn hoặc liên kết không hợp lệ.")
                    if item.is_dir() or name.startswith("__MACOSX/") or path.name == ".DS_Store":
                        continue
                    if (item.compress_type not in (ZIP_DEFLATED, ZIP_STORED) or str(path) != name or name.casefold() in seen
                            or path.suffix[1:].lower() not in TYPES):
                        raise HTTPException(422, f"Tệp trùng hoặc định dạng không hỗ trợ: {name}")
                    seen.add(name.casefold())
                    total += item.file_size
                    if total > 128 * MB or item.file_size > 64 * MB:
                        raise HTTPException(413, "Giới hạn sau giải nén là 128 MB và 64 MB mỗi tệp.")
                    files[name] = archive.read(item)
        except (BadZipFile, ZlibError, RuntimeError, ValueError, EOFError, OSError) as exc:
            raise HTTPException(422, "Không đọc được gói ZIP.") from exc
        roots = {name.split("/")[0] for name in files}
        if len(roots) == 1 and all("/" in name for name in files):
            files = {k.split("/", 1)[1]: v for k, v in files.items()}
    else:
        raise HTTPException(422, "Chỉ hỗ trợ tệp HTML hoặc ZIP.")
    if not files.get("index.html", b"").strip() or b"\0" in files["index.html"]:
        raise HTTPException(422, "Cần index.html ở thư mục gốc của game.")
    return files


async def stage(db: AsyncSession, auth: AuthenticatedContext, request_id: str, meta: UploadRequest,
                package: UploadFile, cover: UploadFile | None, existing: bool) -> dict:
    files = await run_in_threadpool(unpack, package.filename or "", await package.read(64 * MB + 1))
    game = await db.get(GameRecord, meta.slug)
    if existing != bool(game):
        raise HTTPException(409, "Mã game đã tồn tại hoặc game cần cập nhật không còn trong kho.")
    if not game:
        game = GameRecord(id=meta.slug, slug=meta.slug, title=meta.title, studio=meta.studio,
                          genre=meta.genre, subtitle=meta.subtitle, version=meta.version,
                          publication_status="Draft", thumbnail="/game-placeholder.svg")
        db.add(game)
    elif game.version == meta.version:
        raise HTTPException(409, "Phiên bản đã tồn tại.")
    elif not await db.scalar(select(GameBuild.id).where(GameBuild.game_id == game.id).limit(1)):
        # Preserve the original bundled release as a rollback target.
        db.add(GameBuild(game_id=game.id, version=game.version, files=0, size=0,
                         entry=game.runtime_url or "", thumbnail=game.thumbnail, notes="Bản tích hợp"))
    build = GameBuild(game_id=game.id, version=meta.version, notes=meta.reason, files=len(files),
                      size=sum(map(len, files.values())), thumbnail=game.thumbnail)
    build.entry = "/runtime/" + build.id + "/index.html"
    if cover and cover.filename:
        raw = await cover.read(3 * MB + 1)
        if len(raw) > 3 * MB:
            raise HTTPException(413, "Ảnh bìa tối đa 3 MB.")
        if raw.startswith(b"\x89PNG\r\n\x1a\n"):
            ext = "png"
        elif raw.startswith(b"\xff\xd8\xff"):
            ext = "jpg"
        elif raw.startswith(b"RIFF") and raw[8:12] == b"WEBP":
            ext = "webp"
        else:
            raise HTTPException(422, "Ảnh bìa cần ở dạng PNG, JPEG hoặc WebP.")
        build.thumbnail = f"/covers/{build.id}.{ext}"
        files["@cover"] = raw
    if not existing:
        game.runtime_url, game.thumbnail = build.entry, build.thumbnail
    try:
        await db.flush([game])
        db.add(build)
        await db.flush()
        db.add_all(BuildFile(build_id=build.id, path=k, content=v) for k, v in files.items())
        await AdminService.write_audit(db, actor=auth.user, action="games.upload", target_resource="game",
                                       target_id=game.id, reason=meta.reason, request_id=request_id)
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(409, "Mã game hoặc phiên bản đã tồn tại.") from exc
    return {"id": game.id, "buildId": build.id}


def runtime_path(build_id: str, auth: AuthenticatedContext, preview: bool = False) -> str:
    # Scoped to one game build. This is not an app access token.
    settings = get_settings()
    ticket = jwt.encode({
        "aud": "game-assets", "build": build_id, "sid": auth.session.id, "preview": preview,
        "exp": utcnow() + timedelta(minutes=30 if preview else 240),
    }, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return f"/runtime/{ticket}/index.html"
