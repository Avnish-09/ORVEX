from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.auth import AuthenticatedUser
from app.core.config import Settings, get_settings
from app.core.supabase_rest import select_rows
from app.intelligence.esco import occupation_profile, search_occupations
from app.intelligence.nqr import qualification_references_for_role
from app.intelligence.taxonomy import search_taxonomy
from app.schemas.probability import ProbabilityKind, ProbabilityResult

router = APIRouter(prefix="/api/v1")


@router.get("/taxonomy/{kind}")
def profile_taxonomy(
    kind: str,
    query: str = Query(default="", max_length=80),
    limit: int = Query(default=12, ge=1, le=30),
) -> dict:
    """Search deterministic, shared profile vocabularies; unknown values are never promoted."""
    return search_taxonomy(kind, query, limit)


def group_evidence(rows: list[dict]) -> dict[str, list[dict]]:
    grouped: dict[str, list[dict]] = {
        "self_reported": [], "assessment_verified": [], "evidence_backed": []
    }
    for row in rows:
        category = row.get("evidence_type")
        if category in grouped:
            grouped[category].append(row)
    return grouped


@router.get("/config")
def public_config(settings: Annotated[Settings, Depends(get_settings)]) -> dict[str, str]:
    """Return configurable locale defaults without exposing private settings."""
    return {"default_country": settings.default_country, "default_currency": settings.default_currency}


@router.get("/careers")
async def career_discovery(
    query: str = Query(min_length=2, max_length=100),
    limit: int = Query(default=10, ge=1, le=20),
) -> dict:
    """Search the official ESCO occupation taxonomy for public career exploration."""
    return {"items": await search_occupations(query, limit), "taxonomy": "ESCO", "version": "v1.2.0"}


@router.get("/careers/profile")
async def career_profile(
    settings: Annotated[Settings, Depends(get_settings)],
    uri: str = Query(min_length=40, max_length=180),
    country_code: str | None = Query(default=None, min_length=2, max_length=2, pattern="^[A-Za-z]{2}$"),
) -> dict:
    """Open an ESCO role and add current, source-linked country references."""
    profile = await occupation_profile(uri)
    country = (country_code or settings.default_country).upper()
    profile["country_code"] = country
    profile["india_qualification_sources"] = qualification_references_for_role(profile["label"], country)
    return profile


@router.get("/career-twin")
async def career_twin(
    user: AuthenticatedUser,
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict:
    """Return the authenticated student's own evidence through Supabase RLS."""
    rows = await select_rows(settings, user["_access_token"], "orvex_evidence", {
        "select": "id,skill_code,skill_taxonomy_id,custom_unverified,evidence_type,source_kind,source_id,confidence,description,occurred_at,created_at",
        "order": "created_at.desc",
        "limit": "100",
    })
    return {"user_id": user["id"], "evidence": group_evidence(rows)}


@router.get("/opportunities")
async def opportunities(
    user: AuthenticatedUser,
    settings: Annotated[Settings, Depends(get_settings)],
    country_code: str | None = Query(default=None, min_length=2, max_length=2, pattern="^[A-Za-z]{2}$"),
    opportunity_type: str | None = Query(default=None, min_length=2, max_length=40, pattern="^[a-zA-Z_-]{2,40}$"),
    limit: int = Query(default=30, ge=1, le=100),
) -> dict:
    """Return sourced, verified opportunities visible through the caller's JWT/RLS."""
    filters = {"verified_at": "not.is.null"}
    country = (country_code or settings.default_country).upper()
    filters["or"] = f"(country_code.eq.{country},remote_accessible_countries.cs.{{{country}}})"
    if opportunity_type:
        filters["opportunity_type"] = f"eq.{opportunity_type}"
    rows = await select_rows(settings, user["_access_token"], "orvex_opportunities", {
        "select": "id,title,organization,opportunity_type,country_code,currency_code,location,remote_accessible_countries,eligibility,compensation,source_name,source_url,verified_at,closes_at",
        **filters,
        "order": "closes_at.asc.nullslast",
        "limit": str(limit),
    })
    return {"user_id": user["id"], "items": rows, "source_status": "verified_sources" if rows else "no_verified_results", "next_cursor": None}


@router.get("/decision-duel/offer-timeline", response_model=ProbabilityResult)
def offer_timeline(user: AuthenticatedUser) -> ProbabilityResult:
    """Hold the graph's empty state until calibrated outcomes or sourced scenarios exist."""
    del user
    return ProbabilityResult(
        kind=ProbabilityKind.insufficient,
        missing=["A verified student profile, application outcomes, and validated prediction data."],
    )
