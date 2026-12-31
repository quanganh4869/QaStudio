from __future__ import annotations

from sqlalchemy import select

from app.db.db_connection import Database
from app.db.models import GameProfile, PlaySession
from test_admin_rbac import sign_in_admin


async def test_runtime_session_lifecycle_persists_play_time_and_score(client):
    reg = (
        await client.post(
            "/api/v1/auth/register",
            json={"email": "pilot@example.com", "password": "PilotPass123", "display_name": "Pilot"},
        )
    ).json()["data"]
    h = {"Authorization": f"Bearer {reg['accessToken']}"}

    # Start session
    start = await client.post("/api/v1/profile/runtime/neo-arcadia/sessions", headers=h)
    assert start.status_code == 201
    sid = start.json()["data"]["sessionId"]

    # Heartbeat
    hb = await client.post(
        f"/api/v1/profile/runtime/sessions/{sid}/heartbeat",
        headers=h,
        json={"score": 420, "deltaSeconds": 30},
    )
    assert hb.status_code == 200
    assert hb.json()["data"]["durationSeconds"] == 30

    # End session
    end = await client.post(
        f"/api/v1/profile/runtime/sessions/{sid}/end",
        headers=h,
        json={"score": 1250, "durationSeconds": 95},
    )
    assert end.status_code == 200
    body = end.json()["data"]
    assert body["status"] == "ended"
    assert body["totalPlaySeconds"] == 95
    assert body["bestScore"] == 1250

    # Ending again -> 409
    assert (
        await client.post(f"/api/v1/profile/runtime/sessions/{sid}/end", headers=h, json={"score": 0})
    ).status_code == 409

    # Verify GameProfile persisted in DB
    async with Database.get_sessionmaker()() as db:
        profile = (await db.scalars(select(GameProfile))).first()
        assert profile is not None
        assert profile.total_play_seconds == 95
        assert profile.best_score == 1250


async def test_runtime_heartbeat_terminates_on_game_withdrawal_and_blocks_idor(client):
    p1 = (
        await client.post(
            "/api/v1/auth/register",
            json={"email": "p1@example.com", "password": "PlayerPass123", "display_name": "P1"},
        )
    ).json()["data"]
    p2 = (
        await client.post(
            "/api/v1/auth/register",
            json={"email": "p2@example.com", "password": "PlayerPass123", "display_name": "P2"},
        )
    ).json()["data"]
    h1 = {"Authorization": f"Bearer {p1['accessToken']}"}
    h2 = {"Authorization": f"Bearer {p2['accessToken']}"}

    sid = (await client.post("/api/v1/profile/runtime/chieu-nay-da-bong/sessions", headers=h1)).json()["data"]["sessionId"]

    # P2 cannot heartbeat or end P1's session (IDOR)
    assert (
        await client.post(f"/api/v1/profile/runtime/sessions/{sid}/heartbeat", headers=h2, json={"score": 999, "deltaSeconds": 10})
    ).status_code == 404

    # Admin withdraws the game mid-session -> P1 heartbeat returns 404 and terminates session
    admin = await sign_in_admin()
    ah = {"Authorization": f"Bearer {admin['accessToken']}"}
    assert (
        await client.patch(
            "/api/v1/admin/games/chieu-nay-da-bong/status",
            headers=ah,
            json={"status": "Withdrawn", "reason": "Emergency hotfix"},
        )
    ).status_code == 200

    hb = await client.post(
        f"/api/v1/profile/runtime/sessions/{sid}/heartbeat",
        headers=h1,
        json={"score": 10, "deltaSeconds": 15},
    )
    assert hb.status_code == 404

    async with Database.get_sessionmaker()() as db:
        ps = await db.get(PlaySession, sid)
        assert ps is not None and ps.status == "terminated"
