"""Admin read models. Only explicitly selected fields may leave the database."""
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.configuration.settings import get_settings
from app.core.security.crypto import compute_email_blind_index
from app.db.models import (
    ActivityLog, AuditLog, Character, GameRecord, GameRestriction, GameSave,
    PlayerBan, PlayerFavorite, PlayHistory, SaveLock, User, UserReport, UserSession,
)
from app.db.models.user import utcnow
from app.services.admin_service import AdminService
from app.services.game_service import GameService


def sections():
    active = (UserSession.status == "active") & (UserSession.expires_at > utcnow())
    sessions = select(func.count()).where(
        UserSession.user_id == User.id, active
    ).scalar_subquery()
    admins = [compute_email_blind_index(e) for e in get_settings().admin_email_set]
    role = case((User.is_admin & User.email_blind_index.in_(admins), "admin"), else_="user")
    session_state = case(
        (active, "active"), (UserSession.status == "active", "expired"), else_=UserSession.status
    )
    # Each section has an owner, timestamp and a category used for filtering and charts.
    return {
        "bans": (PlayerBan, PlayerBan.user_id, PlayerBan.created_at, case(
            (PlayerBan.lifted_at.is_(None), "suspended"),
            (PlayerBan.lifted_at >= PlayerBan.expires, "expired"),
            else_="lifted"
        ), {"reason": PlayerBan.reason, "expires": PlayerBan.expires, "liftedAt": PlayerBan.lifted_at}),
        "users": (User, User.id, User.created_at, User.status, {
            "email": User.email_masked, "role": role, "provider": User.provider,
            "level": User.level, "xp": User.xp_percent, "lastLogin": User.last_login_at,
            "sessions": sessions,
        }),
        "sessions": (UserSession, UserSession.user_id, UserSession.created_at, session_state, {
            "ip": UserSession.ip_masked, "device": UserSession.user_agent,
            "expires": UserSession.expires_at, "lastActivity": UserSession.last_activity_at,
        }),
        "characters": (Character, Character.user_id, Character.updated_at,
                       case((Character.is_confirmed, "confirmed"), else_="pending"), {
            "character": Character.name, "outfit": Character.outfit, "hair": Character.hairstyle,
            "accessory": Character.accessory, "body": Character.body_type,
        }),
        "history": (PlayHistory, PlayHistory.user_id, PlayHistory.last_played_at, PlayHistory.game_id, {
            "gameId": PlayHistory.game_id, "plays": PlayHistory.sessions_count,
            "score": PlayHistory.best_score,
        }),
        "favorites": (PlayerFavorite, PlayerFavorite.user_id, PlayerFavorite.created_at,
                      PlayerFavorite.game_id, {"gameId": PlayerFavorite.game_id}),
        "saves": (GameSave, GameSave.user_id, GameSave.updated_at, GameSave.game_id, {
            "gameId": GameSave.game_id, "slot": GameSave.slot, "version": GameSave.game_version,
            "schema": GameSave.schema_version, "size": func.length(GameSave.payload_json),
            "checksum": GameSave.checksum,
            "access": case((select(SaveLock.save_id).where(
                SaveLock.save_id == GameSave.id
            ).exists(), "locked"), else_="writable"),
        }),
        "reports": (UserReport, UserReport.user_id, UserReport.created_at, UserReport.status, {
            "topic": UserReport.topic, "message": UserReport.message, "gameId": UserReport.game_id,
            "updated": UserReport.updated_at,
        }),
        "events": (ActivityLog, ActivityLog.user_id, ActivityLog.created_at, ActivityLog.action, {
            "gameId": ActivityLog.game_id,
        }),
        "audit": (AuditLog, AuditLog.actor_user_id, AuditLog.created_at, AuditLog.target_resource, {
            "action": AuditLog.action, "target": AuditLog.target_id, "reason": AuditLog.reason,
            "requestId": AuditLog.request_id, "result": AuditLog.result,
        }),
        "restrictions": (GameRestriction, GameRestriction.user_id, GameRestriction.created_at,
                         GameRestriction.game_id, {"gameId": GameRestriction.game_id}),
    }


