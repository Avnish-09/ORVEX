import asyncio
import logging
import re
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from app.ai.errors import AIServiceError
from app.ai.schemas import (
    CareerExplanationRequest,
    CareerExplanationResponse,
    CareerTwinAIContext,
    ProjectMentorRequest,
    ProjectMentorResponse,
    ResumeBulletRequest,
)
from app.ai.service import AIOrchestrator, get_ai_orchestrator
from app.api.project_routes import (
    build_student_recommendations,
    find_recommendation,
    load_project_context,
)
from app.core.auth import AuthenticatedUser
from app.core.config import Settings, get_settings
from app.core.supabase_rest import post_rpc, select_public_rows, select_rows
from app.intelligence.career_catalog import resolve_career

router = APIRouter(prefix="/api/v1/ai", tags=["AI intelligence"])
logger = logging.getLogger("orvex.ai")


def _summary_text(value: object, limit: int) -> str:
    """Bound user-record text and redact common email and phone formats."""
    text = str(value or "")[:limit]
    text = re.sub(r"\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b", "[contact removed]", text)
    return re.sub(r"(?<!\w)\+?[\d(][\d\s().-]{7,}\d(?!\w)", "[number removed]", text).strip()


def orchestrator_dependency(settings: Annotated[Settings, Depends(get_settings)]) -> AIOrchestrator:
    return get_ai_orchestrator(settings)


AIService = Annotated[AIOrchestrator, Depends(orchestrator_dependency)]


async def claim_quota(settings: Settings, access_token: str) -> None:
    limits = await post_rpc(settings, access_token, "claim_orvex_ai_request", {
        "p_user_limit": settings.ai_daily_user_limit,
        "p_global_limit": settings.ai_daily_global_limit,
    })
    if not limits.get("allowed"):
        scope = limits.get("scope")
        message = "Your daily AI request limit has been reached." if scope == "user" else "ORVEX's daily AI capacity has been reached."
        raise HTTPException(status_code=429, detail={"code": "quota_exhausted", "message": message})


async def record_usage(settings: Settings, access_token: str, usage) -> None:
    try:
        await post_rpc(settings, access_token, "record_orvex_ai_usage", {
            "p_provider": usage.provider,
            "p_model": usage.model,
            "p_input_tokens": usage.input_tokens,
            "p_output_tokens": usage.output_tokens,
            "p_latency_ms": usage.latency_ms,
            "p_cached": usage.cached,
        })
    except HTTPException:
        logger.warning("ai_usage_metadata_persist_failed")


@router.get("/status")
def provider_status(user: AuthenticatedUser, service: AIService) -> dict:
    """Expose safe provider configuration status without keys or live-call claims."""
    del user
    return {"providers": service.provider_status(), "status": "configured_only_not_live_verified"}


@router.get("/models/{provider}")
async def discover_provider_models(provider: str, user: AuthenticatedUser, service: AIService) -> dict:
    """Return a live provider model catalog without exposing API credentials."""
    del user
    try:
        models = await service.discover_models(provider)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc
    return {"provider": provider, "models": models, "status": "live_catalog_unverified_generation"}


