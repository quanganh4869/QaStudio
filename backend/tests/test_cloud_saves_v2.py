from __future__ import annotations

import asyncio

from test_admin_rbac import sign_in_admin


async def _register(client, email: str, name: str):
    res = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "SavePass123", "display_name": name},
    )
    assert res.status_code == 201
    token = res.json()["data"]["accessToken"]
    return {"Authorization": f"Bearer {token}"}


async def test_cloud_save_optimistic_locking_and_multi_device_conflict(client):
    h = await _register(client, "sync@example.com", "Syncer")
    url = "/api/v1/profile/saves/neo-arcadia"

    # Initial save -> revision 1
    r1 = await client.put(url, headers=h, json={"slot": "primary", "expectedRevision": 0, "payload": {"stage": 1}})
    assert r1.status_code == 200
    assert r1.json()["data"]["revision"] == 1

    # Two devices concurrently attempt to update revision 1
    res_a, res_b = await asyncio.gather(
        client.put(url, headers=h, json={"slot": "primary", "expectedRevision": 1, "payload": {"stage": 2, "device": "A"}}),
        client.put(url, headers=h, json={"slot": "primary", "expectedRevision": 1, "payload": {"stage": 3, "device": "B"}}),
    )
    statuses = sorted([res_a.status_code, res_b.status_code])
    assert statuses == [200, 409]

    # Verify latest save is at revision 2 (no silent overwrite)
    current = (await client.get(url, headers=h)).json()["data"]
    assert current["revision"] == 2


async def test_cloud_save_versions_restore_delete_and_size_limit(client):
    h = await _register(client, "ver@example.com", "Versioner")
    url = "/api/v1/profile/saves/da-nang-3586"

    # Oversized payload (>256 KB) -> 413
    huge = await client.put(url, headers=h, json={"slot": "primary", "payload": {"blob": "x" * (260 * 1024)}})
    assert huge.status_code == 413

    # Write revision 1 and revision 2
    s1 = (await client.put(url, headers=h, json={"slot": "primary", "payload": {"hp": 100}})).json()["data"]
    s2 = (await client.put(url, headers=h, json={"slot": "primary", "expectedRevision": 1, "payload": {"hp": 25}})).json()["data"]
    assert s1["revision"] == 1 and s2["revision"] == 2

    # List versions
    vers = (await client.get(url + "/primary/versions", headers=h)).json()["data"]
    assert [v["revision"] for v in vers] == [2, 1]

    # Restore revision 1 -> becomes revision 3 with hp=100
    restored = await client.post(url + "/primary/restore", headers=h, json={"revision": 1})
    assert restored.status_code == 200
    assert restored.json()["data"]["revision"] == 3
    assert restored.json()["data"]["payload"]["hp"] == 100

    # Lock save as admin -> delete must fail with 423
    admin = await sign_in_admin()
    ah = {"Authorization": f"Bearer {admin['accessToken']}"}
    assert (await client.patch(f"/api/v1/admin/saves/{s1['id']}/lock", headers=ah, json={"enabled": True, "reason": "Protect"})).status_code == 200
    assert (await client.delete(url + "/primary", headers=h)).status_code == 423

    # Unlock -> delete succeeds
    assert (await client.patch(f"/api/v1/admin/saves/{s1['id']}/lock", headers=ah, json={"enabled": False, "reason": "Release"})).status_code == 200
    assert (await client.delete(url + "/primary", headers=h)).status_code == 200
    assert (await client.get(url, headers=h)).status_code == 404


async def test_cloud_save_cross_game_and_user_isolation(client):
    h_a = await _register(client, "alice@example.com", "Alice")
    h_b = await _register(client, "bob@example.com", "Bob")

    # Alice saves in 2 different games with the same slot name "primary"
    g1 = (await client.put("/api/v1/profile/saves/neo-arcadia", headers=h_a, json={"slot": "primary", "payload": {"jet": "VX-01"}})).json()["data"]
    g2 = (await client.put("/api/v1/profile/saves/chieu-nay-da-bong", headers=h_a, json={"slot": "primary", "payload": {"team": "Xom Dinh"}})).json()["data"]
    assert g1["profileId"] != g2["profileId"]

    # Both games stay completely independent
    assert (await client.get("/api/v1/profile/saves/neo-arcadia", headers=h_a)).json()["data"]["payload"] == {"jet": "VX-01"}
    assert (await client.get("/api/v1/profile/saves/chieu-nay-da-bong", headers=h_a)).json()["data"]["payload"] == {"team": "Xom Dinh"}

    # Bob cannot read Alice's save (IDOR check)
    assert (await client.get("/api/v1/profile/saves/neo-arcadia", headers=h_b)).status_code == 404
