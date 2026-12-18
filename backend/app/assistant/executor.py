"""Exécuteur déterministe : des fonctions pandas fixes, aucun eval/exec/query."""
import math

import pandas as pd
from pandas.api.types import is_bool_dtype, is_numeric_dtype

from app.schemas.assistant import (
    Aggregate, Compare, Correlation, Count, Distinct, Filter, Missing, OperationResult, TopN, Trend,
)

MAX_ROWS = 50
FREQ = {"day": "D", "week": "W", "month": "MS", "year": "YS"}


class ExecutionError(ValueError):
    """Opération valide mais impossible sur ce jeu (colonne absente, mauvais type...)."""


def _clean(v):
    if v is None:
        return None
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return None
    if hasattr(v, "item"):
        v = v.item()
    if isinstance(v, pd.Timestamp):
        return v.strftime("%Y-%m-%d")
    return round(v, 4) if isinstance(v, float) else v


def _col(df: pd.DataFrame, name: str) -> str:
    if name not in df.columns:
        raise ExecutionError(f"Colonne introuvable : « {name} ».")
    return name


def _numeric(df: pd.DataFrame, name: str) -> pd.Series:
    s = df[_col(df, name)]
    if not is_numeric_dtype(s) or is_bool_dtype(s):
        raise ExecutionError(f"« {name} » n'est pas une colonne numérique.")
    return s


def _apply_filters(df: pd.DataFrame, filters: list[Filter]) -> pd.DataFrame:
    for f in filters:
        s = df[_col(df, f.column)]
        v = f.value
        if f.op == "in":
            if not isinstance(v, list):
                raise ExecutionError("Le filtre « in » attend une liste.")
            mask = s.astype(str).isin([str(x) for x in v])
        elif f.op == "contains":
            mask = s.astype(str).str.contains(str(v), case=False, regex=False, na=False)
        else:
            if isinstance(v, list):
                raise ExecutionError("Valeur de filtre invalide.")
            if is_numeric_dtype(s) and not is_bool_dtype(s):
                try:
                    v = float(v)
                except (TypeError, ValueError):
                    raise ExecutionError(f"« {f.column} » attend un nombre.") from None
            else:
                s, v = s.astype(str), str(v)
            mask = {
                "==": s == v, "!=": s != v, ">": s > v, ">=": s >= v, "<": s < v, "<=": s <= v,
            }[f.op]
        df = df[mask]
    return df


def _finish(op: str, frame: pd.DataFrame) -> OperationResult:
    truncated = len(frame) > MAX_ROWS
    frame = frame.head(MAX_ROWS)
    return OperationResult(
        operation=op,
        columns=[str(c) for c in frame.columns],
        rows=[[_clean(v) for v in row] for row in frame.itertuples(index=False, name=None)],
        truncated=truncated,
    )


def _agg(op: str, s: pd.Series, group: pd.Series | None):
    if group is None:
        return s.agg(op)
    return s.groupby(group).agg(op)


def _aggregate(df, spec: Aggregate):
    df = _apply_filters(df, spec.filters)
    s = _numeric(df, spec.column)
    if spec.group_by:
        g = df[_col(df, spec.group_by)].astype(str)
        res = s.groupby(g).agg(spec.operation).sort_values(ascending=False).reset_index()
        res.columns = [spec.group_by, f"{spec.operation}({spec.column})"]
        return _finish(spec.operation, res)
    return _finish(spec.operation, pd.DataFrame({f"{spec.operation}({spec.column})": [s.agg(spec.operation)]}))


def _count(df, spec: Count):
    df = _apply_filters(df, spec.filters)
    if spec.group_by:
        res = df[_col(df, spec.group_by)].astype(str).value_counts().reset_index()
        res.columns = [spec.group_by, "count"]
        return _finish("count", res)
    return _finish("count", pd.DataFrame({"count": [len(df)]}))


def _top_n(df, spec: TopN):
    df = _apply_filters(df, spec.filters)
    s = _numeric(df, spec.column)
    asc = spec.order == "asc"
    if spec.group_by:
        g = df[_col(df, spec.group_by)].astype(str)
        res = s.groupby(g).sum().sort_values(ascending=asc).head(spec.n).reset_index()
        res.columns = [spec.group_by, f"sum({spec.column})"]
        return _finish("top_n", res)
    res = df.assign(_v=s).sort_values("_v", ascending=asc).head(spec.n).drop(columns="_v")
    return _finish("top_n", res)


def _trend(df, spec: Trend):
    df = _apply_filters(df, spec.filters)
    d = pd.to_datetime(df[_col(df, spec.date_column)], errors="coerce")
    frame = pd.DataFrame({"d": d}).dropna()
    if frame.empty:
        raise ExecutionError(f"« {spec.date_column} » ne contient aucune date exploitable.")
    grouper = frame.groupby(pd.Grouper(key="d", freq=FREQ[spec.frequency]))
    if spec.aggregation == "count" or not spec.column:
        res = grouper.size().rename("count")
    else:
        frame["v"] = _numeric(df, spec.column).reindex(frame.index)
        res = grouper["v"].agg(spec.aggregation).rename(f"{spec.aggregation}({spec.column})")
    res = res.dropna().reset_index().rename(columns={"d": spec.date_column})
    if len(res) > 500:
        raise ExecutionError("Trop de périodes : choisissez une fréquence plus large.")
    return _finish("trend", res)


def _compare(df, spec: Compare):
    df = _apply_filters(df, spec.filters)
    g = df[_col(df, spec.group_by)].astype(str)
    if spec.aggregation == "count":
        res = g.value_counts().reset_index()
        res.columns = [spec.group_by, "count"]
    else:
        s = _numeric(df, spec.column)
        res = s.groupby(g).agg(spec.aggregation).sort_values(ascending=False).reset_index()
        res.columns = [spec.group_by, f"{spec.aggregation}({spec.column})"]
    return _finish("compare", res)


def _distinct(df, spec: Distinct):
    s = df[_col(df, spec.column)].dropna().drop_duplicates()
    return _finish("distinct", pd.DataFrame({spec.column: s.astype(str).sort_values()}))

def _correlation(df, spec: Correlation):
    r = _numeric(df, spec.column).corr(_numeric(df, spec.column_b))
    if pd.isna(r):
        raise ExecutionError("Corrélation non calculable (données insuffisantes).")
    label = f"corrélation ({spec.column} / {spec.column_b})"
    return _finish("correlation", pd.DataFrame({label: [round(float(r), 4)]}))


def _missing(df, spec: Missing):
    if spec.column:
        n = int(df[_col(df, spec.column)].isna().sum())
        return _finish("missing", pd.DataFrame({f"missing({spec.column})": [n]}))
    counts = df.isna().sum().sort_values(ascending=False)
    return _finish("missing", pd.DataFrame(
        {"column": counts.index.astype(str), "missing": counts.values}))

# Dispatch fixe : type de l'opération -> fonction. Rien n'est construit dynamiquement.
_DISPATCH = {
    Aggregate: _aggregate, Count: _count, TopN: _top_n,
    Trend: _trend, Compare: _compare, Distinct: _distinct,Correlation:_correlation,Missing:_missing,
}


def execute(df: pd.DataFrame, spec) -> OperationResult:
    handler = _DISPATCH.get(type(spec))
    if handler is None:  # ne peut pas arriver : défense en profondeur
        raise ExecutionError("Opération non prise en charge.")
    try:
        return handler(df, spec)
    except ExecutionError:
        raise
    except Exception:
        raise ExecutionError("Impossible d'exécuter cette opération sur ce jeu de données.") from None