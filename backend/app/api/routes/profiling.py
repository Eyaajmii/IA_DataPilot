import uuid
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.routes.datasets import _get_owned_dataset
from app.core.deps import CurrentUser
from app.db.session import get_db
from app.schemas.quality import QualityReport
from app.services.file_loader import read_parquet_bytes
from app.services.quality_report import build_quality_report
from app.services.storage import storage

router = APIRouter(prefix="/datasets", tags=["profiling"])


@router.get("/{dataset_id}/quality", response_model=QualityReport,
            summary="Rapport de qualité des données")
def quality(
    dataset_id: uuid.UUID,
    current_user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    df = read_parquet_bytes(storage.read(f"{current_user.id}/{dataset.id}/data.parquet"))
    return build_quality_report(df, dataset.column_types)