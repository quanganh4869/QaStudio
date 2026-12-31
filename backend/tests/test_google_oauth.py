import pytest
from sqlalchemy import select

from app.api import auth as auth_api
from app.db.db_connection import Database
from app.db.models import User


@pytest.mark.asyncio
async def test_google_callback_rejects_missing_or_invalid_csrf_state(client):
    res = await client.get("/api/v1/auth/google/callback?code=fake&state=wrong")
    assert res.status_code == 400


@pytest.mark.asyncio
async def test_google_callback_encrypts_email_and_grants_admin_for_allowlisted_gmail(
    client, monkeypatch
):
    async def mock_fetch_userinfo(code: str) -> dict:
        assert code == "valid-google-code"
        return {
            "email": "quaanganhqb04@gmail.com",
            "email_verified": True,
            "name": "Quang Anh",
        }

    monkeypatch.setattr(auth_api, "_fetch_google_userinfo", mock_fetch_userinfo)

    # Simulate CSRF state cookie set by /google/login
    client.cookies.set(auth_api.OAUTH_STATE_COOKIE, "csrf-state-123")
    res = await client.get(
        "/api/v1/auth/google/callback?code=valid-google-code&state=csrf-state-123",
        follow_redirects=False,
    )
    assert res.status_code == 302
    assert "/character-creator" in res.headers["location"]

    # Cookies should now authenticate /me and grant admin console access
    me = await client.get("/api/v1/auth/me")
    assert me.status_code == 200
    me_data = me.json()["data"]
    assert me_data["email"] == "quaanganhqb04@gmail.com"
    assert me_data["isAdmin"] is True

    overview = await client.get("/api/v1/admin/overview")
    assert overview.status_code == 200

    # Verify DB does not store plaintext email
    async with Database.get_sessionmaker()() as db:
        user = (await db.execute(select(User))).scalar_one()
        assert user.provider == "google"
        assert "quaanganhqb04@gmail.com" not in user.email_encrypted
