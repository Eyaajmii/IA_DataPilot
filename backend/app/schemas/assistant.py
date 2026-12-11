from typing import Annotated, Any, Literal, Union

from pydantic import BaseModel, ConfigDict, Field

Agg = Literal["mean", "sum", "min", "max", "median", "count"]
FilterOp = Literal["==", "!=", ">", ">=", "<", "<=", "in", "contains"]


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")  # tout champ inconnu est refusé


class Filter(_Strict):
    column: str = Field(max_length=255)
    op: FilterOp
    value: str | int | float | bool | list[str | int | float] = Field(...)


class Aggregate(_Strict):
    operation: Literal["mean", "sum", "min", "max", "median"]
    column: str = Field(max_length=255)
    group_by: str | None = Field(default=None, max_length=255)
    filters: list[Filter] = Field(default_factory=list, max_length=5)


class Count(_Strict):
    operation: Literal["count"]
    group_by: str | None = Field(default=None, max_length=255)
    filters: list[Filter] = Field(default_factory=list, max_length=5)


class TopN(_Strict):
    operation: Literal["top_n"]
    column: str = Field(max_length=255)
    n: int = Field(default=5, ge=1, le=50)
    order: Literal["desc", "asc"] = "desc"
    group_by: str | None = Field(default=None, max_length=255)
    filters: list[Filter] = Field(default_factory=list, max_length=5)


class Trend(_Strict):
    operation: Literal["trend"]
    column: str | None = Field(default=None, max_length=255)
    date_column: str = Field(max_length=255)
    frequency: Literal["day", "week", "month", "year"] = "month"
    aggregation: Agg = "count"
    filters: list[Filter] = Field(default_factory=list, max_length=5)


class Compare(_Strict):
    operation: Literal["compare"]
    column: str = Field(max_length=255)
    group_by: str = Field(max_length=255)
    aggregation: Agg = "mean"
    filters: list[Filter] = Field(default_factory=list, max_length=5)


class Distinct(_Strict):
    operation: Literal["distinct"]
    column: str = Field(max_length=255)


# Union discriminée par "operation" : une opération inconnue est rejetée
AssistantOperation = Annotated[
    Union[Aggregate, Count, TopN, Trend, Compare, Distinct],
    Field(discriminator="operation"),
]


class OperationEnvelope(_Strict):
    operation_spec: AssistantOperation


class OperationResult(BaseModel):
    operation: str
    columns: list[str]
    rows: list[list[Any]]
    truncated: bool = False