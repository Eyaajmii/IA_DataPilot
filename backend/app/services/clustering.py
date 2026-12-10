import math

import numpy as np
import pandas as pd
from pandas.api.types import is_bool_dtype, is_numeric_dtype
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

SELECTION_SAMPLE = 20_000
SILHOUETTE_SAMPLE = 5_000
MIN_ROWS = 10


class ClusteringError(ValueError):
    """Erreur lisible par l'utilisateur."""


def _f(x, nd: int = 3):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(v) or math.isinf(v) else round(v, nd)


def _label(score: float | None) -> str:
    if score is None:
        return "n/a"
    return "strong" if score > 0.7 else "reasonable" if score > 0.5 else "weak" if score > 0.25 else "poor"


def prepare_matrix(df: pd.DataFrame, column_types: list[dict], columns: list[str]):
    kinds = {c["name"]: c.get("kind") for c in column_types}
    candidates = [
        str(c) for c in df.columns
        if is_numeric_dtype(df[c]) and not is_bool_dtype(df[c]) and kinds.get(str(c)) != "identifier"
    ]
    if columns:
        unknown = [c for c in columns if c not in candidates]
        if unknown:
            raise ClusteringError(f"Colonne(s) non utilisable(s) : {', '.join(unknown)}.")
        candidates = columns

    raw = df[candidates].apply(pd.to_numeric, errors="coerce")
    raw = raw.loc[:, raw.notna().any(axis=0)]                       # colonnes vides
    raw = raw.loc[:, raw.nunique(dropna=True) > 1]                  # colonnes constantes
    if raw.shape[1] < 2:
        raise ClusteringError("Au moins deux colonnes numériques variables sont nécessaires.")
    if len(raw) < MIN_ROWS:
        raise ClusteringError(f"Au moins {MIN_ROWS} lignes sont nécessaires.")

    filled = raw.fillna(raw.median())
    scaled = StandardScaler().fit_transform(filled)
    return raw, filled, scaled


def _silhouette(X: np.ndarray, labels: np.ndarray) -> float | None:
    if len(set(labels)) < 2:
        return None
    size = min(len(X), SILHOUETTE_SAMPLE)
    return float(silhouette_score(X, labels, sample_size=size, random_state=42))


def run_clustering(df, column_types, columns, k: int | None, k_max: int):
    raw, filled, X = prepare_matrix(df, column_types, columns)
    n = len(X)

    # Échantillon pour choisir k (limite la mémoire et le temps)
    rng = np.random.default_rng(42)
    idx = rng.choice(n, size=min(n, SELECTION_SAMPLE), replace=False)
    Xs = X[idx]

    upper = min(k_max, len(Xs) - 1)
    candidates = [k] if k else list(range(2, upper + 1))
    if not candidates or candidates[0] > len(Xs) - 1:
        raise ClusteringError("Pas assez de lignes pour ce nombre de clusters.")

    scores = []
    for kk in candidates:
        labels = KMeans(n_clusters=kk, n_init=5, random_state=42).fit_predict(Xs)
        scores.append({"k": kk, "silhouette": _f(_silhouette(Xs, labels), 4)})

    valid = [s for s in scores if s["silhouette"] is not None]
    if not valid:
        raise ClusteringError("Les données ne forment pas de groupes distincts.")
    best_k = k or max(valid, key=lambda s: s["silhouette"])["k"]

    # Ajustement final sur toutes les lignes
    model = KMeans(n_clusters=best_k, n_init=10, random_state=42).fit(X)
    labels = model.labels_
    final_sil = _silhouette(X, labels) if n <= 50_000 else _silhouette(X[idx], labels[idx])

    sizes = np.bincount(labels, minlength=best_k)
    means = filled.groupby(labels).mean()
    global_mean = filled.mean()
    global_std = filled.std().replace(0, 1)

    clusters = []
    for c in range(best_k):
        z = (means.loc[c] - global_mean) / global_std  # écart au profil moyen, en écarts-types
        top = z.abs().sort_values(ascending=False).head(3).index
        clusters.append({
            "cluster": c,
            "size": int(sizes[c]),
            "pct": _f(sizes[c] / n * 100, 1),
            "means": {col: _f(means.loc[c, col]) for col in filled.columns},
            "z": {col: _f(z[col], 2) for col in filled.columns},
            "distinctive": [{"column": col, "z": _f(z[col], 2)} for col in top],
        })
    pca = PCA(n_components=2, random_state=42).fit(X)
    sel = rng.choice(n, size=min(n, 1500), replace=False)
    proj = pca.transform(X[sel])
    pca_info = {
        "explained": [_f(v, 4) for v in pca.explained_variance_ratio_],
        "points": [
            {"x": _f(proj[i, 0], 3), "y": _f(proj[i, 1], 3), "cluster": int(labels[sel[i]])}
            for i in range(len(sel))
        ],
    }
    result = {
        "columns": list(filled.columns),
        "n_rows": int(n),
        "k": int(best_k),
        "auto_k": k is None,
        "silhouette": _f(final_sil, 4),
        "quality": _label(final_sil),
        "scores": scores,
        "global_means": {col: _f(global_mean[col]) for col in filled.columns},
        "clusters": clusters,
        "sampled_for_selection": bool(n > SELECTION_SAMPLE),
        "pca": pca_info,
    }
    return result, labels