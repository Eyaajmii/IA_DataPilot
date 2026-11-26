import re
import warnings

import pandas as pd
from pandas.api.types import (
    is_bool_dtype,
    is_datetime64_any_dtype,
    is_integer_dtype,
    is_numeric_dtype,
)

PARSE_THRESHOLD = 0.95
ID_NAME = re.compile(r"(^id$|_id$|^id_|[\s-]id$|uuid|guid|identifiant|^code$|_code$|^ref)", re.I)


def _name_looks_like_id(name: str) -> bool:
    return bool(ID_NAME.search(name.strip()))


def _to_numeric(s: pd.Series) -> pd.Series:
    cleaned = (
        s.astype(str).str.strip()
        .str.replace("\u00a0", "", regex=False)
        .str.replace(" ", "", regex=False)
        .str.replace("%", "", regex=False)
        # virgule décimale : "12,5" -> "12.5" (mais pas "1,200")
        .str.replace(r"^(-?\d+),(\d{1,2}|\d{4,})$", r"\1.\2", regex=True)
    )
    return pd.to_numeric(cleaned, errors="coerce")


def _to_datetime(s: pd.Series) -> pd.Series:
    text = s.astype(str).str.strip()
    # Les dates ISO (2025-01-05) ne doivent jamais être interprétées avec dayfirst.
    iso_like = text.str.match(r"^\d{4}[-/]\d{1,2}[-/]\d{1,2}")
    if iso_like.mean() >= PARSE_THRESHOLD:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            return pd.to_datetime(text, errors="coerce")

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        day_first = pd.to_datetime(text, errors="coerce", dayfirst=True)
        month_first = pd.to_datetime(text, errors="coerce", dayfirst=False)
    # En cas d'ambiguïté (01/05/2025), le format français (jour d'abord) est privilégié.
    if day_first.notna().sum() >= month_first.notna().sum():
        return day_first
    return month_first


def _classify_numeric(s: pd.Series, name: str) -> str:
    n, nunique = len(s), s.nunique()
    if is_integer_dtype(s) or (s % 1 == 0).all():
        ratio = nunique / n
        if _name_looks_like_id(name) and ratio >= 0.9:
            return "identifier"
        # Clé auto-incrémentée : séquence 0/1, 2, 3… sans trou ni doublon.
        # Le nom seul ne suffit pas (une colonne « age » ou « annee » reste numérique).
        if (
            n >= 20
            and nunique == n
            and s.is_monotonic_increasing
            and int(s.min()) in (0, 1)
            and int(s.max()) in (n, n - 1)
        ):
            return "identifier"
    if nunique <= 2:
        return "categorical"
    return "numeric"


def _classify_text(s: pd.Series, name: str) -> str:
    n, nunique = len(s), s.nunique()
    ratio = nunique / n
    as_str = s.astype(str)
    avg_len = as_str.str.len().mean()

    if _name_looks_like_id(name) and ratio >= 0.9:
        return "identifier"
    if n >= 20 and ratio >= 0.98 and avg_len <= 40 and not as_str.str.contains(r"\s").any():
        return "identifier"
    if avg_len > 50:
        return "text"
    return "categorical"


def detect_column(series: pd.Series, name: str) -> tuple[str, pd.Series]:
    """Retourne (type métier, série éventuellement convertie)."""
    s = series.dropna()
    if s.empty:
        return "categorical", series

    if is_bool_dtype(series):
        return "categorical", series
    if is_datetime64_any_dtype(series):
        return "temporal", series
    if is_numeric_dtype(series):
        return _classify_numeric(s, name), series

    # Texte : on tente d'abord le nombre, puis la date
    as_num = _to_numeric(s)
    if as_num.notna().mean() >= PARSE_THRESHOLD:
        converted = _to_numeric(series)
        return _classify_numeric(converted.dropna(), name), converted

    as_date = _to_datetime(s)
    if as_date.notna().mean() >= PARSE_THRESHOLD:
        return "temporal", _to_datetime(series)

    return _classify_text(s, name), series


def detect_types(df: pd.DataFrame) -> tuple[pd.DataFrame, list[dict]]:
    """Détecte le type de chaque colonne et convertit celles qui doivent l'être."""
    out = df.copy()
    columns: list[dict] = []
    for col in df.columns:
        kind, converted = detect_column(df[col], str(col))
        out[col] = converted
        columns.append(
            {
                "name": str(col),
                "dtype": str(out[col].dtype),
                "kind": kind,
                "unique": int(out[col].nunique(dropna=True)),
                "missing": int(out[col].isna().sum()),
            }
        )
    return out, columns