@router.post("/career-explanation", response_model=CareerExplanationResponse)
async def career_explanation(
    body: CareerExplanationRequest,
    user: AuthenticatedUser,
    service: AIService,
    settings: Annotated[Settings, Depends(get_settings)],
) -> CareerExplanationResponse:
    """Return a user-consented explanation using bounded RLS-scoped Career Twin summaries."""
    try:
        catalog_role = resolve_career(body.target_role, settings.default_country)
        if catalog_role is None:
            raise HTTPException(status_code=422, detail={
                "code": "career_not_in_catalog",
                "message": "Choose a role from the ORVEX career catalog so guidance can use its India-first role context.",
            })
        try:
            catalog_rows = await select_public_rows(settings, "orvex_career_catalog", {
                "select": "id,name,summary,skills_to_explore,education_routes,adjacent_directions,source_ids",
                "id": f"eq.{catalog_role['id']}",
                "country_code": f"eq.{settings.default_country.upper()}",
                "is_active": "eq.true",
                "limit": "1",
            })
        except HTTPException:
            catalog_rows = []
        catalog_role = catalog_rows[0] if catalog_rows else catalog_role
        profile_rows, evidence_rows, assessment_rows, learning_rows, project_rows, resume_rows, application_rows = await asyncio.gather(
            select_rows(settings, user["_access_token"], "orvex_profiles", {
                "select": "career_goals,career_interests,learning_preferences,weekly_study_hours", "limit": "1",
            }),
            select_rows(settings, user["_access_token"], "orvex_evidence", {
                "select": "skill_code,skill_taxonomy_id,custom_unverified,evidence_type,description",
                "order": "created_at.desc",
                "limit": "100",
            }),
            select_rows(settings, user["_access_token"], "orvex_assessments", {
                "select": "skill_code,passed,score_percent", "order": "created_at.desc", "limit": "8",
            }),
            select_rows(settings, user["_access_token"], "orvex_learning_items", {
                "select": "title,status,provider", "order": "created_at.desc", "limit": "8",
            }),
            select_rows(settings, user["_access_token"], "orvex_projects", {
                "select": "title,summary,skills,status", "order": "created_at.desc", "limit": "8",
            }),
            select_rows(settings, user["_access_token"], "orvex_resume_versions", {
                "select": "title,target_role,approved_at,source_refs", "order": "updated_at.desc", "limit": "5",
            }),
            select_rows(settings, user["_access_token"], "orvex_applications", {
                "select": "status,opportunity_id", "order": "updated_at.desc", "limit": "8",
            }),
        )
        goals = profile_rows[0].get("career_goals") if profile_rows else None
        goal = next((item.get("title") for item in goals if isinstance(item, dict) and item.get("title")), None) if isinstance(goals, list) else None
        profile = profile_rows[0] if profile_rows else {}
        interests = profile.get("career_interests") if isinstance(profile.get("career_interests"), list) else []
        learning_preferences = profile.get("learning_preferences")
        learning_preference_note = learning_preferences.get("notes") if isinstance(learning_preferences, dict) else None
        skills = {"self_reported": [], "assessment_verified": [], "evidence_backed": []}
        for row in evidence_rows:
            category = row.get("evidence_type")
            title = _summary_text(row.get("description") or row.get("skill_taxonomy_id") or row.get("skill_code") or "", 40)
            if row.get("custom_unverified") is True:
                title = _summary_text(f"{title} (custom and unverified; do not treat as confirmed skill)", 100)
            if category in skills and title and len(skills[category]) < 6 and title not in skills[category]:
                skills[category].append(title)
        opportunity_ids = list(dict.fromkeys(
            str(row.get("opportunity_id")) for row in application_rows if row.get("opportunity_id")
        ))
        opportunity_rows = await select_rows(settings, user["_access_token"], "orvex_opportunities", {
            "select": "id,title,organization",
            "id": f"in.({','.join(opportunity_ids)})" if opportunity_ids else "eq.00000000-0000-0000-0000-000000000000",
            "limit": "8",
        }) if opportunity_ids else []
        opportunity_by_id = {str(row.get("id")): row for row in opportunity_rows}
        assessments = [
            _summary_text(f"{str(row.get('skill_code', 'skill'))[:40]}: {'passed' if row.get('passed') is True else 'not passed'} foundational assessment ({row.get('score_percent')}%).", 100)
            for row in assessment_rows[:4]
        ]
        learning = [
            _summary_text(f"{str(row.get('title', 'Learning step'))[:65]} — {str(row.get('status', 'status unknown'))[:20]}", 180)
            for row in learning_rows[:4]
        ]
        projects = [
            _summary_text(f"{str(row.get('title', 'Project'))[:50]} — {str(row.get('status', 'status unknown'))[:16]}; saved summary: {str(row.get('summary') or 'none')[:40]}", 180)
            for row in project_rows[:4]
        ]
        resumes = [
            _summary_text(f"{str(row.get('title', 'Resume'))[:40]} for {str(row.get('target_role') or 'no target role')[:35]} — {'approved' if row.get('approved_at') else 'needs review'}; source references: {len(row.get('source_refs') or []) if isinstance(row.get('source_refs'), list) else 0}", 180)
            for row in resume_rows[:3]
        ]
        applications = []
        for row in application_rows[:4]:
            opportunity = opportunity_by_id.get(str(row.get("opportunity_id")), {})
            title = str(opportunity.get("title") or "Saved opportunity")[:60]
            status = str(row.get("status") or "status unknown")[:20]
            applications.append(_summary_text(f"{title} — {status}", 180))
        context = CareerTwinAIContext(
            career_goal=str(goal)[:100] if goal else None,
            career_interests=[_summary_text(item, 40) for item in interests[:4] if str(item).strip()],
            learning_preferences=_summary_text(learning_preference_note, 100) if learning_preference_note else None,
            available_weekly_hours=profile.get("weekly_study_hours") if isinstance(profile.get("weekly_study_hours"), int) else None,
            self_reported_skills=skills["self_reported"],
            assessment_verified_skills=skills["assessment_verified"],
            evidence_backed_skills=skills["evidence_backed"],
            assessments=assessments,
            learning=learning,
            projects=projects,
            resumes=resumes,
            applications=applications,
            career_catalog_context=[
                _summary_text(f"ORVEX role summary for {catalog_role['name']}: {catalog_role['summary']}", 180),
                _summary_text("Skill topics to explore, not mandatory requirements: " + ", ".join(catalog_role.get("skills_to_explore") or []), 180),
                _summary_text("Example education routes and adjacent directions vary by employer and regulator; verify from source records before treating as eligibility rules.", 180),
            ],
        )
        await claim_quota(settings, user["_access_token"])
        explanation, usage = await service.generate(
            str(user["id"]), body.model_copy(update={"target_role": catalog_role["name"]}), context, quota_claimed=True,
        )
    except AIServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc
    await record_usage(settings, user["_access_token"], usage)
    return CareerExplanationResponse(
        explanation=explanation,
        usage=usage,
        context_used=[
            label for condition, label in (
                (bool(goal or interests), "career profile"),
                (any(skills.values()), "skill evidence ledger"),
                (bool(assessment_rows), "assessment history"),
                (bool(learning_rows), "learning roadmap"),
                (bool(project_rows), "project portfolio"),
                (bool(resume_rows), "resume status"),
                (bool(application_rows), "applications and linked opportunities"),
                (bool(context.career_catalog_context), "ORVEX India career catalog"),
            ) if condition
        ],
    )


