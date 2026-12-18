"""Endpoint de test (sans LLM):Pour prouver la sécurité avant d'avoir branché Ollama, une route accepte directement un JSON d'opération. Elle servira aussi de couche d'exécution à l'US 13."""
import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.routes.datasets import _get_owned_dataset
from app.assistant.executor import ExecutionError, execute
from app.assistant.whitelist import WhitelistError, parse_operation
from app.core.deps import CurrentUser
from app.db.session import get_db
from app.schemas.assistant import OperationResult
from app.services.file_loader import read_parquet_bytes
from app.services.storage import storage
import json

from sqlalchemy import select

from app.assistant.service import answer_question
from app.models.question import Question
from app.schemas.assistant import AskRequest, QuestionRead

from app.assistant.llm_client import ping
from app.core.config import settings

router = APIRouter(prefix="/datasets", tags=["assistant"])
meta_router = APIRouter(prefix="/assistant", tags=["assistant"])

@router.post("/{dataset_id}/operations", response_model=OperationResult,
             summary="Exécuter une opération de la liste blanche (JSON validé)")
def run_operation(dataset_id: uuid.UUID, current_user: CurrentUser,
                  db: Annotated[Session, Depends(get_db)],
                  payload: Annotated[dict[str, Any], Body()]) -> OperationResult:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    try:
        spec = parse_operation(json.dumps(payload))     # même chemin que la sortie du LLM
    except WhitelistError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from None

    df = read_parquet_bytes(storage.read(f"{current_user.id}/{dataset.id}/data.parquet"))
    try:
        return execute(df, spec)
    except ExecutionError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from None
    
#Question
@router.post("/{dataset_id}/ask", response_model=QuestionRead,
             summary="Poser une question en langage naturel")
def ask(dataset_id: uuid.UUID, payload: AskRequest, current_user: CurrentUser,
        db: Annotated[Session, Depends(get_db)]) -> Question:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    df = read_parquet_bytes(storage.read(f"{current_user.id}/{dataset.id}/data.parquet"))
    out = answer_question(df, dataset.column_types, payload.question)
    question = Question(dataset_id=dataset.id, text=payload.question.strip(), **out)
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.get("/{dataset_id}/questions", response_model=list[QuestionRead],
            summary="Historique des questions")
def list_questions(dataset_id: uuid.UUID, current_user: CurrentUser,
                   db: Annotated[Session, Depends(get_db)]) -> list[Question]:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    stmt = (select(Question).where(Question.dataset_id == dataset.id)
            .order_by(Question.created_at.desc()).limit(50))
    return list(reversed(list(db.scalars(stmt))))  # ordre chronologique

@meta_router.get("/status", summary="Disponibilité du modèle local")
def assistant_status(current_user: CurrentUser) -> dict:
    return {"llm_available": ping(), "model": settings.OLLAMA_MODEL}


@router.delete("/{dataset_id}/questions/{question_id}",
               status_code=status.HTTP_204_NO_CONTENT, summary="Supprimer une question")
def delete_question(dataset_id: uuid.UUID, question_id: uuid.UUID,
                    current_user: CurrentUser, db: Annotated[Session, Depends(get_db)]) -> None:
    dataset = _get_owned_dataset(db, dataset_id, current_user.id)
    q = db.get(Question, question_id)
    if q is None or q.dataset_id != dataset.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Question introuvable.")
    db.delete(q)
    db.commit()