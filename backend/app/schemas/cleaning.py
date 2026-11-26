from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CleaningOperation(BaseModel):
    operation: Literal[
        "impute",
        "drop_missing_rows",
        "drop_column",
        "drop_duplicates",
        "outliers",
        "trim_whitespace",
        "drop_empty_columns",
        "drop_constant_columns",
    ]
    columns: list[str] = Field(default_factory=list)
    strategy: Literal["mean", "median", "mode", "constant"] | None = None
    value: str | None = None
    action: Literal["remove", "clip", "to_null"] | None = None

class CleaningRequest(BaseModel):
    operations: list[CleaningOperation] = Field(min_length=1, max_length=20)
    dry_run: bool = False


class OperationResult(BaseModel):
    operation: str
    column: str | None
    rows_affected: int
    rows_before: int
    rows_after: int


class CleaningResponse(BaseModel):
    applied: bool
    results: list[OperationResult]
    n_rows: int
    n_cols: int


class CleaningLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    operation: str
    column: str | None
    params: dict
    rows_affected: int
    rows_before: int
    rows_after: int
    created_at: datetime