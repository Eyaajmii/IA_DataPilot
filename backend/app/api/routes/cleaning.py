import uuid
from typing import Annotated
import pandas as pd
from pandas.api.types import is_numeric_dtype
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.routes.datasets import _get_owned_dataset
from app.core.deps import CurrentUser
from app.db.session import get_db
from app.models.cleaning_log import CleaningLog
from app.schemas.cleaning import CleaningLogRead, CleaningRequest, CleaningResponse
from app.services.cleaning import CleaningError, apply_operations
from app.services.file_loader import read_parquet_bytes, to_parquet_bytes
from app.services.storage import storage
from app.services.type_detection import detect_types

router = APIRouter(prefix="/datasets", tags=["cleaning"])
DbSession = Annotated[Session, Depends(get_db)]


def _key(user_id, dataset_id, name: str) -> str:
    return f"{user_id}/{dataset_id}/{name}"


@router.post("/{dataset_id}/clean", response_model=CleaningResponse,
             summary="Appliquer un nettoyage guidé")
def clean(dataset_id: uuid.UUID, payload: CleaningRequest,
          current_user: CurrentUser, db: DbSession) -> CleaningResponse:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    data_key = _key(current_user.id, dataset.id, "data.parquet")
    df = read_parquet_bytes(storage.read(data_key))

    try:
        cleaned, results = apply_operations(df, payload.operations)
    except CleaningError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from None

    if payload.dry_run:
        return CleaningResponse(applied=False, results=results,
                                n_rows=len(cleaned), n_cols=cleaned.shape[1])

    # Sauvegarde de la version précédente (retour arrière d'une étape)
    storage.save(_key(current_user.id, dataset.id, "data.prev.parquet"),
                 storage.read(data_key))
    cleaned, columns = detect_types(cleaned)
    storage.save(data_key, to_parquet_bytes(cleaned))

    for op, res in zip(payload.operations, results):
        db.add(CleaningLog(
            dataset_id=dataset.id,
            operation=res["operation"],
            column=res["column"],
            params=op.model_dump(exclude_none=True),
            rows_affected=res["rows_affected"],
            rows_before=res["rows_before"],
            rows_after=res["rows_after"],
        ))
    dataset.n_rows = int(cleaned.shape[0])
    dataset.n_cols = int(cleaned.shape[1])
    dataset.column_types = columns
    db.commit()

    return CleaningResponse(applied=True, results=results,
                            n_rows=dataset.n_rows, n_cols=dataset.n_cols)


@router.post("/{dataset_id}/clean/undo", status_code=status.HTTP_204_NO_CONTENT,
             summary="Annuler la dernière application")
def undo(dataset_id: uuid.UUID, current_user: CurrentUser, db: DbSession) -> None:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    prev_key = _key(current_user.id, dataset.id, "data.prev.parquet")
    try:
        previous = storage.read(prev_key)
    except FileNotFoundError:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="Rien à annuler.") from None

    df = read_parquet_bytes(previous)
    df, columns = detect_types(df)
    storage.save(_key(current_user.id, dataset.id, "data.parquet"), previous)
    storage.delete(prev_key)  # une seule étape d'annulation

    # supprime les entrées du journal de la dernière application (même instant)
    last = db.scalars(
        select(CleaningLog).where(CleaningLog.dataset_id == dataset.id)
        .order_by(CleaningLog.created_at.desc())
    ).first()
    if last is not None:
        stamp = last.created_at
        for entry in db.scalars(select(CleaningLog).where(
                CleaningLog.dataset_id == dataset.id, CleaningLog.created_at == stamp)):
            db.delete(entry)
    dataset.n_rows, dataset.n_cols, dataset.column_types = int(df.shape[0]), int(df.shape[1]), columns
    db.commit()


@router.get("/{dataset_id}/cleaning-log", response_model=list[CleaningLogRead],
            summary="Journal des modifications")
