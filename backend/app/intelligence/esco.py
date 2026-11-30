from typing import Any

import httpx
from fastapi import HTTPException

ESCO_SEARCH_URL = "https://ec.europa.eu/esco/api/search"
ESCO_VERSION = "v1.2.0"
ESCO_RESOURCE_URL = "https://ec.europa.eu/esco/api/resource/occupation"


def _first_text(item: dict[str, Any], *keys: str) -> str | None:
    for key in keys:
        value = item.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
        if isinstance(value, dict):
            localized = value.get("en") or value.get("en-US")
            if isinstance(localized, str) and localized.strip():
                return localized.strip()
    return None


def normalize_occupations(payload: Any) -> list[dict[str, str | None]]:
    """Normalize the ESCO search result while retaining its canonical source URI."""
    if isinstance(payload, list):
        records = payload
    elif isinstance(payload, dict):
        embedded = payload.get("_embedded")
        embedded = embedded if isinstance(embedded, dict) else {}
        records = (
            embedded.get("results")
            or embedded.get("occupations")
            or embedded.get("items")
            or payload.get("results")
            or payload.get("items")
            or []
        )
    else:
        records = []
    normalized = []
    for record in records:
        if not isinstance(record, dict):
            continue
        label = _first_text(record, "preferredLabel", "title", "label", "name")
        uri = _first_text(record, "uri", "conceptUri", "classId")
        links = record.get("_links") if isinstance(record.get("_links"), dict) else {}
        self_link = links.get("self") if isinstance(links.get("self"), dict) else {}
        uri = uri or _first_text(self_link, "href", "uri")
        if not label or not uri or not uri.startswith(("https://data.europa.eu/esco/", "http://data.europa.eu/esco/")):
            continue
        normalized.append({
            "label": label,
            "uri": uri,
            "description": _first_text(record, "description", "definition", "scopeNote"),
            "source": "European Commission ESCO",
            "source_url": uri,
        })
    return normalized


async def search_occupations(query: str, limit: int = 10) -> list[dict[str, str | None]]:
    query = query.strip()
    if len(query) < 2:
        return []
    candidates = [query]
    words = query.split()
    if words and not words[-1].casefold().endswith("s"):
        candidates.append(" ".join([*words[:-1], f"{words[-1]}s"]))
    try:
        async with httpx.AsyncClient(timeout=8, follow_redirects=True) as client:
            for candidate in dict.fromkeys(candidates):
                response = await client.get(ESCO_SEARCH_URL, params={
                    "text": candidate,
                    "type": "occupation",
                    "language": "en",
                    "selectedVersion": ESCO_VERSION,
                    "full": "true",
                    "isInScheme": "true",
                })
                response.raise_for_status()
                results = normalize_occupations(response.json())
                if results:
                    return results[:limit]
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(status_code=503, detail="The career classification service is temporarily unavailable.") from exc
    return []


def _relationship_items(payload: dict[str, Any], relations: tuple[str, ...], kind: str) -> list[dict[str, str]]:
    relation_keys = set(relations)
    items: list[dict[str, str]] = []
    links = payload.get("_links") if isinstance(payload.get("_links"), dict) else {}
    embedded = payload.get("_embedded") if isinstance(payload.get("_embedded"), dict) else {}
    for key, value in links.items():
        normalized_key = key.casefold().replace("_", "")
        if normalized_key not in relation_keys:
            continue
        candidates = value if isinstance(value, list) else [value]
        for item in candidates:
            if isinstance(item, dict):
                uri = _first_text(item, "uri", "href")
                title = _first_text(item, "title", "label")
                if uri and uri.startswith(("http://data.europa.eu/esco/skill/", "https://data.europa.eu/esco/skill/")):
                    items.append({"uri": uri, "label": title or "Skill label unavailable", "kind": kind})
    for key, value in embedded.items():
        normalized_key = key.casefold().replace("_", "")
        if normalized_key not in relation_keys:
            continue
        candidates = value if isinstance(value, list) else [value]
        for item in candidates:
            if isinstance(item, dict):
                uri = _first_text(item, "uri", "conceptUri")
                title = _first_text(item, "title", "preferredLabel", "label")
                if uri and uri.startswith(("http://data.europa.eu/esco/skill/", "https://data.europa.eu/esco/skill/")):
                    items.append({"uri": uri, "label": title or "Skill label unavailable", "kind": kind})
    deduped: dict[str, dict[str, str]] = {item["uri"]: item for item in items}
    return list(deduped.values())


def normalize_occupation_profile(payload: Any, uri: str) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise HTTPException(status_code=502, detail="The occupation source returned an unexpected profile.")
    links = payload.get("_links") if isinstance(payload.get("_links"), dict) else {}
    self_link = links.get("self") if isinstance(links.get("self"), dict) else {}
    title = _first_text(payload, "title", "preferredLabel", "label") or _first_text(self_link, "title")
    if not title:
        raise HTTPException(status_code=404, detail="The occupation profile was not found in the selected ESCO version.")
    essential = _relationship_items(payload, ("hasessentialskill", "relatedessentialskill", "essentialSkills".casefold()), "essential")
    optional = _relationship_items(payload, ("hasoptionalskill", "relatedoptionalskill", "optionalSkills".casefold()), "optional")
    desc_value = payload.get("description")
    if isinstance(desc_value, dict):
        description = _first_text(desc_value, "en", "en-US", "language")
    else:
        description = _first_text(payload, "description", "definition", "scopeNote")
    return {
        "label": title,
        "uri": uri,
        "description": description,
        "essential_skills": essential[:30],
        "optional_skills": optional[:30],
        "source": "European Commission ESCO",
        "source_url": uri,
        "taxonomy_version": ESCO_VERSION,
    }


async def occupation_profile(uri: str) -> dict[str, Any]:
    if len(uri) > 180 or not uri.startswith(("http://data.europa.eu/esco/occupation/", "https://data.europa.eu/esco/occupation/")):
        raise HTTPException(status_code=422, detail="Only canonical ESCO occupation URIs can be opened.")
    try:
        async with httpx.AsyncClient(timeout=8, follow_redirects=True) as client:
            response = await client.get(ESCO_RESOURCE_URL, params={"uri": uri, "selectedVersion": ESCO_VERSION, "language": "en"})
            response.raise_for_status()
            payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(status_code=503, detail="The occupation classification service is temporarily unavailable.") from exc
    return normalize_occupation_profile(payload, uri)
