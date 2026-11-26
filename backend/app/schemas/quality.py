from typing import Any

from pydantic import BaseModel


class QualityOverview(BaseModel):
    n_rows: int
    n_cols: int
    missing_cells: int
    missing_pct: float | None
    duplicate_rows: int
    duplicate_pct: float | None
    outlier_cells: int
    score: int
    score_label: str


class MissingItem(BaseModel):
    column: str
    kind: str
    count: int
    pct: float | None

class DuplicateGroup(BaseModel):
    rows: list[int]
    values: dict[str, Any]
class DuplicatesInfo(BaseModel):
    count: int
    pct: float | None
    example_rows: list[int]
    groups: list[DuplicateGroup]


class OutlierItem(BaseModel):
    column: str
    count: int
    pct: float | None
    lower_bound: float | None
    upper_bound: float | None
    min: float | None
    max: float | None
    examples: list[float | None]


class StrongPair(BaseModel):
    a: str
    b: str
    r: float


class CorrelationInfo(BaseModel):
    columns: list[str]
    matrix: list[list[float | None]]
    strong_pairs: list[StrongPair]


class Issue(BaseModel):
    severity: str  # high | medium | low | info
    message: str


class QualityReport(BaseModel):
    overview: QualityOverview
    missing: list[MissingItem]
    duplicates: DuplicatesInfo
    outliers: list[OutlierItem]
    correlations: CorrelationInfo
    issues: list[Issue]