@router.post("/resume-bullet")
async def improve_resume_bullet(
    body: ResumeBulletRequest,
    user: AuthenticatedUser,
    service: AIService,
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict:
    """Improve one explicitly selected, completed project bullet using only its RLS-owned record."""
    try:
        project_rows = await select_rows(settings, user["_access_token"], "orvex_projects", {
            "select": "id,title,summary,skills,status",
            "id": f"eq.{body.project_id}",
            "limit": "1",
        })
        if not project_rows:
            raise HTTPException(status_code=404, detail="Project record was not found in your workspace.")
        project = project_rows[0]
        if project.get("status") not in {"complete", "demonstrated"}:
            raise HTTPException(status_code=422, detail="Only completed or demonstrated project records can be used in resume assistance.")
        await claim_quota(settings, user["_access_token"])
        improvement, usage = await service.improve_resume_bullet(str(user["id"]), body, project, quota_claimed=True)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc
    await record_usage(settings, user["_access_token"], usage)
    return {
        "improvement": improvement,
        "usage": usage,
        "source_project_id": str(body.project_id),
        "disclaimer": "Review this wording against the source project before adding it to a resume.",
    }


@router.post("/project-mentor", response_model=ProjectMentorResponse)
async def project_mentor_guidance(
    body: ProjectMentorRequest,
    user: AuthenticatedUser,
    service: AIService,
    settings: Annotated[Settings, Depends(get_settings)],
) -> ProjectMentorResponse:
    """Create optional consent-gated implementation advice for a deterministic saved-context match."""
    try:
        profile, evidence, projects, learning = await load_project_context(settings, user["_access_token"])
        result = build_student_recommendations(profile, evidence, projects, learning)
        recommendation = find_recommendation(result, body.recommendation_id)
        verified = recommendation["possessed_skills"]
        context = {
            "target_role": (result.get("target_role") or {}).get("name"),
            "education_level": profile.get("education_level"),
            "study_year_id": profile.get("study_year_id"),
            "weekly_hours": profile.get("weekly_study_hours"),
            "verified_skills": [{"id": item["id"], "name": item["name"], "evidence_type": item["evidence_type"]} for item in verified],
            "self_reported_skills": recommendation["declared_unverified_skills"],
            "learning_progress": result["learning_progress"],
        }
        await claim_quota(settings, user["_access_token"])
        guidance, usage = await service.generate_project_mentor(str(user["id"]), body, recommendation, context, quota_claimed=True)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc
    await record_usage(settings, user["_access_token"], usage)
    return ProjectMentorResponse(
        recommendation_id=recommendation["id"],
        guidance=guidance,
        usage=usage,
        disclaimer="AI planning guidance is optional and does not verify skills, predict hiring outcomes, or change the deterministic recommendation.",
    )