def cleaning_log(dataset_id: uuid.UUID, current_user: CurrentUser,
                 db: DbSession) -> list[CleaningLog]:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    return list(db.scalars(
        select(CleaningLog).where(CleaningLog.dataset_id == dataset.id)
        .order_by(CleaningLog.created_at.desc())
    ))
@router.get("/{dataset_id}/cleaning-suggestions")
def cleaning_suggestions(
    dataset_id: uuid.UUID,
    current_user: CurrentUser,
    db: DbSession,
):
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)

    data_key = _key(current_user.id, dataset.id, "data.parquet")
    df = read_parquet_bytes(storage.read(data_key))

    suggestions = []

    # 1. Doublons
    duplicates = int(df.duplicated().sum())

    if duplicates > 0:
        suggestions.append({
            "operation": "drop_duplicates",
            "title": "Supprimer les doublons",
            "description": f"{duplicates} lignes dupliquées ont été détectées.",
            "rows_affected": duplicates,
            "columns": [],
        })

    # 2. Valeurs manquantes
    missing_columns = [
        c for c in df.columns if df[c].isna().any()
    ]

    if missing_columns:
        missing_count = int(df.isna().sum().sum())

        suggestions.append({
            "operation": "drop_missing_rows",
            "title": "Traiter les valeurs manquantes",
            "description": (
                f"{missing_count} cellules manquantes détectées "
                f"dans {len(missing_columns)} colonnes."
            ),
            "rows_affected": int(df[missing_columns].isna().any(axis=1).sum()),
            "columns": missing_columns,
        })

    # 3. Colonnes entièrement vides
    empty_columns = [
        c for c in df.columns if df[c].isna().all()
    ]

    if empty_columns:
        suggestions.append({
            "operation": "drop_empty_columns",
            "title": "Supprimer les colonnes vides",
            "description": f"{len(empty_columns)} colonnes ne contiennent aucune valeur.",
            "rows_affected": len(empty_columns),
            "columns": empty_columns,
        })

    # 4. Colonnes constantes
    constant_columns = [
        c for c in df.columns
        if c not in empty_columns and df[c].nunique(dropna=False) <= 1
    ]

    if constant_columns:
        suggestions.append({
            "operation": "drop_constant_columns",
            "title": "Supprimer les colonnes constantes",
            "description": (
                f"{len(constant_columns)} colonnes contiennent "
                "une seule valeur distincte."
            ),
            "rows_affected": len(constant_columns),
            "columns": constant_columns,
        })

    # 5. Espaces inutiles dans les colonnes texte
    text_columns = df.select_dtypes(
        include=["object", "string"]
    ).columns

    whitespace_columns = [
        c for c in text_columns
        if df[c].dropna().apply(
            lambda value: isinstance(value, str) and value != value.strip()
        ).any()
    ]

    if whitespace_columns:
        suggestions.append({
            "operation": "trim_whitespace",
            "title": "Nettoyer les espaces inutiles",
            "description": (
                f"Des espaces au début ou à la fin ont été détectés "
                f"dans {len(whitespace_columns)} colonnes."
            ),
            "rows_affected": 0,
            "columns": list(whitespace_columns),
        })

    # 6. Valeurs atypiques
    outlier_columns = []

    for c in df.select_dtypes(include="number").columns:
        values = df[c].dropna()

        if len(values) < 4:
            continue

        q1 = values.quantile(0.25)
        q3 = values.quantile(0.75)
        iqr = q3 - q1

        if iqr == 0:
            continue

        low = q1 - 1.5 * iqr
        high = q3 + 1.5 * iqr

        if ((values < low) | (values > high)).any():
            outlier_columns.append(c)

    if outlier_columns:
        suggestions.append({
            "operation": "outliers",
            "title": "Traiter les valeurs atypiques",
            "description": (
                f"Des valeurs atypiques ont été détectées "
                f"dans {len(outlier_columns)} colonnes numériques."
            ),
            "rows_affected": 0,
            "columns": outlier_columns,
            "action": "clip",
        })

    return {"suggestions": suggestions}