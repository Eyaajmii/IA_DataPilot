import pandas as pd

from app.services.visualization import build_charts


def test_charts_by_kind():
    n = 30
    df = pd.DataFrame({
        "age": list(range(20, 20 + n)),
        "ville": ["Tunis", "Sfax", "Sousse"] * 10,
        "date": pd.date_range("2024-01-01", periods=n),
        "uid": [f"U{i}" for i in range(n)],
    })
    kinds = [{"name": "age", "kind": "numeric"}, {"name": "ville", "kind": "categorical"},
             {"name": "date", "kind": "temporal"}, {"name": "uid", "kind": "identifier"}]
    by = {c["column"]: c for c in build_charts(df, kinds)}
    assert by["age"]["chart"] == "histogram" and by["age"]["stats"]["min"] == 20
    assert by["ville"]["chart"] == "bar" and len(by["ville"]["data"]) == 3
    assert by["date"]["chart"] == "line"
    assert by["uid"]["chart"] == "none"


def test_constant_and_empty_columns():
    df = pd.DataFrame({"a": [5] * 10, "b": [None] * 10})
    build_charts(df, [{"name": "a", "kind": "numeric"}, {"name": "b", "kind": "categorical"}])