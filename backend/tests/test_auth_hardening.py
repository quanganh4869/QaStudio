from __future__ import annotations

from sqlalchemy import select

from app.db.db_connection import Database
from app.db.models import LoginHistory, User
from app.services.auth_service import AuthService


async def test_logout_all_devices_revokes_every_session(client):
    await client.post(
        "/api/v1/auth/register",
        json={"email": "multi@example.com", "password": "MultiPass123", "display_name": "Multi"},
    )
    login1 = (
        await client.post(
            "/api/v1/auth/login",
            json={"email": "multi@example.com", "password": "MultiPass123"},
        )
    ).json()["data"]
    login2 = (
        await client.post(
            "/api/v1/auth/login",
            json={"email": "multi@example.com", "password": "MultiPass123"},
        )
    ).json()["data"]

    h1 = {"Authorization": f"Bearer {login1['accessToken']}"}
    h2 = {"Authorization": f"Bearer {login2['accessToken']}"}

    assert (await client.get("/api/v1/auth/me", headers=h1)).status_code == 200
    assert (await client.get("/api/v1/auth/me", headers=h2)).status_code == 200

    out = await client.post("/api/v1/auth/logout-all", headers=h1)
    assert out.status_code == 200
    assert out.json()["data"]["revokedSessions"] >= 2

    # Both sessions must now fail
    assert (await client.get("/api/v1/auth/me", headers=h1)).status_code == 401
    assert (await client.get("/api/v1/auth/me", headers=h2)).status_code == 401


async def test_change_password_revokes_other_sessions_and_updates_hash(client):
    reg = (
        await client.post(
            "/api/v1/auth/register",
            json={"email": "pw@example.com", "password": "OldPassword1", "display_name": "PwUser"},
        )
    ).json()["data"]
    other = (
        await client.post(
            "/api/v1/auth/login",
            json={"email": "pw@example.com", "password": "OldPassword1"},
        )
    ).json()["data"]

    h_curr = {"Authorization": f"Bearer {reg['accessToken']}"}
    h_other = {"Authorization": f"Bearer {other['accessToken']}"}

    # Wrong current password -> 400
    bad = await client.post(
        "/api/v1/auth/change-password",
        headers=h_curr,
        json={"current_password": "WrongPassword1", "new_password": "NewPassword2"},
    )
    assert bad.status_code == 400

    # Correct current password -> 200, revokes other session, keeps current session
    ok = await client.post(
        "/api/v1/auth/change-password",
        headers=h_curr,
        json={"current_password": "OldPassword1", "new_password": "NewPassword2"},
    )
    assert ok.status_code == 200
    assert ok.json()["data"]["revokedOtherSessions"] == 1

    assert (await client.get("/api/v1/auth/me", headers=h_curr)).status_code == 200
    assert (await client.get("/api/v1/auth/me", headers=h_other)).status_code == 401

    # Old password fails, new password works
    assert (
        await client.post(
            "/api/v1/auth/login", json={"email": "pw@example.com", "password": "OldPassword1"}
        )
    ).status_code == 401
    assert (
        await client.post(
            "/api/v1/auth/login", json={"email": "pw@example.com", "password": "NewPassword2"}
        )
    ).status_code == 200


async def test_forgot_and_reset_password_flow(client):
    reg = (
        await client.post(
            "/api/v1/auth/register",
            json={"email": "reset@example.com", "password": "InitPassword1", "display_name": "Resetter"},
        )
    ).json()["data"]
    h = {"Authorization": f"Bearer {reg['accessToken']}"}

    # Anti-enumeration: unknown email still returns 200
    unknown = await client.post("/api/v1/auth/forgot-password", json={"email": "ghost@example.com"})
    assert unknown.status_code == 200

    # Issue real reset token via service (simulating email delivery)
    async with Database.get_sessionmaker()() as db:
        raw_token = await AuthService.request_password_reset(db, email="reset@example.com")
        assert raw_token

    # Reset password -> succeeds and revokes prior sessions
    res = await client.post(
        "/api/v1/auth/reset-password",
        json={"token": raw_token, "new_password": "ResetPassword9"},
    )
    assert res.status_code == 200
    assert (await client.get("/api/v1/auth/me", headers=h)).status_code == 401

    # Reusing the same token must fail with 400
    reuse = await client.post(
        "/api/v1/auth/reset-password",
        json={"token": raw_token, "new_password": "AnotherPass9"},
    )
    assert reuse.status_code == 400

    # Login with new password succeeds
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "reset@example.com", "password": "ResetPassword9"},
    )
    assert login.status_code == 200


async def test_account_lockout_and_login_history(client):
    await client.post(
        "/api/v1/auth/register",
        json={"email": "lock@example.com", "password": "LockPass123", "display_name": "Locker"},
    )

    # 5 consecutive failed logins
    for _ in range(5):
        r = await client.post(
            "/api/v1/auth/login",
            json={"email": "lock@example.com", "password": "WrongPassword1"},
        )
        assert r.status_code == 401

    # 6th attempt even with CORRECT password must be 423 Locked
    locked = await client.post(
        "/api/v1/auth/login",
        json={"email": "lock@example.com", "password": "LockPass123"},
    )
    assert locked.status_code == 423

    # Verify login_history recorded failures + lockout
    async with Database.get_sessionmaker()() as db:
        history = (await db.scalars(select(LoginHistory))).all()
        assert len(history) == 6
        assert history[-1].failure_reason == "account_locked"
        # Simulate lockout expiry -> user can login again
        user = (await db.scalars(select(User))).first()
        user.locked_until = None
        await db.commit()

    ok = await client.post(
        "/api/v1/auth/login",
        json={"email": "lock@example.com", "password": "LockPass123"},
    )
    assert ok.status_code == 200
    h = {"Authorization": f"Bearer {ok.json()['data']['accessToken']}"}
    hist_res = await client.get("/api/v1/auth/login-history", headers=h)
    assert hist_res.status_code == 200
    assert len(hist_res.json()["data"]) >= 7
