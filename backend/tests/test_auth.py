import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _new_user():
    return {
        "email": f"{uuid.uuid4().hex[:8]}@test.com",
        "password": "motdepasse123",
        "full_name": "Test User",
    }


def test_register_and_login():
    data = _new_user()
    r = client.post("/auth/register", json=data)
    assert r.status_code == 201
    assert "hashed_password" not in r.json()

    r = client.post("/auth/login", json={"email": data["email"], "password": data["password"]})
    assert r.status_code == 200
    token = r.json()["access_token"]

    r = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["email"] == data["email"]


def test_duplicate_email():
    data = _new_user()
    client.post("/auth/register", json=data)
    assert client.post("/auth/register", json=data).status_code == 409


def test_wrong_password():
    data = _new_user()
    client.post("/auth/register", json=data)
    r = client.post("/auth/login", json={"email": data["email"], "password": "faux_mdp_123"})
    assert r.status_code == 401