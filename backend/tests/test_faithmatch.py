"""Faith & Match backend tests"""
import os
import uuid
import json
import asyncio
import pytest
import requests
import websockets

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://faith-connect-290.preview.emergentagent.com").rstrip("/")
WS_BASE = BASE_URL.replace("https://", "wss://").replace("http://", "ws://")

state = {}


@pytest.fixture(scope="module")
def s():
    return requests.Session()


def test_health(s):
    r = s.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    assert "Faith" in r.json().get("message", "")


def test_register(s):
    email = f"test_{uuid.uuid4().hex[:8]}@faithmatch.app"
    r = s.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": "Pass1234", "name": "TEST User"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and "user" in data
    assert data["user"]["email"] == email
    state["new_email"] = email
    state["new_token"] = data["token"]


def test_login_demo1(s):
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": "demo1@faithmatch.app", "password": "Demo@1234"})
    assert r.status_code == 200, r.text
    d = r.json()
    state["d1_token"] = d["token"]
    state["d1_uid"] = d["user"]["user_id"]
    assert d["user"]["gender"] == "feminino"


def test_login_demo6(s):
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": "demo6@faithmatch.app", "password": "Demo@1234"})
    assert r.status_code == 200, r.text
    d = r.json()
    state["d6_token"] = d["token"]
    state["d6_uid"] = d["user"]["user_id"]
    assert d["user"]["gender"] == "masculino"


def test_me(s):
    r = s.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {state['d1_token']}"})
    assert r.status_code == 200
    assert r.json()["email"] == "demo1@faithmatch.app"


def test_verse_daily(s):
    r = s.get(f"{BASE_URL}/api/verse/daily")
    assert r.status_code == 200
    j = r.json()
    assert "ref" in j and "text" in j and "date" in j


def test_denominations(s):
    r = s.get(f"{BASE_URL}/api/denominations")
    assert r.status_code == 200 and isinstance(r.json(), list)
    assert "Católica" in r.json()


def test_profile_update(s):
    r = s.put(f"{BASE_URL}/api/profile",
              headers={"Authorization": f"Bearer {state['new_token']}"},
              json={"age": 28, "gender": "feminino", "looking_for": "masculino",
                    "denomination": "Batista", "faith_level": "Praticante",
                    "bio": "TEST", "city": "SP", "country": "Brasil", "onboarded": True})
    assert r.status_code == 200, r.text
    assert r.json()["onboarded"] is True


def test_discover(s):
    r = s.get(f"{BASE_URL}/api/discover", headers={"Authorization": f"Bearer {state['d1_token']}"})
    assert r.status_code == 200
    users = r.json()
    assert isinstance(users, list) and len(users) > 0
    # demo1 looking_for masculino -> all results male
    for u in users:
        assert u["gender"] == "masculino", f"Unexpected gender: {u}"


def test_swipe_and_match(s):
    # demo1 likes demo6
    r1 = s.post(f"{BASE_URL}/api/swipe",
                headers={"Authorization": f"Bearer {state['d1_token']}"},
                json={"target_user_id": state["d6_uid"], "action": "like"})
    assert r1.status_code == 200, r1.text
    # no match yet (one-sided)
    assert r1.json()["matched"] in (False, True)  # idempotent if previously matched

    # demo6 likes demo1 -> should match
    r2 = s.post(f"{BASE_URL}/api/swipe",
                headers={"Authorization": f"Bearer {state['d6_token']}"},
                json={"target_user_id": state["d1_uid"], "action": "like"})
    assert r2.status_code == 200, r2.text
    j = r2.json()
    assert j["matched"] is True
    assert j["match_id"]
    state["match_id"] = j["match_id"]


def test_matches_list(s):
    r = s.get(f"{BASE_URL}/api/matches", headers={"Authorization": f"Bearer {state['d1_token']}"})
    assert r.status_code == 200
    ids = [m["match_id"] for m in r.json()]
    assert state["match_id"] in ids


def test_post_message(s):
    r = s.post(f"{BASE_URL}/api/messages/{state['match_id']}",
               headers={"Authorization": f"Bearer {state['d1_token']}"},
               json={"text": "Olá TEST!"})
    assert r.status_code == 200, r.text
    assert r.json()["text"] == "Olá TEST!"


def test_get_messages(s):
    r = s.get(f"{BASE_URL}/api/messages/{state['match_id']}",
              headers={"Authorization": f"Bearer {state['d1_token']}"})
    assert r.status_code == 200
    msgs = r.json()
    assert any(m["text"] == "Olá TEST!" for m in msgs)


@pytest.mark.asyncio
async def test_websocket_broadcast():
    """Connect two WS clients, send from one, receive on the other."""
    match_id = state["match_id"]
    url1 = f"{WS_BASE}/api/ws/chat/{match_id}?token={state['d1_token']}"
    url2 = f"{WS_BASE}/api/ws/chat/{match_id}?token={state['d6_token']}"
    async with websockets.connect(url1) as c1, websockets.connect(url2) as c2:
        await asyncio.sleep(0.5)
        await c1.send(json.dumps({"text": "WS TEST msg"}))
        # c2 should receive
        got = await asyncio.wait_for(c2.recv(), timeout=5)
        data = json.loads(got)
        assert data["text"] == "WS TEST msg"
        assert data["sender_id"] == state["d1_uid"]
