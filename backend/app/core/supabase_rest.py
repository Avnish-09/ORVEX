import httpx
from fastapi import HTTPException

from app.core.config import Settings


async def select_rows(
    settings: Settings,
    access_token: str,
    table: str,
    params: dict[str, str],
) -> list[dict]:
    if not settings.supabase_url or not settings.supabase_publishable_key:
        raise HTTPException(status_code=503, detail="Database access is not configured.")
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            response = await client.get(
                f"{settings.supabase_url.rstrip('/')}/rest/v1/{table}",
                params=params,
                headers={
                    "apikey": settings.supabase_publishable_key,
                    "Authorization": f"Bearer {access_token}",
                },
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail="Database access is temporarily unavailable.") from exc
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail="The requested workspace data could not be loaded.")
    rows = response.json()
    if not isinstance(rows, list):
        raise HTTPException(status_code=502, detail="The database returned an unexpected response.")
    return rows


async def select_public_rows(
    settings: Settings,
    table: str,
    params: dict[str, str],
) -> list[dict]:
    """Read a deliberately public, RLS-protected catalog using the anon role."""
    if not settings.supabase_url or not settings.supabase_publishable_key:
        raise HTTPException(status_code=503, detail="Database access is not configured.")
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            response = await client.get(
                f"{settings.supabase_url.rstrip('/')}/rest/v1/{table}",
                params=params,
                headers={"apikey": settings.supabase_publishable_key},
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail="Public catalog is temporarily unavailable.") from exc
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail="The public catalog could not be loaded.")
    rows = response.json()
    if not isinstance(rows, list):
        raise HTTPException(status_code=502, detail="The public catalog returned an unexpected response.")
    return rows


async def post_rpc(
    settings: Settings,
    access_token: str,
    function: str,
    payload: dict,
) -> dict:
    if not settings.supabase_url or not settings.supabase_publishable_key:
        raise HTTPException(status_code=503, detail="Database access is not configured.")
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            response = await client.post(
                f"{settings.supabase_url.rstrip('/')}/rest/v1/rpc/{function}",
                headers={
                    "apikey": settings.supabase_publishable_key,
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail="Database action is temporarily unavailable.") from exc
    if response.status_code >= 400:
        # The database response can contain SQL details. Do not forward it to clients.
        raise HTTPException(status_code=422, detail="The database rejected this assessment submission.")
    body = response.json()
    if not isinstance(body, dict):
        raise HTTPException(status_code=502, detail="The database returned an unexpected response.")
    return body
