from datetime import datetime
from typing import Any
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict

ColumnKind = Literal["numeric", "categorical", "temporal", "identifier", "text"]

class ColumnInfo(BaseModel):
    name: str
    dtype: str
    kind: ColumnKind = "categorical"  # valeur par défaut pour les anciens imports
    unique: int = 0
    missing: int = 0


class DatasetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    original_filename: str
    file_type: str
    size_bytes: int
    n_rows: int
    n_cols: int
    column_types: list[ColumnInfo]
    created_at: datetime


class DatasetPreview(BaseModel):
    columns: list[str]
    rows: list[list[Any]]
    total_rows: int