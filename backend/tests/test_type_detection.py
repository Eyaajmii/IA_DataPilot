import pandas as pd

from app.services.type_detection import detect_types


def _kinds(df):
    _, cols = detect_types(df)
    return {c["name"]: c["kind"] for c in cols}


def test_detection_of_all_kinds():
    n = 30
    df = pd.DataFrame(
        {
            "user_id": [f"U{i:04d}" for i in range(n)],
            "age": list(range(20, 20 + n)),
            "salaire": [f"{1000 + i * 10},5" for i in range(n)],  # texte -> numérique
            "date_achat": [f"{(i % 28) + 1:02d}/03/2024" for i in range(n)],
            "ville": ["Tunis", "Sfax", "Sousse"] * (n // 3),
            "actif": [True, False] * (n // 2),
        }
    )
    kinds = _kinds(df)
    assert kinds["user_id"] == "identifier"
    assert kinds["age"] == "numeric"
    assert kinds["salaire"] == "numeric"
    assert kinds["date_achat"] == "temporal"
    assert kinds["ville"] == "categorical"
    assert kinds["actif"] == "categorical"


def test_conversion_and_missing_counts():
    df = pd.DataFrame({"prix": ["10,5", "12,5", None, "9,5"] * 5})
    converted, cols = detect_types(df)
    assert converted["prix"].dtype.kind == "f"
    assert cols[0]["missing"] == 5