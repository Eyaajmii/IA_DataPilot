import pandas as pd
import pytest

import pathlib
import re

from app.assistant.executor import ExecutionError, execute
from app.assistant.whitelist import WhitelistError, parse_operation

DF = pd.DataFrame({
    "ville": ["Tunis", "Sfax", "Tunis", "Sousse"] * 5,
    "salaire": [1000, 1500, 1200, 900] * 5,
    "date": pd.date_range("2024-01-01", periods=20, freq="15D"),
})


def run(raw: str):
    return execute(DF, parse_operation(raw))


# ---------- opérations autorisées ----------
def test_mean_by_group():
    r = run('{"operation":"mean","column":"salaire","group_by":"ville"}')
    assert r.rows[0][0] == "Sfax" and r.rows[0][1] == 1500


def test_count_and_filter():
    r = run('{"operation":"count","filters":[{"column":"ville","op":"==","value":"Tunis"}]}')
    assert r.rows == [[10]]


def test_top_n_trend_compare_distinct():
    assert len(run('{"operation":"top_n","column":"salaire","n":3}').rows) == 3
    assert run('{"operation":"trend","date_column":"date","frequency":"month"}').rows
    assert run('{"operation":"compare","column":"salaire","group_by":"ville"}').rows
    assert len(run('{"operation":"distinct","column":"ville"}').rows) == 3


def test_json_inside_markdown_fence():
    assert run('Voici :\n```json\n{"operation":"count"}\n```').rows == [[20]]


# ---------- tout le reste est refusé ----------
@pytest.mark.parametrize("raw", [
    '{"operation":"exec","code":"import os; os.system(\'rm -rf /\')"}',
    '{"operation":"eval","expression":"__import__(\'os\')"}',
    '{"operation":"drop","column":"salaire"}',
    '{"operation":"mean","column":"salaire","code":"print(1)"}',      # champ inconnu
    '{"operation":"top_n","column":"salaire","n":100000}',            # n hors limite
    '{"operation":"count","filters":[{"column":"a","op":"; DROP","value":1}]}',
    "import os\nos.system('ls')",                                     # pas de JSON
    "[1, 2, 3]",                                                      # pas un objet
    '{"operation":"mean"}',                                           # paramètre manquant
])
def test_rejected(raw):
    with pytest.raises(WhitelistError):
        parse_operation(raw)


def test_unknown_column_and_wrong_type():
    with pytest.raises(ExecutionError):
        run('{"operation":"mean","column":"inconnue"}')
    with pytest.raises(ExecutionError):
        run('{"operation":"mean","column":"ville"}')


def test_filter_value_is_data_not_code():
    # Une valeur qui ressemble à du code n'est jamais interprétée
    r = run('{"operation":"count","filters":[{"column":"ville","op":"contains","value":"__import__(1)"}]}')
    assert r.rows == [[0]]
    
def test_no_dynamic_code_in_assistant():
    banned = re.compile(
        r"\b(eval|exec|compile|__import__|subprocess|os\.system)\s*\(|\.query\(|\.eval\("
    )
    assistant_dir = pathlib.Path(__file__).resolve().parents[1] / "app" / "assistant"
    for path in assistant_dir.glob("*.py"):
        for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if line.lstrip().startswith(("#", '"""')):
                continue
            assert not banned.search(line), f"{path.name}:{n} : {line.strip()}"
