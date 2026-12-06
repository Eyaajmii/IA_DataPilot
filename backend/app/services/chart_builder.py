import math

import numpy as np
import pandas as pd

from app.services.quality_report import numeric_columns

MAX_POINTS = 1000
FREQ = {"day": "D", "week": "W", "month": "MS"}


class ChartError(ValueError):
    pass


def _f(x, nd: int = 3):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(v) or math.isinf(v) else round(v, nd)


def _col(df: pd.DataFrame, name: str | None) -> str:
    if not name or name not in df.columns:
        raise ChartError("Colonne introuvable.")
    return name


def _num(df: pd.DataFrame, name: str | None) -> pd.Series:
    s = pd.to_numeric(df[_col(df, name)], errors="coerce").dropna().astype(float)
    if s.empty:
        raise ChartError("Colonne non numérique ou vide.")
    return s


def _histogram(df, req):
    v = _num(df, req.x)
    if v.nunique() == 1:
        counts, edges = np.array([len(v)]), np.array([v.iloc[0] - 0.5, v.iloc[0] + 0.5])
    else:
        counts, edges = np.histogram(v, bins=req.bins)
    return {"data": [
        {"label": f"{_f(edges[i], 2)} – {_f(edges[i + 1], 2)}", "value": int(counts[i])}
        for i in range(len(counts))
    ]}


def _grouped(df, req, key: pd.Series) -> pd.Series:
    if req.y and req.aggregation != "count":
        y = pd.to_numeric(df[_col(df, req.y)], errors="coerce")
        frame = pd.DataFrame({"k": key, "v": y}).dropna()
        return frame.groupby("k")["v"].agg(req.aggregation)
    return key.value_counts()


def _bar(df, req):
    key = df[_col(df, req.x)].dropna().astype(str)
    s = _grouped(df.loc[key.index], req, key).sort_values(ascending=False).head(req.top_n)
    return {"data": [{"label": str(k), "value": _f(v)} for k, v in s.items()]}


def _line(df, req):
    d = pd.to_datetime(df[_col(df, req.x)], errors="coerce")
    frame = pd.DataFrame({"d": d})
    use_y = bool(req.y) and req.aggregation != "count"
    if use_y:
        frame["v"] = pd.to_numeric(df[_col(df, req.y)], errors="coerce")
    frame = frame.dropna(subset=["d"])
    if frame.empty:
        raise ChartError("Aucune date exploitable.")
    grouper = frame.groupby(pd.Grouper(key="d", freq=FREQ[req.frequency]))
    s = grouper["v"].agg(req.aggregation) if use_y else grouper.size()
    s = s.dropna()
    if len(s) > 500:
        raise ChartError("Trop de périodes : choisissez une fréquence plus large.")
    return {"data": [{"label": p.strftime("%Y-%m-%d"), "value": _f(v)} for p, v in s.items()]}


def _scatter(df, req):
    x, y = _col(df, req.x), _col(df, req.y)
    frame = pd.DataFrame({
        "x": pd.to_numeric(df[x], errors="coerce"),
        "y": pd.to_numeric(df[y], errors="coerce"),
    }).dropna()
    if frame.empty:
        raise ChartError("Pas de points numériques communs.")
    if len(frame) > MAX_POINTS:
        frame = frame.sample(MAX_POINTS, random_state=0)
    return {"points": [{"x": _f(a), "y": _f(b)} for a, b in zip(frame["x"], frame["y"])]}


def _box(df, req):
    v = _num(df, req.x)
    q1, q3 = v.quantile(0.25), v.quantile(0.75)
    iqr = q3 - q1
    low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    inside = v[(v >= low) & (v <= high)]
    outliers = v[(v < low) | (v > high)]
    return {"box": {
        "min": _f(inside.min()), "q1": _f(q1), "median": _f(v.median()),
        "mean": _f(v.mean()), "q3": _f(q3), "max": _f(inside.max()),
        "outliers": [_f(o) for o in outliers.head(20)],
    }}


def _correlation(df, kinds):
    cols = [c for c in numeric_columns(df, kinds) if df[c].nunique(dropna=True) > 1][:20]
    if len(cols) < 2:
        raise ChartError("Au moins deux colonnes numériques sont nécessaires.")
    corr = df[cols].corr()
    return {"correlation": {
        "columns": cols,
        "matrix": [[_f(corr.iloc[i, j], 2) for j in range(len(cols))] for i in range(len(cols))],
        "strong_pairs": [],
    }}


def _missing(df):
    s = df.isna().sum().sort_values(ascending=False)
    return {"data": [{"label": str(k), "value": int(v)} for k, v in s.items()]}


def build_chart(df: pd.DataFrame, req, column_types: list[dict]) -> dict:
    kinds = {c["name"]: c.get("kind", "categorical") for c in column_types}
    handlers = {
        "histogram": lambda: _histogram(df, req),
        "bar": lambda: _bar(df, req),
        "pie": lambda: _bar(df, req),
        "line": lambda: _line(df, req),
        "scatter": lambda: _scatter(df, req),
        "box": lambda: _box(df, req),
        "correlation": lambda: _correlation(df, kinds),
        "missing": lambda: _missing(df),
    }
    return {"type": req.type, **handlers[req.type]()}