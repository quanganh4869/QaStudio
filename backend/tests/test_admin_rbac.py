import pytest

from app.db.db_connection import Database
from app.services.auth_service import AuthService


async def sign_in_admin():
    async with Database.get_sessionmaker()() as db:
        result, _ = await AuthService.login_or_register_google(
            db, email="quaanganhqb04@gmail.com", display_name="QA Admin",
            client_ip="127.0.0.1", user_agent="test",
        )
        return result


@pytest.mark.asyncio
async def test_admin_console_restricted_to_allowlisted_email(client):
    # 1. Unauthenticated -> 401
    unauth = await client.get("/api/v1/admin/overview")
    assert unauth.status_code == 401

    # 2. Normal user -> isAdmin=False and 403 Forbidden on /admin/*
    reg_player = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "normal.player@gmail.com",
            "password": "PlayerPass123",
            "display_name": "NormalPlayer",
        },
    )
    assert reg_player.status_code == 201
    player_data = reg_player.json()["data"]
    assert player_data["user"]["isAdmin"] is False
    player_headers = {"Authorization": f"Bearer {player_data['accessToken']}"}

    forbidden = await client.get("/api/v1/admin/overview", headers=player_headers)
    assert forbidden.status_code == 403

    # 3. Authorized admin email (quaanganhqb04@gmail.com) -> isAdmin=True and 200 OK
    reg_admin = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "quaanganhqb04@gmail.com",
            "password": "AdminStrongPass123",
            "display_name": "QA Owner",
        },
    )
    assert reg_admin.status_code == 403
    admin_data = await sign_in_admin()
    assert admin_data["user"]["isAdmin"] is True
    assert admin_data["user"]["adminRole"] == "admin"
    admin_headers = {"Authorization": f"Bearer {admin_data['accessToken']}"}

    overview = await client.get("/api/v1/admin/overview", headers=admin_headers)
    assert overview.status_code == 200
    assert overview.json()["data"]["metrics"]["totalUsers"] == 2

    # 4. Admin suspends normal player -> revokes player session immediately & writes audit log
    player_id = player_data["user"]["id"]
    suspend = await client.post(
        f"/api/v1/admin/users/{player_id}/suspend",
        headers=admin_headers,
        json={"reason": "Suspicious automated requests"},
    )
    assert suspend.status_code == 200
    assert suspend.json()["data"]["status"] == "suspended"

    # Player's existing JWT is now rejected with 403
    blocked_me = await client.get("/api/v1/auth/me", headers=player_headers)
    assert blocked_me.status_code == 403

    # Audit log recorded the action
    audits = await client.get("/api/v1/admin/audit", headers=admin_headers)
    assert audits.status_code == 200
    items = audits.json()["data"]["items"]
    assert len(items) == 1
    assert items[0]["action"] == "users.suspend"
    assert items[0]["targetId"] == player_id


