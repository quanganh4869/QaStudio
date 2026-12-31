import pytest
from sqlalchemy import select

from app.db.db_connection import Database
from app.db.models import User


@pytest.mark.asyncio
async def test_register_encrypts_email_and_hashes_password_in_db(client):
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "player.one@example.com",
            "password": "PlayerPass123",
            "display_name": "Maren",
        },
    )
    assert res.status_code == 201
    body = res.json()
    assert body["success"] is True
    assert body["data"]["accessToken"]
    assert body["data"]["user"]["email"] == "player.one@example.com"
    assert body["data"]["user"]["isAdmin"] is False

    # Verify DB does NOT contain plaintext email or password
    async with Database.get_sessionmaker()() as db:
        user = (await db.execute(select(User))).scalar_one()
        assert "player.one@example.com" not in user.email_encrypted
        assert "PlayerPass123" not in user.password_hash
        assert user.password_hash.startswith("$argon2id$")
        assert len(user.email_blind_index) == 64


@pytest.mark.asyncio
async def test_duplicate_email_and_weak_password_validation(client):
    weak = await client.post(
        "/api/v1/auth/register",
        json={"email": "weak@example.com", "password": "short", "display_name": "Weak"},
    )
    assert weak.status_code == 422

    first = await client.post(
        "/api/v1/auth/register",
        json={"email": "dup@example.com", "password": "ValidPass123", "display_name": "First"},
    )
    assert first.status_code == 201

    dup = await client.post(
        "/api/v1/auth/register",
        json={"email": "DUP@example.com", "password": "ValidPass123", "display_name": "Second"},
    )
    assert dup.status_code == 409


@pytest.mark.asyncio
async def test_login_refresh_rotation_reuse_detection_and_logout(client):
    await client.post(
        "/api/v1/auth/register",
        json={"email": "rot@example.com", "password": "RotatePass123", "display_name": "Orin"},
    )

    bad = await client.post(
        "/api/v1/auth/login",
        json={"email": "rot@example.com", "password": "WrongPassword1"},
    )
    assert bad.status_code == 401

    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "rot@example.com", "password": "RotatePass123"},
    )
    assert login.status_code == 200
    data = login.json()["data"]
    token1 = data["accessToken"]
    refresh1 = data["refreshToken"]

    me = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token1}"})
    assert me.status_code == 200
    assert me.json()["data"]["displayName"] == "Orin"

    # Rotate refresh token
    ref = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh1})
    assert ref.status_code == 200
    refresh2 = ref.json()["data"]["refreshToken"]
    assert refresh2 != refresh1

    # Reuse old rotated refresh token -> must fail AND revoke all active sessions
    reuse = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh1})
    assert reuse.status_code == 401

    # New refresh token should now also be revoked due to reuse detection
    after_reuse = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh2})
    assert after_reuse.status_code == 401

    # Login again & test explicit logout revocation
    login2 = await client.post(
        "/api/v1/auth/login",
        json={"email": "rot@example.com", "password": "RotatePass123"},
    )
    token2 = login2.json()["data"]["accessToken"]
    out = await client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {token2}"})
    assert out.status_code == 200

    me_after = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token2}"})
    assert me_after.status_code == 401
