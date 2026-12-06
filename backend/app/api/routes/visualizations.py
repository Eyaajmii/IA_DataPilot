import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.routes.datasets import _get_owned_dataset
from app.core.deps import CurrentUser
from app.db.session import get_db
from app.schemas.chart_builder import ChartRequest, ChartResponse
from app.services.chart_builder import ChartError, build_chart
from app.services.file_loader import read_parquet_bytes
from app.services.storage import storage

router = APIRouter(prefix="/datasets", tags=["visualizations"])


@router.post("/{dataset_id}/charts/build", response_model=ChartResponse,
             summary="Construire un graphique")
def build(dataset_id: uuid.UUID, payload: ChartRequest, current_user: CurrentUser,
          db: Annotated[Session, Depends(get_db)]) -> dict:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    df = read_parquet_bytes(storage.read(f"{current_user.id}/{dataset.id}/data.parquet"))
    try:
        return build_chart(df, payload, dataset.column_types)
    except ChartError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from None