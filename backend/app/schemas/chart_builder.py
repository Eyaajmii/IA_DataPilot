from typing import Any, Literal

from pydantic import BaseModel, Field

ChartType = Literal["histogram", "bar", "pie", "line", "scatter", "correlation", "missing"]


class ChartRequest(BaseModel):
    type: ChartType
    x: str | None = None
    y: str | None = None
    aggregation: Literal["count", "sum", "mean", "median", "min", "max"] = "count"
    bins: int = Field(default=10, ge=3, le=50)
    top_n: int = Field(default=10, ge=1, le=50)
    frequency: Literal["day", "week", "month"] = "month"


class ChartResponse(BaseModel):
    type: ChartType
    data: list[dict[str, Any]] = []        # [{label, value}]
    points: list[dict[str, float]] = []    # scatter [{x, y}]
    correlation: dict[str, Any] | None = None