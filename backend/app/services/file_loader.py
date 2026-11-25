import csv
import io
from pathlib import PurePath

import chardet
import pandas as pd

from app.core.config import settings


class FileLoadError(ValueError):
    """Erreur lisible par l'utilisateur."""


def get_extension(filename: str) -> str:
    ext = PurePath(filename).suffix.lower().lstrip(".")
    if ext not in settings.allowed_extensions_list:
        allowed = ", ".join(settings.allowed_extensions_list)
        raise FileLoadError(f"Format non accepté. Formats autorisés : {allowed}.")
    return ext


def _detect_encoding(content: bytes) -> str:
    if content.startswith(b"\xef\xbb\xbf"):
        return "utf-8-sig"
    guess = chardet.detect(content[:100_000])
    encoding = (guess.get("encoding") or "utf-8").lower()
    if encoding == "ascii":
        encoding = "utf-8"
    return encoding


def _detect_separator(sample: str) -> str:
    try:
        return csv.Sniffer().sniff(sample, delimiters=",;\t|").delimiter
    except csv.Error:
        return ","


def _read_csv(content: bytes) -> pd.DataFrame:
    encoding = _detect_encoding(content)
    try:
        sample = content[:50_000].decode(encoding, errors="ignore")
        sep = _detect_separator(sample)
        return pd.read_csv(
            io.BytesIO(content),
            sep=sep,
            encoding=encoding,
            nrows=settings.MAX_ROWS + 1,
        )
    except (UnicodeDecodeError, LookupError):
        raise FileLoadError("Encodage du fichier non reconnu.") from None
    except pd.errors.EmptyDataError:
        raise FileLoadError("Le fichier est vide.") from None
    except pd.errors.ParserError:
        raise FileLoadError("Le fichier CSV est mal formé.") from None


def _read_excel(content: bytes, ext: str) -> pd.DataFrame:
    engine = "openpyxl" if ext == "xlsx" else None  # .xls demande le paquet xlrd
    try:
        return pd.read_excel(io.BytesIO(content), engine=engine)
    except ImportError:
        raise FileLoadError("Format .xls non pris en charge. Utilisez .xlsx.") from None
    except Exception:
        raise FileLoadError("Fichier Excel illisible ou corrompu.") from None


def load_dataframe(filename: str, content: bytes) -> tuple[pd.DataFrame, str]:
    """Retourne (DataFrame, extension). Lève FileLoadError si invalide."""
    ext = get_extension(filename)

    if not content:
        raise FileLoadError("Le fichier est vide.")

    df = _read_csv(content) if ext == "csv" else _read_excel(content, ext)

    df.columns = [str(c).strip() for c in df.columns]
    df = df.dropna(how="all")  # lignes entièrement vides

    if df.shape[1] == 0 or df.shape[0] == 0:
        raise FileLoadError("Le fichier ne contient aucune donnée exploitable.")
    if df.shape[1] > settings.MAX_COLUMNS:
        raise FileLoadError(f"Trop de colonnes (maximum {settings.MAX_COLUMNS}).")
    if df.shape[0] > settings.MAX_ROWS:
        raise FileLoadError(f"Trop de lignes (maximum {settings.MAX_ROWS}).")

    return df.reset_index(drop=True), ext


def to_parquet_bytes(df: pd.DataFrame) -> bytes:
    buffer = io.BytesIO()
    try:
        df.to_parquet(buffer, index=False)
    except Exception:
        # colonnes de types mélangés : on les convertit en texte
        safe = df.copy()
        for col in safe.select_dtypes(include="object").columns:
            safe[col] = safe[col].astype("string")
        buffer = io.BytesIO()
        safe.to_parquet(buffer, index=False)
    return buffer.getvalue()


def read_parquet_bytes(content: bytes) -> pd.DataFrame:
    return pd.read_parquet(io.BytesIO(content))