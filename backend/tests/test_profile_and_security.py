import pytest


@pytest.mark.asyncio
async def test_games_profile_character_saves_and_reports(client):
    # Public games catalog includes seeded real games
    games_res = await client.get("/api/v1/games")
    assert games_res.status_code == 200
    slugs = [g["slug"] for g in games_res.json()["data"]["items"]]
    assert "neo-arcadia" in slugs
    assert "da-nang-3586" in slugs
    assert "chieu-nay-da-bong" in slugs

    # Security headers present on responses
    assert games_res.headers.get("X-Content-Type-Options") == "nosniff"
    assert games_res.headers.get("X-Frame-Options") == "DENY"
    assert games_res.headers.get("X-Request-ID")

    # Register player
    reg = await client.post(
        "/api/v1/auth/register",
        json={"email": "gamer@example.com", "password": "GamerPass123", "display_name": "Kaelen"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['data']['accessToken']}"}

    # Update character
    char_res = await client.put(
        "/api/v1/profile/character",
        headers=headers,
        json={
            "name": "Sora",
            "bodyType": "lean",
            "face": "calm",
            "hairstyle": "bob",
            "hairColor": "#1E1D21",
            "skinTone": "#EAC7B1",
            "eyes": "amber",
            "outfit": "archivist-robe",
            "accessory": "vermilion-scarf",
        },
    )
    assert char_res.status_code == 200
    assert char_res.json()["data"]["name"] == "Sora"

    # Toggle favorite
    fav_res = await client.post("/api/v1/profile/favorites/da-nang-3586", headers=headers)
    assert fav_res.status_code == 200
    assert fav_res.json()["data"]["isFavorite"] is True

    # Record play history
    hist_res = await client.post(
        "/api/v1/profile/history",
        headers=headers,
        json={"gameId": "da-nang-3586", "score": 950},
    )
    assert hist_res.status_code == 200
    assert hist_res.json()["data"]["bestScore"] == 950

    # Cloud save sync
    save_put = await client.put(
        "/api/v1/profile/saves/da-nang-3586",
        headers=headers,
        json={"slot": "primary", "payload": {"chapter": 2, "ammo": 48}},
    )
    assert save_put.status_code == 200
    save_get = await client.get("/api/v1/profile/saves/da-nang-3586", headers=headers)
    assert save_get.status_code == 200
    assert save_get.json()["data"]["payload"]["chapter"] == 2

    # Submit report from FAQ
    rpt = await client.post(
        "/api/v1/reports",
        headers=headers,
        json={"topic": "bug", "gameId": "da-nang-3586", "message": "Minimap flickers on resize"},
    )
    assert rpt.status_code == 201


@pytest.mark.asyncio
async def test_auth_login_rate_limit_triggers_429(client):
    # Default limit is 20/min; 21st request must return 429 Too Many Requests
    status_codes = []
    for _ in range(21):
        r = await client.post(
            "/api/v1/auth/login",
            json={"email": "nobody@example.com", "password": "BadPassword1"},
        )
        status_codes.append(r.status_code)
    assert 429 in status_codes
