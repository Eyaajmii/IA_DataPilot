from typing import Any, Literal

from pydantic import BaseModel


class ColumnChart(BaseModel):
    column: str
    kind: str
    n_valid: int
    n_missing: int
    n_unique: int
    chart: Literal["histogram", "bar", "line", "none"]
    data: list[dict[str, Any]]
    stats: dict[str, Any] | None = None