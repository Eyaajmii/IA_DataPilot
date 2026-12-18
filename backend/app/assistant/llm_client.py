import httpx

from app.core.config import settings


class LLMUnavailable(RuntimeError):
    """Ollama injoignable, trop lent ou réponse inattendue."""


def chat(messages: list[dict], *, json_mode: bool = False, max_tokens: int = 400) -> str:
    payload: dict = {
        "model": settings.OLLAMA_MODEL,
        "messages": messages,
        "stream": False,
        "options": {"temperature": 0, "num_predict": max_tokens},
    }
    if json_mode:
        payload["format"] = "json"  # force une sortie JSON syntaxiquement valide
    try:
        response = httpx.post(
            f"{settings.OLLAMA_URL}/api/chat",
            json=payload,
            timeout=settings.OLLAMA_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        return str(response.json()["message"]["content"])
    except (httpx.HTTPError, KeyError, ValueError):
        raise LLMUnavailable() from None

def ping()->bool:
    try:
        return httpx.get(f"{settings.OLLAMA_URL}/api/tags", timeout=2).status_code == 200
    except httpx.HTTPError:
        return False