from __future__ import annotations

import hashlib
import json
from datetime import timezone

from fastapi import HTTPException, status
from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import (
    ActivityLog,
    Character,
    GameProfile,
    GameSave,
    PlayHistory,
    PlaySession,
    PlayerFavorite,
    SaveLock,
    SaveVersion,
    User,
)
from app.db.models.user import utcnow
from app.schemas.profile_schema import CharacterConfigSchema, GameSaveRequest

MAX_SAVE_BYTES = 256 * 1024  # 256 KB per save slot
MAX_SAVE_VERSIONS = 10


class ProfileService:
    @staticmethod
    async def get_or_create_game_profile(
        db: AsyncSession, user_id: str, game_id: str
    ) -> GameProfile:
        profile = (
            await db.execute(
                select(GameProfile).where(
                    GameProfile.user_id == user_id,
                    GameProfile.game_id == game_id,
                )
            )
        ).scalar_one_or_none()
        if not profile:
            profile = GameProfile(user_id=user_id, game_id=game_id)
            db.add(profile)
            await db.flush()
        return profile

    @staticmethod
    async def upsert_character(
        db: AsyncSession, user: User, payload: CharacterConfigSchema
    ) -> dict:
        char = (
            await db.execute(select(Character).where(Character.user_id == user.id))
        ).scalar_one_or_none()
        if not char:
            char = Character(user_id=user.id)
            db.add(char)

        db.add(ActivityLog(user_id=user.id, action="character"))
        char.name = payload.name.strip()
        char.body_type = payload.bodyType
        char.face = payload.face
        char.hairstyle = payload.hairstyle
        char.hair_color = payload.hairColor
        char.skin_tone = payload.skinTone
        char.eyes = payload.eyes
        char.outfit = payload.outfit
        char.accessory = payload.accessory
        char.is_confirmed = True
        char.updated_at = utcnow()
        await db.commit()

        return payload.model_dump()

    @staticmethod
    async def toggle_favorite(db: AsyncSession, user: User, game_id: str) -> dict:
        existing = (
            await db.execute(
                select(PlayerFavorite).where(
                    PlayerFavorite.user_id == user.id,
                    PlayerFavorite.game_id == game_id,
                )
            )
        ).scalar_one_or_none()

        db.add(
            ActivityLog(
                user_id=user.id,
                action="unfavorite" if existing else "favorite",
                game_id=game_id,
            )
        )
        if existing:
            await db.delete(existing)
            is_favorite = False
        else:
            db.add(PlayerFavorite(user_id=user.id, game_id=game_id))
            is_favorite = True
        await db.commit()

        favs = (
            await db.execute(
                select(PlayerFavorite.game_id).where(PlayerFavorite.user_id == user.id)
            )
        ).scalars().all()
        return {"gameId": game_id, "isFavorite": is_favorite, "favorites": list(favs)}

    @staticmethod
    async def record_play_session(
        db: AsyncSession, user: User, game_id: str, score: int = 0
    ) -> dict:
        now = utcnow()
        profile = await ProfileService.get_or_create_game_profile(db, user.id, game_id)
        profile.sessions_count += 1
        profile.best_score = max(profile.best_score, score)
        profile.last_played_at = now
        profile.updated_at = now

        row = (
            await db.execute(
                select(PlayHistory).where(
                    PlayHistory.user_id == user.id,
                    PlayHistory.game_id == game_id,
                )
            )
        ).scalar_one_or_none()

        if row:
            row.sessions_count += 1
            row.best_score = max(row.best_score, score)
            row.last_played_at = now
        else:
            row = PlayHistory(
                user_id=user.id,
                game_id=game_id,
                sessions_count=1,
                best_score=score,
                last_played_at=now,
            )
            db.add(row)

        db.add(ActivityLog(user_id=user.id, action="play", game_id=game_id))
        next_xp = user.xp_percent + 8
        if next_xp >= 100:
            user.level += 1
            user.xp_percent = next_xp % 100
        else:
            user.xp_percent = next_xp
        user.updated_at = now
        await db.commit()

        return {
            "gameId": row.game_id,
            "sessions": row.sessions_count,
            "bestScore": row.best_score,
            "lastPlayed": row.last_played_at.isoformat(),
            "level": user.level,
            "xpPercent": user.xp_percent,
        }

    @staticmethod
    async def _prune_save_versions(db: AsyncSession, save_id: str) -> None:
        versions = (
            await db.execute(
                select(SaveVersion.id)
                .where(SaveVersion.save_id == save_id)
                .order_by(SaveVersion.revision.desc())
            )
        ).scalars().all()
        if len(versions) > MAX_SAVE_VERSIONS:
            stale_ids = versions[MAX_SAVE_VERSIONS:]
            await db.execute(delete(SaveVersion).where(SaveVersion.id.in_(stale_ids)))

    @staticmethod
    async def upsert_save(
        db: AsyncSession, user: User, game_id: str, payload: GameSaveRequest
    ) -> dict:
        serialized = json.dumps(payload.payload, separators=(",", ":"), sort_keys=True)
        raw_bytes = serialized.encode("utf-8")
        size_bytes = len(raw_bytes)
        if size_bytes > MAX_SAVE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail=f"Cloud save payload exceeds limit of {MAX_SAVE_BYTES // 1024} KB",
            )
        checksum = hashlib.sha256(raw_bytes).hexdigest()
        profile = await ProfileService.get_or_create_game_profile(db, user.id, game_id)

        save = (
            await db.execute(
                select(GameSave)
                .where(
                    GameSave.user_id == user.id,
                    GameSave.game_id == game_id,
                    GameSave.slot == payload.slot,
                )
                .with_for_update()
            )
        ).scalar_one_or_none()

        now = utcnow()
        try:
            if save:
                if await db.get(SaveLock, save.id):
                    raise HTTPException(423, "Ô lưu đang được bảo vệ khỏi ghi đè.")
                current_rev = save.revision
                if payload.expectedRevision is not None and payload.expectedRevision != current_rev:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=f"Save conflict: expected revision {payload.expectedRevision}, current revision is {current_rev}",
                    )
                next_rev = current_rev + 1
                res = await db.execute(
                    update(GameSave)
                    .where(GameSave.id == save.id, GameSave.revision == current_rev)
                    .values(
                        profile_id=profile.id,
                        save_type=payload.saveType,
                        revision=next_rev,
                        game_version=payload.gameVersion,
                        schema_version=payload.schemaVersion,
                        payload_json=serialized,
                        size_bytes=size_bytes,
                        checksum=checksum,
                        updated_at=now,
                    )
                )
                if not res.rowcount:
                    await db.rollback()
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="Save conflict: concurrent modification detected",
                    )
                save_id = save.id
                save_profile_id = profile.id
                save_revision = next_rev
            else:
                if payload.expectedRevision is not None and payload.expectedRevision != 0:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=f"Save conflict: slot does not exist yet (expected revision {payload.expectedRevision})",
                    )
                save = GameSave(
                    profile_id=profile.id,
                    user_id=user.id,
                    game_id=game_id,
                    slot=payload.slot,
                    save_type=payload.saveType,
                    revision=1,
                    game_version=payload.gameVersion,
                    schema_version=payload.schemaVersion,
                    payload_json=serialized,
                    size_bytes=size_bytes,
                    checksum=checksum,
                    updated_at=now,
                )
                db.add(save)
                await db.flush()
                save_id = save.id
                save_profile_id = profile.id
                save_revision = 1

            db.add(
                SaveVersion(
                    save_id=save_id,
                    revision=save_revision,
                    game_version=payload.gameVersion,
                    schema_version=payload.schemaVersion,
                    payload_json=serialized,
                    size_bytes=size_bytes,
                    checksum=checksum,
                )
            )
            db.add(ActivityLog(user_id=user.id, action="save", game_id=game_id))
            await db.flush()
            await ProfileService._prune_save_versions(db, save_id)
            await db.commit()
        except IntegrityError as exc:
            await db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Save conflict: concurrent modification detected",
            ) from exc

        return {
            "id": save_id,
            "profileId": save_profile_id,
            "gameId": game_id,
            "slot": payload.slot,
            "saveType": payload.saveType,
            "revision": save_revision,
            "sizeBytes": size_bytes,
            "checksum": checksum,
            "updatedAt": now.isoformat(),
            "payload": payload.payload,
        }

    @staticmethod
    async def get_save(
        db: AsyncSession, user: User, game_id: str, slot: str = "primary"
    ) -> dict | None:
        save = (
            await db.execute(
                select(GameSave).where(
                    GameSave.user_id == user.id,
                    GameSave.game_id == game_id,
                    GameSave.slot == slot,
                )
            )
        ).scalar_one_or_none()
        if not save:
            return None
        return {
            "id": save.id,
            "profileId": save.profile_id,
            "gameId": save.game_id,
            "slot": save.slot,
            "saveType": save.save_type,
            "revision": save.revision,
            "sizeBytes": save.size_bytes,
            "gameVersion": save.game_version,
            "schemaVersion": save.schema_version,
            "checksum": save.checksum,
            "updatedAt": save.updated_at.isoformat(),
            "payload": json.loads(save.payload_json),
        }

    @staticmethod
    async def list_save_versions(
        db: AsyncSession, user: User, game_id: str, slot: str
    ) -> list[dict]:
        save = (
            await db.execute(
                select(GameSave).where(
                    GameSave.user_id == user.id,
                    GameSave.game_id == game_id,
                    GameSave.slot == slot,
                )
            )
        ).scalar_one_or_none()
        if not save:
            raise HTTPException(status_code=404, detail="Save slot not found")
        rows = (
            await db.execute(
                select(SaveVersion)
                .where(SaveVersion.save_id == save.id)
                .order_by(SaveVersion.revision.desc())
            )
        ).scalars().all()
        return [
            {
                "id": v.id,
                "revision": v.revision,
                "gameVersion": v.game_version,
                "schemaVersion": v.schema_version,
                "sizeBytes": v.size_bytes,
                "checksum": v.checksum,
                "createdAt": v.created_at.isoformat(),
            }
            for v in rows
        ]

    @staticmethod
    async def restore_save_version(
        db: AsyncSession, user: User, game_id: str, slot: str, target_revision: int
    ) -> dict:
        save = (
            await db.execute(
                select(GameSave)
                .where(
                    GameSave.user_id == user.id,
                    GameSave.game_id == game_id,
                    GameSave.slot == slot,
                )
                .with_for_update()
            )
        ).scalar_one_or_none()
        if not save:
            raise HTTPException(status_code=404, detail="Save slot not found")
        if await db.get(SaveLock, save.id):
            raise HTTPException(423, "Ô lưu đang được bảo vệ khỏi ghi đè.")

        version = (
            await db.execute(
                select(SaveVersion).where(
                    SaveVersion.save_id == save.id,
                    SaveVersion.revision == target_revision,
                )
            )
        ).scalar_one_or_none()
        if not version:
            raise HTTPException(status_code=404, detail="Save revision not found")

        now = utcnow()
        save.revision += 1
        save.game_version = version.game_version
        save.schema_version = version.schema_version
        save.payload_json = version.payload_json
        save.size_bytes = version.size_bytes
        save.checksum = version.checksum
        save.updated_at = now

        db.add(
            SaveVersion(
                save_id=save.id,
                revision=save.revision,
                game_version=save.game_version,
                schema_version=save.schema_version,
                payload_json=save.payload_json,
                size_bytes=save.size_bytes,
                checksum=save.checksum,
            )
        )
        db.add(ActivityLog(user_id=user.id, action="save_restore", game_id=game_id))
        await db.flush()
        await ProfileService._prune_save_versions(db, save.id)
        await db.commit()
        return {
            "id": save.id,
            "gameId": save.game_id,
            "slot": save.slot,
            "revision": save.revision,
            "restoredFromRevision": target_revision,
            "checksum": save.checksum,
            "payload": json.loads(save.payload_json),
        }

    @staticmethod
    async def delete_save(db: AsyncSession, user: User, game_id: str, slot: str) -> dict:
        save = (
            await db.execute(
                select(GameSave)
                .where(
                    GameSave.user_id == user.id,
                    GameSave.game_id == game_id,
                    GameSave.slot == slot,
                )
                .with_for_update()
            )
        ).scalar_one_or_none()
        if not save:
            raise HTTPException(status_code=404, detail="Save slot not found")
        if await db.get(SaveLock, save.id):
            raise HTTPException(423, "Ô lưu đang được bảo vệ khỏi ghi đè.")

        await db.execute(delete(SaveVersion).where(SaveVersion.save_id == save.id))
        await db.delete(save)
        db.add(ActivityLog(user_id=user.id, action="save_delete", game_id=game_id))
        await db.commit()
        return {"deleted": True, "gameId": game_id, "slot": slot}

    @staticmethod
    async def start_play_session(
        db: AsyncSession, user: User, game_id: str, build_id: str | None = None
    ) -> PlaySession:
        now = utcnow()
        profile = await ProfileService.get_or_create_game_profile(db, user.id, game_id)
        profile.sessions_count += 1
        profile.last_played_at = now
        profile.updated_at = now

        ps = PlaySession(
            profile_id=profile.id,
            user_id=user.id,
            game_id=game_id,
            build_id=build_id,
            status="active",
            started_at=now,
            last_heartbeat_at=now,
        )
        db.add(ps)

        # Keep PlayHistory synchronized for existing dashboards
        hist = (
            await db.execute(
                select(PlayHistory).where(
                    PlayHistory.user_id == user.id, PlayHistory.game_id == game_id
                )
            )
        ).scalar_one_or_none()
        if hist:
            hist.sessions_count += 1
            hist.last_played_at = now
        else:
            db.add(
                PlayHistory(
                    user_id=user.id, game_id=game_id, sessions_count=1, last_played_at=now
                )
            )

        db.add(ActivityLog(user_id=user.id, action="play", game_id=game_id))
        await db.commit()
        await db.refresh(ps)
        return ps

    @staticmethod
    async def heartbeat_play_session(
        db: AsyncSession,
        user: User,
        session_id: str,
        *,
        score: int = 0,
        delta_seconds: int = 0,
    ) -> PlaySession:
        ps = (
            await db.execute(
                select(PlaySession).where(
                    PlaySession.id == session_id, PlaySession.user_id == user.id
                )
            )
        ).scalar_one_or_none()
        if not ps:
            raise HTTPException(status_code=404, detail="Play session not found")
        if ps.status != "active":
            raise HTTPException(status_code=409, detail=f"Play session is already {ps.status}")

        now = utcnow()
        ps.last_heartbeat_at = now
        ps.duration_seconds += delta_seconds
        ps.score = max(ps.score, score)
        await db.commit()
        await db.refresh(ps)
        return ps

    @staticmethod
    async def terminate_play_session(db: AsyncSession, session_id: str, user_id: str) -> None:
        ps = (
            await db.execute(
                select(PlaySession).where(
                    PlaySession.id == session_id, PlaySession.user_id == user_id
                )
            )
        ).scalar_one_or_none()
        if ps and ps.status == "active":
            ps.status = "terminated"
            ps.ended_at = utcnow()
            await db.commit()

    @staticmethod
    async def end_play_session(
        db: AsyncSession,
        user: User,
        session_id: str,
        *,
        score: int = 0,
        duration_seconds: int | None = None,
    ) -> dict:
        ps = (
            await db.execute(
                select(PlaySession)
                .where(PlaySession.id == session_id, PlaySession.user_id == user.id)
                .with_for_update()
            )
        ).scalar_one_or_none()
        if not ps:
            raise HTTPException(status_code=404, detail="Play session not found")
        if ps.status != "active":
            raise HTTPException(status_code=409, detail=f"Play session is already {ps.status}")

        now = utcnow()
        started = ps.started_at
        if started.tzinfo is None:
            started = started.replace(tzinfo=timezone.utc)
        elapsed = max(0, int((now - started).total_seconds()))
        final_duration = (
            duration_seconds
            if duration_seconds is not None
            else max(ps.duration_seconds, elapsed)
        )
        final_score = max(ps.score, score)

        ps.status = "ended"
        ps.score = final_score
        ps.duration_seconds = final_duration
        ps.ended_at = now

        profile = await db.get(GameProfile, ps.profile_id)
        if profile:
            profile.total_play_seconds += final_duration
            profile.best_score = max(profile.best_score, final_score)
            profile.last_played_at = now
            profile.updated_at = now

        hist = (
            await db.execute(
                select(PlayHistory).where(
                    PlayHistory.user_id == user.id, PlayHistory.game_id == ps.game_id
                )
            )
        ).scalar_one_or_none()
        if hist:
            hist.best_score = max(hist.best_score, final_score)
            hist.last_played_at = now

        next_xp = user.xp_percent + 8
        if next_xp >= 100:
            user.level += 1
            user.xp_percent = next_xp % 100
        else:
            user.xp_percent = next_xp
        user.updated_at = now

        db.add(ActivityLog(user_id=user.id, action="play_end", game_id=ps.game_id))
        await db.commit()

        return {
            "sessionId": ps.id,
            "gameId": ps.game_id,
            "status": ps.status,
            "score": ps.score,
            "durationSeconds": ps.duration_seconds,
            "totalPlaySeconds": profile.total_play_seconds if profile else final_duration,
            "bestScore": profile.best_score if profile else final_score,
            "level": user.level,
            "xpPercent": user.xp_percent,
        }
