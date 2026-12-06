import uuid

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.clustering import ClusteringError, run_clustering

client = TestClient(app)


def _blobs(per=60):
    rng = np.random.default_rng(0)
    centers = [(0, 0), (10, 10), (0, 10)]
    rows = np.vstack([rng.normal(c, 0.6, (per, 2)) for c in centers])
    return pd.DataFrame(rows, columns=["a", "b"])


def test_auto_k_finds_three_clusters():
    result, labels = run_clustering(_blobs(), [], [], None, 8)
    assert result["k"] == 3 and result["auto_k"] is True
    assert result["silhouette"] > 0.7
    assert sum(c["size"] for c in result["clusters"]) == 180
    assert len(labels) == 180


def test_fixed_k():
    result, _ = run_clustering(_blobs(), [], [], 2, 8)
    assert result["k"] == 2 and result["auto_k"] is False


def test_errors():
    with pytest.raises(ClusteringError):
        run_clustering(pd.DataFrame({"a": range(50)}), [], [], None, 8)          # 1 colonne
    with pytest.raises(ClusteringError):
        run_clustering(_blobs(2), [], [], None, 8)                                # trop peu de lignes
    with pytest.raises(ClusteringError):
        run_clustering(_blobs(), [], ["inconnue"], None, 8)


def _headers():
    d = {"email": f"{uuid.uuid4().hex[:8]}@test.com", "password": "motdepasse123", "full_name": "T"}
    client.post("/auth/register", json=d)
    tok = client.post("/auth/login", json={"email": d["email"], "password": d["password"]}).json()
    return {"Authorization": f"Bearer {tok['access_token']}"}


def test_api_clustering_flow():
    h = _headers()
    csv = _blobs().round(3).to_csv(index=False).encode()
    ds = client.post("/datasets", headers=h, files={"file": ("b.csv", csv, "text/csv")}).json()

    r = client.post(f"/datasets/{ds['id']}/clustering", headers=h, json={})
    assert r.status_code == 202
    # TestClient exécute la tâche de fond avant de rendre la main
    done = client.get(f"/datasets/{ds['id']}/analyses/{r.json()['id']}", headers=h).json()
    assert done["status"] == "done" and done["result"]["k"] == 3

    other = _headers()
    assert client.get(f"/datasets/{ds['id']}/analyses", headers=other).status_code == 404