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

router = APIRouter(prefix="/datasets", tags=["assistant"])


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