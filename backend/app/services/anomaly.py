import math

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

from app.services.clustering import ClusteringError, prepare_matrix

TOP_N = 20
BINS = 20


class AnomalyError(ClusteringError):
    """Erreur lisible par l'utilisateur."""


def _f(x, nd: int = 3):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(v) or math.isinf(v) else round(v, nd)


def run_anomaly(df: pd.DataFrame, column_types: list[dict], columns: list[str],
                contamination: float, n_estimators: int):
    raw, filled, X = prepare_matrix(df, column_types, columns)
    n = len(X)

    model = IsolationForest(n_estimators=n_estimators, contamination=contamination,
                            random_state=42)
    pred = model.fit_predict(X)
    raw_score = -model.score_samples(X)  # plus grand = plus atypique
    lo, hi = float(raw_score.min()), float(raw_score.max())
    score = (raw_score - lo) / (hi - lo) if hi > lo else np.zeros(n)
    is_anomaly = pred == -1
    n_anom = int(is_anomaly.sum())

    edges = np.linspace(0, 1, BINS + 1)
    normal_counts, _ = np.histogram(score[~is_anomaly], bins=edges)
    anomaly_counts, _ = np.histogram(score[is_anomaly], bins=edges)
    histogram = [
        {"label": f"{edges[i]:.2f}", "normal": int(normal_counts[i]),
         "anomaly": int(anomaly_counts[i])}
        for i in range(BINS)
    ]

    cols = list(filled.columns)
    top = []
    for i in np.argsort(-score)[:TOP_N]:
        drivers = np.argsort(-np.abs(X[i]))[:3]
        top.append({
            "row": int(i) + 1,
            "score": _f(score[i], 3),
            "is_anomaly": bool(is_anomaly[i]),
            "values": {c: _f(raw.iloc[i][c]) for c in cols},
            "drivers": [{"column": cols[j], "z": _f(X[i, j], 2)} for j in drivers],
        })

    result = {
        "columns": cols,
        "n_rows": int(n),
        "n_anomalies": n_anom,
        "pct": _f(n_anom / n * 100, 2),
        "contamination": contamination,
        "n_estimators": n_estimators,
        "threshold": _f(score[is_anomaly].min(), 3) if n_anom else None,
        "histogram": histogram,
        "top": top,
    }
    return result, score, is_anomaly