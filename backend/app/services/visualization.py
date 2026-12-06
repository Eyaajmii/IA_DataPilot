import math
import re
from collections import Counter

import numpy as np
import pandas as pd
from pandas.api.types import is_bool_dtype, is_datetime64_any_dtype, is_numeric_dtype

TOP_N = 10
MAX_BINS = 20
STOPWORDS = {"le", "la", "les", "de", "des", "du", "un", "une", "et", "en", "à", "au",
             "the", "of", "and", "a", "to", "in", "is", "for", "on", "with"}


def _f(x, nd: int = 3):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(v) or math.isinf(v) else round(v, nd)


def _base(name: str, kind: str, s: pd.Series) -> dict:
    return {
        "column": name,
        "kind": kind,
        "n_valid": int(s.notna().sum()),
        "n_missing": int(s.isna().sum()),
        "n_unique": int(s.nunique(dropna=True)),
    }


def _numeric(name: str, kind: str, s: pd.Series) -> dict:
    out = _base(name, kind, s)
    v = pd.to_numeric(s, errors="coerce").dropna().astype(float)
    if v.empty:
        return {**out, "chart": "none", "data": [], "stats": None}
    bins = int(min(MAX_BINS, max(5, math.ceil(math.log2(len(v)) + 1))))
    if v.nunique() == 1:
        counts, edges = np.array([len(v)]), np.array([v.iloc[0] - 0.5, v.iloc[0] + 0.5])
    else:
        counts, edges = np.histogram(v, bins=bins)
    data = [
        {"label": f"{_f(edges[i], 2)} – {_f(edges[i + 1], 2)}",
         "start": _f(edges[i]), "end": _f(edges[i + 1]), "count": int(counts[i])}
        for i in range(len(counts))
    ]
    stats = {
        "min": _f(v.min()), "q1": _f(v.quantile(0.25)), "median": _f(v.median()),
        "mean": _f(v.mean()), "q3": _f(v.quantile(0.75)), "max": _f(v.max()),
        "std": _f(v.std()) if len(v) > 1 else 0.0,
    }
    return {**out, "chart": "histogram", "data": data, "stats": stats}


def _categorical(name: str, kind: str, s: pd.Series) -> dict:
    out = _base(name, kind, s)
    counts = s.dropna().astype(str).value_counts()
    top = counts.head(TOP_N)
    data = [{"label": str(k), "count": int(c)} for k, c in top.items()]
    other = int(counts.iloc[TOP_N:].sum())
    if other:
        data.append({"label": f"Autres ({len(counts) - TOP_N})", "count": other})
    return {**out, "chart": "bar", "data": data, "stats": None}


def _temporal(name: str, kind: str, s: pd.Series) -> dict:
    out = _base(name, kind, s)
    d = pd.to_datetime(s, errors="coerce").dropna()
    if d.empty:
        return {**out, "chart": "none", "data": [], "stats": None}
    span = (d.max() - d.min()).days
    freq, fmt = ("D", "%Y-%m-%d") if span <= 90 else ("M", "%Y-%m") if span <= 365 * 5 else ("Y", "%Y")
    grouped = d.dt.to_period(freq).value_counts().sort_index()
    data = [{"label": p.strftime(fmt), "count": int(c)} for p, c in grouped.items()]
    stats = {"min": str(d.min().date()), "max": str(d.max().date()), "span_days": int(span)}
    return {**out, "chart": "line", "data": data, "stats": stats}


def _identifier(name: str, kind: str, s: pd.Series) -> dict:
    out = _base(name, kind, s)
    examples = [str(x) for x in s.dropna().head(5)]
    return {**out, "chart": "none", "data": [], "stats": {"examples": examples}}


def _text(name: str, kind: str, s: pd.Series) -> dict:
    out = _base(name, kind, s)
    txt = s.dropna().astype(str)
    words = Counter(
        w for t in txt.head(5000)
        for w in re.findall(r"\w{3,}", t.lower()) if w not in STOPWORDS
    )
    data = [{"label": w, "count": c} for w, c in words.most_common(TOP_N)]
    stats = {"avg_length": _f(txt.str.len().mean(), 1), "max_length": int(txt.str.len().max())}
    return {**out, "chart": "bar", "data": data, "stats": stats}


def build_charts(df: pd.DataFrame, column_types: list[dict]) -> list[dict]:
    kinds = {c["name"]: c.get("kind", "categorical") for c in column_types}
    charts = []
    for col in df.columns:
        name, s = str(col), df[col]
        kind = kinds.get(name)
        if kind is None:  # jeu importé avant l'US 5
            kind = ("temporal" if is_datetime64_any_dtype(s)
                    else "numeric" if is_numeric_dtype(s) and not is_bool_dtype(s)
                    else "categorical")
        handler = {"numeric": _numeric, "categorical": _categorical, "temporal": _temporal,
                   "identifier": _identifier, "text": _text}[kind]
        try:
            charts.append(handler(name, kind, s))
        except Exception:  # une colonne problématique ne doit pas casser toute la page
            charts.append({**_base(name, kind, s), "chart": "none", "data": [], "stats": None})
    return charts