import re

_DIGITS = re.compile(r"\b(\d{1,2})\b")
_GROUP = re.compile(r"\b(par|by|per)\b|حسب")


def _mentioned(q: str, columns: list[dict]) -> list[dict]:
    return [c for c in columns
            if re.search(rf"(?<!\w){re.escape(c['name'].lower())}(?!\w)", q)]


def rules_operation(question: str, columns: list[dict]) -> dict | None:
    q = question.lower()
    found = _mentioned(q, columns)
    num = [c["name"] for c in found if c.get("kind") == "numeric"]
    cat = [c["name"] for c in found if c.get("kind") == "categorical"]
    date = next((c["name"] for c in columns if c.get("kind") == "temporal"), None)
    group = {"group_by": cat[0]} if cat and _GROUP.search(q) else {}

    if re.search(r"corr[ée]l|correlation|ارتباط", q):
        return ({"operation": "correlation", "column": num[0], "column_b": num[1]}
                if len(num) >= 2 else None)
    if re.search(r"manquant|missing|vides?|مفقود", q):
        return {"operation": "missing", **({"column": found[0]["name"]} if found else {})}
    if re.search(r"[ée]volution|trend|par mois|per month|monthly|mensuel|تطور", q) and date:
        op = {"operation": "trend", "date_column": date, "frequency": "month"}
        return {**op, "column": num[0], "aggregation": "sum"} if num else op
    if re.search(r"fr[ée]quent|r[ée]partition|distribution", q) and cat:
        return {"operation": "count", "group_by": cat[0]}
    if re.search(r"distinct|uniques?", q) and found:
        return {"operation": "distinct", "column": found[0]["name"]}
    if num:
        if re.search(r"\btop\b|plus grand|plus haut|highest|largest|meilleur", q):
            m = _DIGITS.search(q)
            return {"operation": "top_n", "column": num[0], "n": min(50, int(m.group(1))) if m else 5}
        for pattern, op in (
            (r"moyenne|average|\bmean\b|متوسط", "mean"),
            (r"somme|total|\bsum\b|مجموع", "sum"),
            (r"m[ée]diane|median|وسيط", "median"),
            (r"minimum|\bmin\b|plus petit|lowest", "min"),
            (r"maximum|\bmax\b", "max"),
        ):
            if re.search(pattern, q):
                return {"operation": op, "column": num[0], **group}
    if re.search(r"combien|nombre|how many|number of|\bcount\b|كم", q):
        return {"operation": "count", **group}
    return None