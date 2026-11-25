import numpy as np
import pandas as pd

from app.services.quality_report import build_quality_report


def _df():
    rng = np.random.default_rng(0)
    x = rng.normal(50, 5, 40)
    df = pd.DataFrame({"x": x, "y": x * 2 + rng.normal(0, 1, 40), "ville": ["Tunis", "Sfax"] * 20})
    df.loc[0, "x"] = 500            # valeur atypique
    df.loc[1, "ville"] = None       # manquante
    return pd.concat([df, df.iloc[[2]]], ignore_index=True)  # 1 doublon


def test_quality_report():
    r = build_quality_report(_df(), [])
    assert r["overview"]["missing_cells"] == 1
    assert r["duplicates"]["count"] == 1
    assert any(o["column"] == "x" and o["count"] >= 1 for o in r["outliers"])
    assert r["correlations"]["columns"] == ["x", "y"]
    assert 0 <= r["overview"]["score"] <= 100


def test_constant_and_empty_columns_do_not_crash():
    df = pd.DataFrame({"a": [1] * 10, "b": [None] * 10})
    r = build_quality_report(df, [])
    assert r["overview"]["missing_cells"] == 10