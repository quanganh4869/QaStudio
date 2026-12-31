import json
from datetime import timedelta
from io import BytesIO
from zipfile import ZipFile

from sqlalchemy import select

from app.db.db_connection import Database
from app.db.models import PlayerBan
from app.db.models.user import utcnow
from test_admin_rbac import sign_in_admin

ROOT = "/api/v1"
ADMIN = ROOT + "/admin"


async def login(client):
    data = await sign_in_admin()
    headers = {"Authorization": "Bearer " + data["accessToken"]}
    player = (await client.post(ROOT + "/auth/register", json={
        "email": "runner@example.com", "password": "RunnerTest123", "display_name": "Runner",
    })).json()["data"]
    return headers, player["user"]["id"]


async def test_release_workflow(client):
    admin, _ = await login(client)
    meta = dict(title="Runner", slug="runner", studio="Studio", genre="Action", version="v1",
                subtitle="Browser game", reason="First release")

    async def upload(path, headers=admin, existing=False):
        blob = BytesIO()
        with ZipFile(blob, "w") as f:
            f.writestr("game/index.html", "<title>Runner</title>")
            f.writestr(path, "Hello world")
        return await client.post(ADMIN + "/builds", headers={**headers, "X-QA-Upload": "1"},
                                 data={"metadata": json.dumps(meta), "existing": str(existing)},
                                 files={"package": ("bundle.zip", blob.getvalue())})

    assert (await upload("game/main.js", {})).status_code == 403
    assert (await upload("../bad.js")).status_code == 422
    response = await upload("game/main.js")
    assert response.status_code == 200, response.text
    first = response.json()["data"]["buildId"]
    assert (await client.get(ROOT + "/games/runner")).status_code == 404
    preview = (await client.get(ADMIN + f"/builds/{first}/preview", headers=admin)).json()["data"]
    assert (await client.get(ROOT + preview)).status_code == 200

    async def change(path, **kwargs):
        res = await client.patch(ADMIN + path, headers=admin, json=dict(reason="Publish", **kwargs))
        assert res.status_code == 200, res.text

    await change("/games/runner/status", status="Published")
    access = ROOT + "/profile/games/runner/access"
    ticket = (await client.get(access)).json()["data"]["runtime"]
    frame = await client.get(ROOT + ticket)
    assert frame.status_code == 200 and "sandbox" in frame.headers["content-security-policy"]
    assert "x-frame-options" not in frame.headers
    assert (await client.get(ROOT + ticket.replace("index.html", "main.js"))).text == "Hello world"
    meta["version"] = "v2"
    second = (await upload("game/main.js", existing=True)).json()["data"]["buildId"]
    assert (await client.get(ROOT + "/games/runner")).json()["data"]["version"] == "v1"
    await change(f"/builds/{second}/activate")
    assert (await client.get(ROOT + ticket)).status_code == 410
    await change(f"/builds/{first}/activate")
    assert (await client.get(ROOT + ticket)).status_code == 200
    await change("/games/runner/status", status="Withdrawn")
    assert (await client.get(access)).status_code == 404
    assert (await client.get(ROOT + ticket)).status_code == 404


async def test_broadcasts(client):
    admin, _ = await login(client)
    path = ADMIN + "/broadcasts"
    msg = dict(title="Test", message="Maintenance", level="warning", reason="Check")
    assert (await client.post(path, json=msg)).status_code == 403
    async def active():
        return (await client.get(ROOT + "/broadcasts")).json()["data"]
    future = (utcnow() + timedelta(days=1)).isoformat()
    res = await client.post(path, headers=admin, json=dict(msg, starts=future))
    item = path + "/" + res.json()["data"]["id"]
    assert not await active()
    assert (await client.patch(item, headers=admin, json=msg)).status_code == 200
    assert (await active())[0]["message"] == "Maintenance"
    await client.patch(item + "/stop", headers=admin, json={"reason": "Done"})
    assert not await active()


async def test_temporary_ban(client):
    admin, uid = await login(client)
    res = await client.post(ADMIN + f"/users/{uid}/suspend", headers=admin,
                            json={"reason": "Review", "suspended": True, "hours": 24})
    assert res.status_code == 200
    creds = dict(email="runner@example.com", password="RunnerTest123")
    assert (await client.post(ROOT + "/auth/login", json=creds)).status_code == 403
    async with Database.get_sessionmaker()() as db:
        ban = await db.scalar(select(PlayerBan))
        ban.expires = utcnow() - timedelta(minutes=1)
        await db.commit()
    assert (await client.post(ROOT + "/auth/login", json=creds)).status_code == 200
    bans = await client.get(ADMIN + "/records/bans", headers=admin)
    assert bans.json()["data"]["items"][0]["category"] == "expired"
