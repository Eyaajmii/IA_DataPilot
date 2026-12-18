import json

import pandas as pd

from app.assistant.executor import ExecutionError, execute
from app.assistant.formatter import detect_language, fallback_answer, format_answer
from app.assistant.llm_client import LLMUnavailable, chat
from app.assistant.prompts import build_messages
from app.assistant.rules import rules_operation
from app.assistant.whitelist import WhitelistError, parse_operation


def answer_question(df: pd.DataFrame, column_types: list[dict], question: str) -> dict:
    question = " ".join(question.split())
    lang = detect_language(question)
    base = {"language": lang, "operation": None, "result": None,
            "answer": None, "error": None, "source": "llm"}

    spec, llm_down = None, False
    try:
        raw = chat(build_messages(df, column_types, question), json_mode=True)
        try:
            spec = parse_operation(raw)             # liste blanche
        except WhitelistError:
            spec = None
    except LLMUnavailable:
        llm_down = True

    if spec is None:                                # repli : règles, puis liste blanche
        ruled = rules_operation(question, column_types)
        if ruled is not None:
            try:
                spec = parse_operation(json.dumps(ruled))
                base["source"] = "rules"
            except WhitelistError:
                spec = None

    if spec is None:
        return {**base, "status": "llm_unavailable" if llm_down else "unsupported"}

    try:
        result = execute(df, spec)
    except ExecutionError as exc:
        return {**base, "status": "execution_error", "error": str(exc),
                "operation": spec.model_dump()}

    answer = (fallback_answer(lang, result) if base["source"] == "rules"
              else format_answer(question, lang, result))
    return {**base, "status": "ok", "operation": spec.model_dump(),
            "result": result.model_dump(), "answer": answer}