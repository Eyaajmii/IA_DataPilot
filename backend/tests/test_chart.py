import pandas as pd
import pytest

from app.schemas.chart_builder import ChartRequest
from app.services.chart_builder import ChartError, build_chart

DF = pd.DataFrame({
    "age": list(range(20, 50)),
    "salaire": [1000 + i * 10 for i in range(30)],
    "ville": ["Tunis", "Sfax", "Sousse"] * 10,
    "date": pd.date_range("2024-01-01", periods=30),
})
KINDS = [{"name": "age", "kind": "numeric"}, {"name": "salaire", "kind": "numeric"}]


def _b(**kw):
    return build_chart(DF, ChartRequest(**kw), KINDS)


def test_all_types():
    assert _b(type="histogram", x="age")["data"]
    assert len(_b(type="bar", x="ville")["data"]) == 3
    assert _b(type="bar", x="ville", y="salaire", aggregation="mean")["data"]
    assert _b(type="line", x="date", y="salaire", aggregation="sum", frequency="week")["data"]
    assert _b(type="scatter", x="age", y="salaire")["points"]
    assert _b(type="box", x="age")["box"]["median"] == 34.5
    assert _b(type="correlation")["correlation"]["columns"] == ["age", "salaire"]
    assert _b(type="missing")["data"]


def test_errors():
    with pytest.raises(ChartError):
        _b(type="histogram", x="inconnue")
    with pytest.raises(ChartError):
        _b(type="histogram", x="ville")