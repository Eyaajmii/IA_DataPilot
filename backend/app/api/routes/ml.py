import uuid
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.routes.datasets import _get_owned_dataset
from app.core.deps import CurrentUser
from app.db.session import get_db
from app.models.analysis import Analysis
from app.schemas.analysis import AnalysisRead, ClusteringRequest
from app.tasks.ml_tasks import run_clustering_task

from app.schemas.analysis import AnomalyRequest
from app.tasks.ml_tasks import run_anomaly_task

router = APIRouter(prefix="/datasets", tags=["machine-learning"])
DbSession = Annotated[Session, Depends(get_db)]


@router.post("/{dataset_id}/clustering", response_model=AnalysisRead,
             status_code=status.HTTP_202_ACCEPTED, summary="Lancer un clustering K-Means")
def start_clustering(dataset_id: uuid.UUID, payload: ClusteringRequest,
                     background: BackgroundTasks, current_user: CurrentUser,
                     db: DbSession) -> Analysis:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    analysis = Analysis(dataset_id=dataset.id, type="clustering", status="running",
                        params=payload.model_dump())
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    background.add_task(run_clustering_task, analysis.id, current_user.id)
    return analysis


@router.get("/{dataset_id}/analyses", response_model=list[AnalysisRead],
            summary="Analyses d'un jeu de données")
def list_analyses(dataset_id: uuid.UUID, current_user: CurrentUser, db: DbSession,
                  type: str | None = None) -> list[Analysis]:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    stmt = select(Analysis).where(Analysis.dataset_id == dataset.id)
    if type:
        stmt = stmt.where(Analysis.type == type)
    return list(db.scalars(stmt.order_by(Analysis.created_at.desc()).limit(20)))


@router.get("/{dataset_id}/analyses/{analysis_id}", response_model=AnalysisRead,
            summary="Statut et résultat d'une analyse")
def get_analysis(dataset_id: uuid.UUID, analysis_id: uuid.UUID,
                 current_user: CurrentUser, db: DbSession) -> Analysis:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    analysis = db.get(Analysis, analysis_id)
    if analysis is None or analysis.dataset_id != dataset.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Analyse introuvable.")
    return analysis

@router.post("/{dataset_id}/anomalies", response_model=AnalysisRead,
             status_code=status.HTTP_202_ACCEPTED,
             summary="Lancer une détection d'anomalies (Isolation Forest)")
def start_anomaly(dataset_id: uuid.UUID, payload: AnomalyRequest,
                  background: BackgroundTasks, current_user: CurrentUser,
                  db: DbSession) -> Analysis:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    analysis = Analysis(dataset_id=dataset.id, type="anomaly", status="running",
                        params=payload.model_dump())
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    background.add_task(run_anomaly_task, analysis.id, current_user.id)
    return analysis