@pytest.mark.asyncio
async def test_admin_modules_and_player_effects(client):
    player = (await client.post("/api/v1/auth/register", json={
        "email": "play@example.com", "password": "PlayerPass123", "display_name": "Sora",
    })).json()["data"]
    assert player["user"]["role"] == "user"
    uid = player["user"]["id"]
    game = "neo-arcadia"
    admin = await sign_in_admin()
    headers = {"Authorization": f"Bearer {admin['accessToken']}"}
    prefix = "/api/v1/admin/"
    for path in ["dashboard", "traffic", "records/events", "records/users"]:
        assert (await client.get(prefix + path)).status_code == 403
    assert (await client.post("/api/v1/profile/history", json={"gameId": game})).status_code == 200
    data = (await client.get(prefix + "dashboard?days=7", headers=headers)).json()["data"]
    assert len(data["daily"]) == 7 and data["daily"][-1]["plays"] == 1
    for kind in ["users", "events", "characters", "reports", "sessions", "audit",
                 "favorites", "history", "saves", "restrictions"]:
        res = await client.get(prefix + "records/" + kind + "?q=Sora&limit=1", headers=headers)
        assert res.status_code == 200
        assert "password_hash" not in res.text and "refresh_token" not in res.text
        if kind == "characters":
            char = res.json()["data"]["items"][0]["id"]
    async def change(path, **params):
        response = await client.patch(prefix + path, headers=headers, json={"reason": "Review", **params})
        assert response.status_code == 200, response.text

    await change("characters/" + char, name="Renamed")
    assert (await client.get("/api/v1/auth/me")).json()["data"]["character"]["name"] == "Renamed"
    launch = f"/api/v1/profile/games/{game}/access"
    assert (await client.get(launch)).status_code == 200
    await change(f"users/{uid}/games/{game}", enabled=True)
    assert (await client.get(launch)).status_code == 403
    assert (await client.post("/api/v1/profile/history", json={"gameId": game})).status_code == 403
    await change(f"users/{uid}/games/{game}", enabled=False)
    assert (await client.get(launch)).status_code == 200
    await change("flags/enable_cloud_saves", enabled=False)
    assert (await client.put("/api/v1/profile/saves/" + game, json={"payload": {}})).status_code == 503
    await change("games/" + game + "/status", status="Archived")
    assert (await client.get("/api/v1/games/" + game)).status_code == 404
    assert (await client.get(launch)).status_code == 404
    await change("flags/maintenance_mode", enabled=True)
    assert (await client.get("/api/v1/games")).json()["data"]["items"] == []
    logs = (await client.get(prefix + "records/audit", headers=headers)).json()["data"]
    assert logs["total"] == 6
    assert (await client.post(prefix + f"users/{uid}/revoke", headers=headers,
                              json={"reason": "Review"})).status_code == 200
    assert (await client.get("/api/v1/auth/me")).status_code == 401


@pytest.mark.asyncio
async def test_admin_save_lock_reports_and_access(client):
    admin = await sign_in_admin()
    headers = {"Authorization": f"Bearer {admin['accessToken']}"}
    path = "/api/v1/admin/"
    await client.post("/api/v1/auth/register", json={
        "email": "save@example.com", "password": "PlayerPass123", "display_name": "Rin",
    })
    url = "/api/v1/profile/saves/neo-arcadia"
    body = {"payload": {"chapter": 2}}
    save = (await client.put(url, json=body)).json()["data"]
    lock_url = path + "saves/" + save["id"] + "/lock"
    lock = {"reason": "Review", "enabled": True}
    assert (await client.patch(lock_url, json=lock)).status_code == 403
    assert (await client.patch(lock_url, headers=headers, json=lock)).status_code == 200
    assert (await client.put(url, json={"payload": {}})).status_code == 423
    assert (await client.get(url)).json()["data"]["payload"] == body["payload"]
    listing = await client.get(path + "records/saves", headers=headers)
    item = listing.json()["data"]["items"][0]
    assert item["access"] == "locked" and "payload" not in item
    unlock = {"reason": "Review", "enabled": False}
    assert (await client.patch(lock_url, headers=headers, json=unlock)).status_code == 200
    assert (await client.put(url, json=body)).status_code == 200

    feedback = {"topic": "idea", "message": "Add more themes"}
    report = (await client.post("/api/v1/reports", json=feedback)).json()["data"]
    assert (await client.patch(path + "reports/" + report["id"], headers=headers,
                               json={"reason": "Completed", "status": "Resolved"})).status_code == 200
    await client.patch(path + "flags/enable_reports", headers=headers, json=unlock)
    assert (await client.post("/api/v1/reports", json=feedback)).status_code == 503
    dashboard = (await client.get(path + "dashboard", headers=headers)).json()["data"]
    assert dashboard["queue"] == [] and dashboard["metrics"]["openReports"] == 0
    assert (await client.get(path + "users", headers=headers)).status_code == 200
    assert (await client.post(path + "users/" + admin["user"]["id"] + "/suspend",
                              headers=headers, json={"reason": "self"})).status_code == 400
