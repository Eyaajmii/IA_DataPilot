from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ClusteringRequest(BaseModel):
    columns: list[str] = Field(default_factory=list)  # vide = toutes les colonnes numériques
    k: int | None = Field(default=None, ge=2, le=12)  # None = choix automatique
    k_max: int = Field(default=8, ge=3, le=12)


class AnalysisRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    dataset_id: UUID
    type: str
    status: str
    params: dict[str, Any]
    result: dict[str, Any] | None
    error: str | None
    created_at: datetime

class AnomalyRequest(BaseModel):
    columns: list[str] = Field(default_factory=list)  # vide = toutes les colonnes numériques
    contamination: float = Field(default=0.05, ge=0.001, le=0.5)
    n_estimators: int = Field(default=100, ge=50, le=300)
