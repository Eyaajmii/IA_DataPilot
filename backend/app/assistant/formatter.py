import re

from app.assistant.llm_client import LLMUnavailable, chat
from app.assistant.prompts import build_answer_messages
from app.schemas.assistant import OperationResult

_ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩٫٬", "0123456789.,")
_FR = {"le", "la", "les", "des", "du", "de", "quel", "quelle", "quels", "quelles", "combien",
       "est", "sont", "par", "moyenne", "nombre", "plus", "et", "pour", "dans", "une", "un"}
_EN = {"the", "what", "which", "how", "many", "much", "is", "are", "by", "average", "number",
       "top", "per", "of", "and", "for", "in", "a", "an", "highest", "lowest"}


def detect_language(text: str) -> str:
    if re.search(r"[\u0600-\u06FF]", text):
        return "ar"
    words = set(re.findall(r"[a-zàâçéèêëîïôûùüÿ']+", text.lower()))
    return "en" if len(words & _EN) > len(words & _FR) else "fr"


def _to_float(token: str) -> float | None:
    token = re.sub(r"[\s\u202f\u00a0]", "", token.translate(_ARABIC_DIGITS))
    if "," in token and "." in token:
        token = token.replace(",", "")
    elif "," in token:
        token = token.replace(",", ".")
    try:
        return float(token)
    except ValueError:
        return None


def _numbers_in(text: str) -> list[float]:
    tokens = re.findall(r"\d[\d\s\u202f\u00a0.,]*\d|\d", text.translate(_ARABIC_DIGITS))
    return [v for v in (_to_float(t) for t in tokens) if v is not None]


def numbers_are_grounded(answer: str, question: str, result: OperationResult) -> bool:
    """Tout nombre de la phrase doit provenir du résultat, de la question, ou du nombre de lignes."""
    allowed = {float(len(result.rows))}
    for row in result.rows:
        for v in row:
            if isinstance(v, (int, float)) and not isinstance(v, bool):
                allowed.add(float(v))
            else:
                allowed.update(_numbers_in(str(v)))
    allowed.update(_numbers_in(question))
    for n in _numbers_in(answer):
        if not any(abs(n - a) <= max(0.01, abs(a) * 0.005) for a in allowed):
            return False
    return True


_HEAD = {"fr": "Résultat", "en": "Result", "ar": "النتيجة"}
_ROWS = {"fr": "lignes au total", "en": "rows in total", "ar": "صفوف في المجموع"}


def fallback_answer(lang: str, result: OperationResult) -> str:
    """Phrase déterministe, utilisée si le LLM est indisponible ou se trompe."""
    if not result.rows:
        return {"fr": "Aucun résultat.", "en": "No result.", "ar": "لا توجد نتيجة."}[lang]
    if len(result.rows) == 1 and len(result.columns) == 1:
        return f"{result.columns[0]} : {result.rows[0][0]}"
    shown = result.rows[:5]
    if len(result.columns) == 2:
        body = " ; ".join(f"{r[0]} → {r[1]}" for r in shown)
    else:
        body = " ; ".join(" / ".join(str(v) for v in r[:3]) for r in shown)
    tail = f" ({len(result.rows)} {_ROWS[lang]})" if len(result.rows) > 5 else ""
    return f"{_HEAD[lang]} : {body}{tail}"


def format_answer(question: str, lang: str, result: OperationResult) -> str:
    if not result.rows:
        return fallback_answer(lang, result)
    try:
        text = chat(build_answer_messages(question, lang, result), max_tokens=200).strip()
    except LLMUnavailable:
        return fallback_answer(lang, result)
    if not text or not numbers_are_grounded(text, question, result):
        return fallback_answer(lang, result)
    return text