def serialize(row):
    return {k: (v.replace(tzinfo=timezone.utc).isoformat() if isinstance(v, datetime) else v)
            for k, v in row.items()}


async def records(db: AsyncSession, kind: str, q="", category="", page=1, limit=15,
                  user="", game="", days=0):
    spec = sections().get(kind)
    if not spec:
        raise HTTPException(404, "Không có mục này.")
    model, owner, timestamp, group, fields = spec
    key = model.id if model != GameRestriction else owner + "/" + model.game_id
    selected = dict(id=key, userId=owner, name=User.display_name, time=timestamp,
                    category=group, **fields)
    stmt = select(*(col.label(k) for k, col in selected.items())).select_from(model)
    if model != User:
        stmt = stmt.outerjoin(User, User.id == owner)
    if q:
        searchable = [key, owner, User.display_name, group]
        searchable.extend(v for k, v in fields.items() if k in {
            "character", "email", "provider", "role", "ip", "device", "gameId", "slot",
            "message", "topic", "action", "target", "requestId", "reason", "version",
        })
        stmt = stmt.where(or_(*(col.icontains(q, autoescape=True) for col in searchable)))
    if user:
        stmt = stmt.where(owner == user)
    if game and "gameId" in fields:
        stmt = stmt.where(fields["gameId"] == game)
    if days:
        stmt = stmt.where(timestamp >= utcnow() - timedelta(days=days))
    sub = stmt.with_only_columns(group.label("category"), maintain_column_froms=True).subquery()
    counts = dict((await db.execute(
        select(sub.c.category, func.count()).group_by(sub.c.category)
    )).all())
    if category:
        stmt = stmt.where(group == category)
    rows = await db.execute(stmt.order_by(timestamp.desc(), key).offset((page - 1) * limit).limit(limit))
    return {"items": [serialize(r) for r in rows.mappings()], "groups": counts,
            "total": counts.get(category, 0) if category else sum(counts.values())}


async def dashboard(db: AsyncSession, days: int):
    data = await AdminService.get_overview(db)
    today = utcnow().date()
    start = today - timedelta(days=days - 1)
    daily = {str(start + timedelta(days=i)): {} for i in range(days)}
    for name, column, condition in [
        ("users", User.created_at, True), ("sessions", UserSession.created_at, True),
        ("reports", UserReport.created_at, True), ("audit", AuditLog.created_at, True),
        ("plays", ActivityLog.created_at, ActivityLog.action == "play"),
    ]:
        day = func.date(column)
        for date, count in (await db.execute(
            select(day, func.count()).where(column >= start, condition).group_by(day)
        )).all():
            if str(date) in daily:
                daily[str(date)][name] = count
    data["daily"] = [{"date": day, **counts} for day, counts in daily.items()]
    games = await GameService.list_games(db, include_all=True)
    totals = {}
    for label, model, metric in [
        ("plays", PlayHistory, func.sum(PlayHistory.sessions_count)),
        ("players", PlayHistory, func.count()), ("favorites", PlayerFavorite, func.count()),
        ("saves", GameSave, func.count()), ("reports", UserReport, func.count()),
    ]:
        totals[label] = dict((await db.execute(
            select(model.game_id, metric).group_by(model.game_id)
        )).all())
    for game in games:
        game.update({key: values.get(game["id"], 0) for key, values in totals.items()})
    data["games"] = games
    data["flags"] = await AdminService.list_flags(db)
    # Limit the feed directly, without counting the entire event log on each refresh.
    for key, model, fields, condition, limit in [
        ("recent", ActivityLog, [ActivityLog.action.label("category")], True, 6),
        ("queue", UserReport, [UserReport.message], UserReport.status == "New", 4),
    ]:
        rows = await db.execute(
            select(model.id, model.created_at.label("time"), model.game_id.label("gameId"),
                   User.display_name.label("name"), *fields)
            .outerjoin(User, model.user_id == User.id)
            .where(condition).order_by(model.created_at.desc()).limit(limit)
        )
        data[key] = [serialize(r) for r in rows.mappings()]
    return data
