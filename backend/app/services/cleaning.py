import pandas as pd
from pandas.api.types import is_bool_dtype, is_numeric_dtype


class CleaningError(ValueError):
    """Erreur lisible par l'utilisateur."""


def _check_columns(df: pd.DataFrame, columns: list[str]) -> None:
    unknown = [c for c in columns if c not in df.columns]
    if unknown:
        raise CleaningError(f"Colonne(s) introuvable(s) : {', '.join(unknown)}.")


def _is_num(s: pd.Series) -> bool:
    return is_numeric_dtype(s) and not is_bool_dtype(s)


def _fill_value(s: pd.Series, strategy: str, value: str | None):
    if strategy in ("mean", "median"):
        if not _is_num(s):
            raise CleaningError(
                f"« {s.name} » n'est pas numérique : choisissez « mode » ou « constant »."
            )
        return s.mean() if strategy == "mean" else s.median()
    if strategy == "mode":
        mode = s.mode(dropna=True)
        if mode.empty:
            raise CleaningError(f"« {s.name} » est entièrement vide : impossible de calculer le mode.")
        return mode.iloc[0]
    if value is None or value == "":
        raise CleaningError("Une valeur est requise pour la stratégie « constante ».")
    if _is_num(s):
        try:
            return float(value.replace(",", "."))
        except ValueError:
            raise CleaningError(f"« {value} » n'est pas un nombre valide pour « {s.name} ».") from None
    return value


def _iqr_bounds(s: pd.Series) -> tuple[float, float] | None:
    s = s.dropna()
    if len(s) < 4:
        return None
    q1, q3 = s.quantile(0.25), s.quantile(0.75)
    iqr = q3 - q1
    if iqr == 0:
        return None
    return q1 - 1.5 * iqr, q3 + 1.5 * iqr


def _impute(df, op):
    if not op.strategy:
        raise CleaningError("Choisissez une stratégie d'imputation.")
    cols = op.columns or [c for c in df.columns if df[c].isna().any()]
    _check_columns(df, cols)
    affected = 0
    for c in cols:
        n_missing = int(df[c].isna().sum())
        if n_missing == 0:
            continue
        fill = _fill_value(df[c], op.strategy, op.value)
        if _is_num(df[c]) and pd.api.types.is_integer_dtype(df[c]) is False:
            pass
        df[c] = df[c].fillna(fill)
        affected += n_missing
    return df, affected, (", ".join(cols) or None)


def _drop_missing_rows(df, op):
    cols = op.columns or list(df.columns)
    _check_columns(df, cols)
    mask = df[cols].isna().any(axis=1)
    return df.loc[~mask].reset_index(drop=True), int(mask.sum()), (", ".join(op.columns) or None)


def _drop_column(df, op):
    if not op.columns:
        raise CleaningError("Choisissez au moins une colonne à supprimer.")
    _check_columns(df, op.columns)
    if len(op.columns) >= df.shape[1]:
        raise CleaningError("Impossible de supprimer toutes les colonnes.")
    return df.drop(columns=op.columns), len(op.columns), ", ".join(op.columns)


def _drop_duplicates(df, op):
    mask = df.duplicated(keep="first")
    return df.loc[~mask].reset_index(drop=True), int(mask.sum()), None


def _outliers(df, op):
    if not op.action:
        raise CleaningError("Choisissez une action pour les valeurs atypiques.")
    cols = op.columns or [c for c in df.columns if _is_num(df[c])]
    _check_columns(df, cols)
    affected = 0
    drop_mask = pd.Series(False, index=df.index)
    for c in cols:
        if not _is_num(df[c]):
            raise CleaningError(f"« {c} » n'est pas numérique.")
        bounds = _iqr_bounds(df[c])
        if bounds is None:
            continue
        low, high = bounds
        out = (df[c] < low) | (df[c] > high)
        n = int(out.sum())
        if n == 0:
            continue
        if op.action == "remove":
            drop_mask |= out
        elif op.action == "clip":
            df[c] = df[c].clip(lower=low, upper=high)
            affected += n
        else:  # to_null
            df.loc[out, c] = pd.NA
            affected += n
    if op.action == "remove":
        affected = int(drop_mask.sum())
        df = df.loc[~drop_mask].reset_index(drop=True)
    return df, affected, (", ".join(op.columns) or None)

def _trim_whitespace(df, op):
    cols = op.columns or list(df.select_dtypes(include=["object", "string"]).columns)
    _check_columns(df, cols)

    affected = 0

    for c in cols:
        if not (
            pd.api.types.is_object_dtype(df[c])
            or pd.api.types.is_string_dtype(df[c])
        ):
            continue

        original = df[c].copy()
        df[c] = df[c].apply(
            lambda value: value.strip() if isinstance(value, str) else value
        )

        affected += int((original != df[c]).sum())

    return df, affected, ", ".join(cols) or None


def _drop_empty_columns(df, op):
    cols = op.columns or [
        c for c in df.columns if df[c].isna().all()
    ]

    if not cols:
        return df, 0, None

    _check_columns(df, cols)

    if len(cols) >= df.shape[1]:
        raise CleaningError("Impossible de supprimer toutes les colonnes.")

    return df.drop(columns=cols), len(cols), ", ".join(cols)


def _drop_constant_columns(df, op):
    cols = op.columns or [
        c for c in df.columns
        if df[c].nunique(dropna=False) <= 1
    ]

    if not cols:
        return df, 0, None

    _check_columns(df, cols)

    if len(cols) >= df.shape[1]:
        raise CleaningError("Impossible de supprimer toutes les colonnes.")

    return df.drop(columns=cols), len(cols), ", ".join(cols)
_HANDLERS = {
    "impute": _impute,
    "drop_missing_rows": _drop_missing_rows,
    "drop_column": _drop_column,
    "drop_duplicates": _drop_duplicates,
    "outliers": _outliers,
    "trim_whitespace": _trim_whitespace,
    "drop_empty_columns": _drop_empty_columns,
    "drop_constant_columns": _drop_constant_columns,
}


def apply_operations(df: pd.DataFrame, operations) -> tuple[pd.DataFrame, list[dict]]:
    """Applique les opérations dans l'ordre. Ne modifie pas le df d'entrée."""
    current = df.copy()
    results: list[dict] = []
    for op in operations:
        before = len(current)
        current, affected, col_label = _HANDLERS[op.operation](current, op)
        if current.shape[0] == 0:
            raise CleaningError("Cette opération supprimerait toutes les lignes.")
        results.append(
            {
                "operation": op.operation,
                "column": col_label,
                "rows_affected": int(affected),
                "rows_before": int(before),
                "rows_after": int(len(current)),
            }
        )
    return current, results

