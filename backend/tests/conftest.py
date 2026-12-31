from __future__ import annotations

import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.configuration.context import create_app
from app.db.db_connection import Database
from app.db.seed import seed_initial_data


@pytest_asyncio.fixture
async def client(tmp_path):
    db_file = tmp_path / "test_qastudio.db"
    Database.set_url_override(f"sqlite+aiosqlite:///{db_file.as_posix()}")
    await Database.create_tables()

    session_factory = Database.get_sessionmaker()
    async with session_factory() as session:
        await seed_initial_data(session)

    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    await Database.dispose()
    Database.set_url_override(None)
