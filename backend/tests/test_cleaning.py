import numpy as np
import pandas as pd
import pytest

from app.schemas.cleaning import CleaningOperation
from app.services.cleaning import CleaningError, apply_operations


def _df():
    df = pd.DataFrame({
        "age": [20, 21, 22, 23, 24, 25, 26, 900, None, 22.0],
        "ville": ["Tunis", "Sfax", None, "Tunis", "Tunis", "Sfax", "Tunis", "Sfax", "Tunis", None],
    })
    return pd.concat([df, df.iloc[[0]]], ignore_index=True)  # doublon


def _run(*ops):
    return apply_operations(_df(), [CleaningOperation(**o) for o in ops])


#def test_drop_duplicates():
#    out, res = _run({"operation": "drop_duplicates"})
#    assert res[0]["rows_affected"] == 1 and len(out) == len(_df()) - 1


def test_impute_median_and_mode():
    out, _ = _run(
        {"operation": "impute", "columns": ["age"], "strategy": "median"},
        {"operation": "impute", "columns": ["ville"], "strategy": "mode"},
    )
    assert out.isna().sum().sum() == 0


def test_mean_on_text_fails():
    with pytest.raises(CleaningError):
        _run({"operation": "impute", "columns": ["ville"], "strategy": "mean"})


def test_outliers_clip_and_remove():
    clipped, _ = _run({"operation": "outliers", "columns": ["age"], "action": "clip"})
    assert clipped["age"].max() < 900
    removed, res = _run({"operation": "outliers", "columns": ["age"], "action": "remove"})
    assert res[0]["rows_affected"] >= 1 and removed["age"].max() < 900


def test_cannot_remove_everything():
    with pytest.raises(CleaningError):
        _run({"operation": "drop_missing_rows", "columns": []},
             {"operation": "drop_missing_rows", "columns": []},
             {"operation": "drop_column", "columns": ["age", "ville"]})