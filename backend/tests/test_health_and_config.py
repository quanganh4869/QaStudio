from __future__ import annotations

import pytest
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.configuration.settings import Settings
from app.db.db_connection import Database


async def test_health_live_and_ready_endpoints(client):
    res = await client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["data"]["status"] == "ok"

    live = await client.get("/api/v1/health/live")
    assert live.status_code == 200
    assert live.json()["data"]["status"] == "alive"

    ready = await client.get("/api/v1/health/ready")
    assert ready.status_code == 200
    assert ready.json()["data"] == {"status": "ready", "database": "ok"}


async def test_readiness_returns_503_when_db_fails(client, monkeypatch):
    class BrokenSession:
        async def execute(self, *_args, **_kwargs):
            raise RuntimeError("DB connection dropped")

    async def broken_db():
        yield BrokenSession()

    from app.configuration.context import create_app
    from httpx import ASGITransport, AsyncClient

    app = create_app()
    app.dependency_overrides[Database.get_async_db_session] = broken_db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as ac:
        ready = await ac.get("/api/v1/health/ready")
    assert ready.status_code == 503
    assert ready.json()["success"] is False


def test_production_secret_validator_blocks_default_secrets():
    with pytest.raises(ValidationError, match="JWT_SECRET"):
        Settings(_env_file=None, ENVIRONMENT="production")

    with pytest.raises(ValidationError, match="DATA_ENCRYPTION_KEY"):
        Settings(
            _env_file=None,
            ENVIRONMENT="staging",
            JWT_SECRET="s" * 48,
        )

    with pytest.raises(ValidationError, match="EMAIL_INDEX_PEPPER"):
        Settings(
            _env_file=None,
            ENVIRONMENT="production",
            JWT_SECRET="s" * 48,
            DATA_ENCRYPTION_KEY="k" * 44,
        )

    valid = Settings(
        _env_file=None,
        ENVIRONMENT="production",
        JWT_SECRET="s" * 48,
        DATA_ENCRYPTION_KEY="k" * 44,
        EMAIL_INDEX_PEPPER="p" * 48,
    )
    assert valid.cookie_secure is True
