from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.auth import AuthenticatedUser
from app.core.config import Settings, get_settings
from app.core.supabase_rest import select_public_rows, select_rows
from app.intelligence.career_catalog import CAREER_BY_ID, CAREERS, CATALOG_VERSION, SOURCES, search_career_records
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
    settings: Annotated[Settings, Depends(get_settings)],
    query: str = Query(min_length=2, max_length=100),
    limit: int = Query(default=10, ge=1, le=20),
    country_code: str | None = Query(default=None, min_length=2, max_length=2, pattern="^[A-Za-z]{2}$"),
) -> dict:
    """Search the first-party career catalog; India discovery does not depend on ESCO."""
    country = (country_code or settings.default_country).upper()
    try:
        rows = await select_public_rows(settings, "orvex_career_catalog", {
            "select": "id,country_code,name,sector,family,aliases,summary,skills_to_explore",
            "country_code": f"eq.{country}", "is_active": "eq.true", "limit": "300",
        })
    except HTTPException:
        # Keep the curated catalog available during local development or database outages.
        rows = [row for row in CAREERS if row["country_code"] == country]
    results = search_career_records(rows, query, limit, country)
    items = [{
        "label": row["name"], "uri": row["id"], "description": row["summary"],
        "source": "ORVEX India Career Catalog", "source_url": SOURCES["ncs_career_info"]["url"],
        "sector": row["sector"], "family": row["family"],
    } for row in results]
    return {"items": items, "taxonomy": "ORVEX Career Catalog", "version": CATALOG_VERSION, "country_code": country}


@router.get("/careers/profile")
async def career_profile(
    settings: Annotated[Settings, Depends(get_settings)],
    uri: str = Query(min_length=2, max_length=180),
    country_code: str | None = Query(default=None, min_length=2, max_length=2, pattern="^[A-Za-z]{2}$"),
) -> dict:
    """Open an ORVEX career record, retaining ESCO URI support for explicit references."""
    country = (country_code or settings.default_country).upper()
    if uri.startswith(("http://data.europa.eu/esco/occupation/", "https://data.europa.eu/esco/occupation/")):
        profile = await occupation_profile(uri)
        profile["country_code"] = country
        profile["india_qualification_sources"] = qualification_references_for_role(profile["label"], country)
        return profile
    try:
        records = await select_public_rows(settings, "orvex_career_catalog", {
            "select": "id,country_code,name,sector,family,aliases,summary,skills_to_explore,education_routes,adjacent_directions,regulatory_note,source_ids,data_basis,catalog_version,reviewed_at",
            "id": f"eq.{uri}", "country_code": f"eq.{country}", "is_active": "eq.true", "limit": "1",
        })
    except HTTPException:
        local = CAREER_BY_ID.get(uri)
        records = [local] if local and local["country_code"] == country else []
    if not records:
        raise HTTPException(status_code=404, detail="That role is not in the ORVEX career catalog yet.")
    role = records[0]
    if role.get("source_ids"):
        try:
            source_refs = await select_public_rows(settings, "orvex_career_sources", {
                "select": "source_id,title,publisher,url,supports,accessed_at",
                "source_id": f"in.({','.join(role['source_ids'])})", "is_active": "eq.true",
            })
        except HTTPException:
            source_refs = [ref for ref in SOURCES.values() if ref.get("id") in role["source_ids"]]
    else:
        source_refs = role.get("source_refs") or []
    source_refs = [{**ref, "id": ref.get("id") or ref.get("source_id")} for ref in source_refs]
    skill_labels = {entry["id"]: entry["name"] for entry in search_taxonomy("skill", limit=80)["items"]}
    focus = role.get("skills_to_explore") or []
    nqr = qualification_references_for_role(role["name"], country)
    return {
        "label": role["name"], "uri": role["id"], "description": role["summary"],
        "source_url": SOURCES["ncs_career_info"]["url"], "source": "ORVEX India Career Catalog",
        "essential_skills": [{"uri": skill, "label": skill_labels.get(skill, skill.replace("-", " ").title()), "kind": "ORVEX exploration focus"} for skill in focus],
        "optional_skills": [], "skills_to_explore": [skill_labels.get(skill, skill.replace("-", " ").title()) for skill in focus],
        "education_routes": role.get("education_routes") or [], "adjacent_directions": role.get("adjacent_directions") or [],
        "regulatory_note": role.get("regulatory_note"), "data_basis": role.get("data_basis"),
        "source_refs": source_refs, "reviewed_at": role.get("reviewed_at"),
        "taxonomy_version": role.get("catalog_version") or CATALOG_VERSION,
        "country_code": country, "india_qualification_sources": nqr,
    }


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
