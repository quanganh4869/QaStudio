from __future__ import annotations

import asyncio
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError

from app.core.security.crypto import compute_email_blind_index, encrypt_email, hash_password, mask_email
from app.db.db_connection import Database
from app.db.models import GameSave, User

BACKEND_DIR = Path(__file__).resolve().parents[1]


async def test_alembic_upgrade_downgrade_roundtrip_on_temp_db(tmp_path):
    db_file = tmp_path / "alembic_test.db"
    db_url = f"sqlite+aiosqlite:///{db_file.as_posix()}"

    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)

    # Run upgrade -> verify tables -> downgrade -> upgrade in worker thread
    await asyncio.to_thread(command.upgrade, cfg, "head")

    Database.set_url_override(db_url)
    try:
        async with Database.get_async_engine().connect() as conn:
            tables = await conn.run_sync(lambda sync_conn: set(inspect(sync_conn).get_table_names()))
            expected = {
                "users",
                "user_sessions",
                "login_history",
                "password_reset_tokens",
                "characters",
                "games",
                "game_profiles",
                "play_sessions",
                "play_history",
                "player_favorites",
                "game_saves",
                "save_versions",
                "save_locks",
                "game_restrictions",
                "user_reports",
                "activity_logs",
                "audit_logs",
                "feature_flags",
                "game_builds",
                "build_files",
                "broadcasts",
                "player_bans",
                "alembic_version",
            }
            assert expected.issubset(tables)
    finally:
        await Database.dispose()
        Database.set_url_override(None)

    await asyncio.to_thread(command.downgrade, cfg, "base")
    await asyncio.to_thread(command.upgrade, cfg, "head")


async def test_sqlite_foreign_keys_and_role_check_constraint_enforced(client):
    async with Database.get_sessionmaker()() as db:
        fk_state = (await db.execute(text("PRAGMA foreign_keys"))).scalar_one()
        assert fk_state == 1

        # Invalid role rejected by CHECK (role IN ('user', 'admin'))
        bad_user = User(
            display_name="InvalidRole",
            email_encrypted=encrypt_email("badrole@example.com"),
            email_blind_index=compute_email_blind_index("badrole@example.com"),
            email_masked=mask_email("badrole@example.com"),
            password_hash=hash_password("ValidPass123"),
            role="superadmin",
        )
        db.add(bad_user)
        with pytest.raises(IntegrityError):
            await db.commit()
        await db.rollback()

        # Valid user created, then invalid game_id FK rejected on game_saves
        good_user = User(
            display_name="FkTester",
            email_encrypted=encrypt_email("fktester@example.com"),
            email_blind_index=compute_email_blind_index("fktester@example.com"),
            email_masked=mask_email("fktester@example.com"),
            password_hash=hash_password("ValidPass123"),
            role="user",
        )
        db.add(good_user)
        await db.commit()

        orphan_save = GameSave(
            user_id=good_user.id,
            game_id="non-existent-game",
            slot="primary",
            payload_json="{}",
        )
        db.add(orphan_save)
        with pytest.raises(IntegrityError):
            await db.commit()
        await db.rollback()
