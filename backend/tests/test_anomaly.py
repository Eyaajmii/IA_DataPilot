import numpy as np
import pandas as pd

from app.services.anomaly import run_anomaly
from app.services.clustering import run_clustering


def _df():
    rng = np.random.default_rng(0)
    df = pd.DataFrame(rng.normal(0, 1, (200, 2)), columns=["a", "b"])
    df.loc[0] = [15, 15]
    df.loc[1] = [-14, 16]
    return df


def test_anomalies_detected():
    result, score, flags = run_anomaly(_df(), [], [], 0.02, 100)
    assert flags[0] and flags[1]
    assert result["n_anomalies"] == 4 and result["top"][0]["score"] == 1.0
    assert len(result["histogram"]) == 20


def test_clustering_has_pca_and_z():
    result, _ = run_clustering(_df(), [], [], 2, 8)
    assert len(result["pca"]["points"]) == 200
    assert "a" in result["clusters"][0]["z"]