from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import FeatureFlag, GameRecord, PlayerBan, User

SEED_GAMES = [
    {
        "id": "neo-arcadia",
        "slug": "neo-arcadia",
        "title": "NEON SKY FIGHTER",
        "subtitle": "Không Chiến Neon · Cyberpunk Arcade Jet Dogfight",
        "studio": "QAStudio",
        "genre": "Action",
        "version": "v1.2.0",
        "publication_status": "Published",
        "thumbnail": "/games/neo-arcadia/logo-cover.webp",
        "runtime_url": "/games/neo-arcadia/index.html",
    },
    {
        "id": "da-nang-3586",
        "slug": "da-nang-3586",
        "title": "DA NANG 3586",
        "subtitle": "The Last Survivor",
        "studio": "QAStudio",
        "genre": "Survival",
        "version": "v0.1.0",
        "publication_status": "Published",
        "thumbnail": "/games/da-nang-3586/cover.webp",
        "runtime_url": "http://localhost:5174/",
    },
    {
        "id": "chieu-nay-da-bong",
        "slug": "chieu-nay-da-bong",
        "title": "Chiều Nay Đá Bóng",
        "subtitle": "Bóng đá sân làng nhịp độ nhanh",
        "studio": "QAStudio",
        "genre": "Action",
        "version": "v1.18.0",
        "publication_status": "Published",
        "thumbnail": "/games/chieu-nay-da-bong/title.png",
        "runtime_url": "/games/chieu-nay-da-bong/index.html",
    },
]

SEED_FLAGS = [
    ("enable_reports", "Cho phép gửi phản hồi và báo lỗi", True),
    ("enable_hover_preview", "Enable muted gameplay preview on game cards", True),
    ("enable_cloud_saves", "Enable cloud save synchronization per game slot", True),
    ("maintenance_mode", "Place platform in maintenance mode", False),
]


async def seed_initial_data(session: AsyncSession) -> None:
    for item in SEED_GAMES:
        existing = (
            await session.execute(select(GameRecord).where(GameRecord.id == item["id"]))
        ).scalar_one_or_none()
        if not existing:
            session.add(GameRecord(**item))

    for key, desc, enabled in SEED_FLAGS:
        existing_flag = (
            await session.execute(select(FeatureFlag).where(FeatureFlag.key == key))
        ).scalar_one_or_none()
        if not existing_flag:
            session.add(FeatureFlag(key=key, description=desc, enabled=enabled))

    # Keep earlier account suspensions visible in the new ban history.
    active_ban = select(PlayerBan.id).where(
        PlayerBan.user_id == User.id, PlayerBan.lifted_at.is_(None)
    ).exists()
    for user in await session.scalars(select(User).where(User.status == "suspended", ~active_ban)):
        session.add(PlayerBan(user_id=user.id, created_at=user.updated_at,
                              reason="Tài khoản đã bị khóa trước khi có lịch sử ban."))

    await session.commit()
