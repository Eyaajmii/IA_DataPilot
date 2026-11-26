import math

import pandas as pd
from pandas.api.types import is_bool_dtype, is_numeric_dtype

MAX_CORR_COLS = 20
CORR_THRESHOLD = 0.7


def _f(x, nd: int = 3) -> float | None:
    """Convertit en float JSON-compatible (NaN et inf deviennent None)."""
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(v) or math.isinf(v) else round(v, nd)


def numeric_columns(df: pd.DataFrame, kinds: dict[str, str]) -> list[str]:
    return [
        str(c)
        for c in df.columns
        if is_numeric_dtype(df[c])
        and not is_bool_dtype(df[c])
        and kinds.get(str(c)) != "identifier"
    ]


def _missing(df: pd.DataFrame, kinds: dict[str, str]) -> list[dict]:
    n = len(df)
    rows = []
    for c in df.columns:
        count = int(df[c].isna().sum())
        rows.append(
            {
                "column": str(c),
                "kind": kinds.get(str(c), "categorical"),
                "count": count,
                "pct": _f(count / n * 100, 2) if n else 0.0,
            }
        )
    return sorted(rows, key=lambda r: r["count"], reverse=True)


def _duplicates(df: pd.DataFrame) -> dict:
    # Réinitialiser l'index pour obtenir les vrais numéros
    # de lignes du fichier (la première ligne de données = 1).
    data = df.reset_index(drop=True)

    # Lignes répétées, première occurrence comprise.
    all_duplicate_mask = data.duplicated(keep=False)

    # Lignes supplémentaires considérées comme doublons.
    duplicate_mask = data.duplicated(keep="first")

    count = int(duplicate_mask.sum())

    # Numéros des lignes supplémentaires uniquement,
    # pour conserver le comportement actuel.
    examples = [
        int(i) + 1
        for i in data.index[duplicate_mask][:10]
    ]

    groups = []

    duplicate_data = data[all_duplicate_mask]

    if not duplicate_data.empty:
        for _, group in duplicate_data.groupby(
            list(data.columns),
            dropna=False,
            sort=False
        ):
            # Numéros de toutes les lignes du groupe,
            # y compris la première occurrence.
            row_numbers = [
                int(i) + 1
                for i in group.index
            ]

            # Valeurs communes aux lignes du groupe.
            first_row = group.iloc[0]

            values = {}
            for column, value in first_row.items():
                if pd.isna(value):
                    values[str(column)] = None
                elif hasattr(value, "isoformat"):
                    values[str(column)] = value.isoformat()
                elif hasattr(value, "item"):
                    values[str(column)] = value.item()
                else:
                    values[str(column)] = value

            groups.append({
                "rows": row_numbers,
                "values": values,
            })

    return {
        "count": count,
        "pct": _f(count / len(data) * 100, 2) if len(data) else 0.0,
        "example_rows": examples,
        "groups": groups,
    }


def _outliers(df: pd.DataFrame, cols: list[str]) -> list[dict]:
    result = []
    for c in cols:
        s = df[c].dropna()
        if len(s) < 4:
            continue
        q1, q3 = s.quantile(0.25), s.quantile(0.75)
        iqr = q3 - q1
        if iqr == 0:
            low = high = None
            count = 0
            examples: list[float | None] = []
        else:
            low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
            out = s[(s < low) | (s > high)]
            count = int(len(out))
            examples = [_f(v) for v in out.head(5)]
        result.append(
            {
                "column": c,
                "count": count,
                "pct": _f(count / len(s) * 100, 2),
                "lower_bound": _f(low),
                "upper_bound": _f(high),
                "min": _f(s.min()),
                "max": _f(s.max()),
                "examples": examples,
            }
        )
    return sorted(result, key=lambda r: r["count"], reverse=True)


def _correlations(df: pd.DataFrame, cols: list[str]) -> dict:
    usable = [c for c in cols if df[c].nunique(dropna=True) > 1][:MAX_CORR_COLS]
    if len(usable) < 2:
        return {"columns": usable, "matrix": [], "strong_pairs": []}

    corr = df[usable].corr(method="pearson")
    matrix = [[_f(corr.iloc[i, j], 2) for j in range(len(usable))] for i in range(len(usable))]

    pairs = []
    for i in range(len(usable)):
        for j in range(i + 1, len(usable)):
            r = _f(corr.iloc[i, j], 2)
            if r is not None and abs(r) >= CORR_THRESHOLD:
                pairs.append({"a": usable[i], "b": usable[j], "r": r})
    pairs.sort(key=lambda p: abs(p["r"]), reverse=True)
    return {"columns": usable, "matrix": matrix, "strong_pairs": pairs}


def _score(missing_pct: float, dup_pct: float, outlier_pct: float) -> int:
    penalty = min(40, missing_pct * 2) + min(30, dup_pct * 2) + min(30, outlier_pct * 2)
    return max(0, round(100 - penalty))


def build_quality_report(df: pd.DataFrame, column_types: list[dict]) -> dict:
    kinds = {c["name"]: c.get("kind", "categorical") for c in column_types}
    n_rows, n_cols = df.shape
    n_cells = n_rows * n_cols

    missing = _missing(df, kinds)
    missing_cells = sum(m["count"] for m in missing)
    missing_pct = missing_cells / n_cells * 100 if n_cells else 0.0

    duplicates = _duplicates(df)

    num_cols = numeric_columns(df, kinds)
    outliers = _outliers(df, num_cols)
    outlier_cells = sum(o["count"] for o in outliers)
    numeric_cells = sum(int(df[c].notna().sum()) for c in num_cols)
    outlier_pct = outlier_cells / numeric_cells * 100 if numeric_cells else 0.0

    correlations = _correlations(df, num_cols)

    score = _score(missing_pct, duplicates["pct"] or 0.0, outlier_pct)
    label = "Bonne" if score >= 80 else "Moyenne" if score >= 60 else "Faible"

    issues: list[dict] = []
    for m in missing:
        if m["pct"] and m["pct"] >= 30:
            issues.append({"severity": "high", "message": f"« {m['column']} » a {m['pct']} % de valeurs manquantes : envisagez de la supprimer."})
        elif m["count"] > 0:
            issues.append({"severity": "medium", "message": f"« {m['column']} » : {m['count']} valeur(s) manquante(s) à imputer."})
    if duplicates["count"]:
        issues.append({"severity": "medium", "message": f"{duplicates['count']} ligne(s) en double à supprimer."})
    for o in outliers:
        if o["count"]:
            issues.append({"severity": "low", "message": f"« {o['column']} » : {o['count']} valeur(s) atypique(s) à vérifier."})
    for p in correlations["strong_pairs"][:3]:
        issues.append({"severity": "info", "message": f"« {p['a']} » et « {p['b']} » sont fortement corrélées (r = {p['r']})."})

    return {
        "overview": {
            "n_rows": int(n_rows),
            "n_cols": int(n_cols),
            "missing_cells": int(missing_cells),
            "missing_pct": _f(missing_pct, 2),
            "duplicate_rows": duplicates["count"],
            "duplicate_pct": duplicates["pct"],
            "outlier_cells": int(outlier_cells),
            "score": score,
            "score_label": label,
        },
        "missing": missing,
        "duplicates": duplicates,
        "outliers": outliers,
        "correlations": correlations,
        "issues": issues,
    }