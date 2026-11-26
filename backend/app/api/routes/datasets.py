import json
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import CurrentUser
from app.db.session import get_db
from app.models.dataset import Dataset
from app.schemas.dataset import DatasetPreview, DatasetRead
from app.services.file_loader import (
    FileLoadError,
    load_dataframe,
    read_parquet_bytes,
    to_parquet_bytes,
)
from app.services.storage import storage
from app.services.type_detection import detect_types
router = APIRouter(prefix="/datasets", tags=["datasets"])

DbSession = Annotated[Session, Depends(get_db)]


def _get_owned_dataset(db: Session, dataset_id: uuid.UUID, user_id: uuid.UUID) -> Dataset:
    dataset = db.get(Dataset, dataset_id)
    # 404 aussi si le jeu appartient à un autre utilisateur (isolation)
    if dataset is None or dataset.user_id != user_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Jeu de données introuvable.")
    return dataset


@router.post("", response_model=DatasetRead, status_code=status.HTTP_201_CREATED,
             summary="Importer un fichier CSV ou Excel")
def upload_dataset(
    current_user: CurrentUser,
    db: DbSession,
    file: Annotated[UploadFile, File(description="Fichier CSV ou Excel")],
) -> Dataset:
    filename = file.filename or "fichier"

    # 1. Taille (on lit au maximum limite + 1 octet)
    content = file.file.read(settings.max_file_size_bytes + 1)
    if len(content) > settings.max_file_size_bytes:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Fichier trop volumineux (maximum {settings.MAX_FILE_SIZE_MB} Mo).",
        )

    # 2. Lecture et validation
    try:
        df, ext = load_dataframe(filename, content)
    except FileLoadError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from None
    # 2 bis. Détection des types (US 5) + conversion des dates et nombres
    df, columns = detect_types(df)
    # 3. Quota
    parquet = to_parquet_bytes(df)
    used = storage.total_size(str(current_user.id))
    if used + len(content) + len(parquet) > settings.user_quota_bytes:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Quota de stockage dépassé ({settings.USER_QUOTA_MB} Mo).",
        )

    # 4. Enregistrement
    dataset_id = uuid.uuid4()
    prefix = f"{current_user.id}/{dataset_id}"
    storage.save(f"{prefix}/original.{ext}", content)
    storage.save(f"{prefix}/data.parquet", parquet)

    dataset = Dataset(
        id=dataset_id,
        user_id=current_user.id,
        name=filename.rsplit(".", 1)[0][:255],
        original_filename=filename[:255],
        file_type=ext,
        size_bytes=len(content),
        n_rows=int(df.shape[0]),
        n_cols=int(df.shape[1]),
        column_types=columns,
    )
    db.add(dataset)
    try:
        db.commit()
    except Exception:
        db.rollback()
        storage.delete_prefix(prefix)  # pas de fichiers orphelins
        raise
    db.refresh(dataset)
    return dataset


@router.get("", response_model=list[DatasetRead], summary="Mes jeux de données")
def list_datasets(current_user: CurrentUser, db: DbSession) -> list[Dataset]:
    stmt = (
        select(Dataset)
        .where(Dataset.user_id == current_user.id)
        .order_by(Dataset.created_at.desc())
    )
    return list(db.scalars(stmt))


@router.get("/{dataset_id}", response_model=DatasetRead, summary="Détail d'un jeu")
def get_dataset(dataset_id: uuid.UUID, current_user: CurrentUser, db: DbSession) -> Dataset:
    return _get_owned_dataset(db, dataset_id, current_user.id)


@router.get("/{dataset_id}/preview", response_model=DatasetPreview,
            summary="Aperçu des premières lignes")
def preview_dataset(
    dataset_id: uuid.UUID, current_user: CurrentUser, db: DbSession, limit: int = 20
) -> DatasetPreview:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    df = read_parquet_bytes(
        storage.read(f"{current_user.id}/{dataset.id}/data.parquet")
    )
    head = df.head(max(1, min(limit, 100)))
    data = json.loads(head.to_json(orient="split", date_format="iso"))
    return DatasetPreview(columns=data["columns"], rows=data["data"], total_rows=len(df))


@router.delete("/{dataset_id}", status_code=status.HTTP_204_NO_CONTENT,
               summary="Supprimer un jeu de données et ses fichiers")
def delete_dataset(dataset_id: uuid.UUID, current_user: CurrentUser, db: DbSession) -> None:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    storage.delete_prefix(f"{current_user.id}/{dataset.id}")
    db.delete(dataset)
    db.commit()