import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

CSV = "nom,age,ville\nAli,30,Tunis\nSara,25,Sfax\nAli,30,Tunis\n,41,\n"


def _auth_headers():
    data = {"email": f"{uuid.uuid4().hex[:8]}@test.com",
            "password": "motdepasse123", "full_name": "Test"}
    client.post("/auth/register", json=data)
    r = client.post("/auth/login", json={"email": data["email"], "password": data["password"]})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def _upload(headers, name="t.csv", content=CSV):
    return client.post("/datasets", headers=headers,
                       files={"file": (name, content.encode("utf-8"), "text/csv")})


def test_upload_list_preview_delete():
    h = _auth_headers()
    r = _upload(h)
    assert r.status_code == 201
    body = r.json()
    assert body["n_rows"] == 4 and body["n_cols"] == 3

    assert len(client.get("/datasets", headers=h).json()) == 1
    prev = client.get(f"/datasets/{body['id']}/preview", headers=h).json()
    assert prev["columns"] == ["nom", "age", "ville"]

    assert client.delete(f"/datasets/{body['id']}", headers=h).status_code == 204
    assert client.get("/datasets", headers=h).json() == []


def test_bad_extension():
    r = _upload(_auth_headers(), name="note.txt")
    assert r.status_code == 422


def test_requires_auth():
    assert client.get("/datasets").status_code == 401


def test_isolation_between_users():
    owner, other = _auth_headers(), _auth_headers()
    ds_id = _upload(owner).json()["id"]
    assert client.get(f"/datasets/{ds_id}", headers=other).status_code == 404