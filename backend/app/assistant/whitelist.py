"""Liste blanche : seul point d'entrée pour transformer une sortie du LLM en opération."""
import json
import re

from pydantic import TypeAdapter, ValidationError

from app.schemas.assistant import AssistantOperation

ALLOWED_OPERATIONS = ("mean", "sum", "min", "max", "median", "count",
                      "top_n", "trend", "compare", "distinct","correlation", "missing")

_adapter = TypeAdapter(AssistantOperation)
_MAX_RAW = 4_000


class WhitelistError(ValueError):
    """Sortie du LLM refusée (message sûr, affichable)."""


def _extract_json(raw: str) -> str:
    """Isole le premier objet JSON, même entouré de texte ou de ```json```."""
    raw = raw.strip()
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", raw, re.S)
    if fenced:
        return fenced.group(1)
    start, end = raw.find("{"), raw.rfind("}")
    if start == -1 or end <= start:
        raise WhitelistError("La réponse du modèle ne contient pas de JSON.")
    return raw[start : end + 1]


def parse_operation(raw: str):
    """Texte du LLM -> opération validée. Lève WhitelistError sinon."""
    if len(raw) > _MAX_RAW:
        raise WhitelistError("Réponse du modèle trop longue.")
    try:
        data = json.loads(_extract_json(raw))
    except json.JSONDecodeError:
        raise WhitelistError("JSON invalide.") from None
    if not isinstance(data, dict):
        raise WhitelistError("Le JSON doit être un objet.")

    op = data.get("operation")
    if op not in ALLOWED_OPERATIONS:
        raise WhitelistError(f"Opération non autorisée : {str(op)[:40]!r}.")
    try:
        return _adapter.validate_python(data)
    except ValidationError as exc:
        first = exc.errors()[0]
        loc = ".".join(str(x) for x in first["loc"])
        raise WhitelistError(f"Paramètre invalide ({loc}) : {first['msg']}") from None