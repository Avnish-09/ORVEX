import asyncio
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.auth import AuthenticatedUser
from app.core.config import Settings, get_settings
from app.core.supabase_rest import select_rows
from app.intelligence.project_mentor import recommend_projects

router = APIRouter(prefix="/api/v1", tags=["project intelligence"])


async def load_project_context(settings: Settings, access_token: str) -> tuple[dict, list[dict], list[dict], list[dict]]:
    profile_rows, evidence, projects, learning = await asyncio.gather(
        select_rows(settings, access_token, "orvex_profiles", {
            "select": "target_role_id,career_goals,career_interest_ids,preferred_industry_ids,degree_id,education_level,study_year_id,institution,weekly_study_hours,learning_preferences",
            "limit": "1",
        }),
        select_rows(settings, access_token, "orvex_evidence", {
            "select": "skill_code,skill_taxonomy_id,custom_unverified,evidence_type,proficiency_level",
            "order": "created_at.desc", "limit": "300",
        }),
        select_rows(settings, access_token, "orvex_projects", {
            "select": "project_recommendation_id,title,status,skills,skill_taxonomy_ids",
            "order": "created_at.desc", "limit": "200",
        }),
        select_rows(settings, access_token, "orvex_roadmap_items", {
            "select": "skill_code,status", "order": "created_at.desc", "limit": "200",
        }),
    )
    return (profile_rows[0] if profile_rows else {}), evidence, projects, learning


def build_student_recommendations(profile: dict, evidence: list[dict], projects: list[dict], learning: list[dict]) -> dict:
    return recommend_projects(profile, evidence, projects, learning)


@router.get("/project-mentor/recommendations")
async def project_recommendations(
    user: AuthenticatedUser,
    settings: Annotated[Settings, Depends(get_settings)],
    compare_limit: Annotated[int, Query(ge=1, le=30)] = 30,
) -> dict:
    profile, evidence, projects, learning = await load_project_context(settings, user["_access_token"])
    result = build_student_recommendations(profile, evidence, projects, learning)
    result["comparison_catalog"] = result["comparison_catalog"][:compare_limit]
    return result


def find_recommendation(result: dict, recommendation_id: str) -> dict:
    for item in result["comparison_catalog"]:
        if item["id"] == recommendation_id:
            return item
    raise HTTPException(status_code=404, detail="Project recommendation is no longer available. Refresh and try again.")
