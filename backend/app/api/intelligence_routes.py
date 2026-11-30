from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app.core.auth import AuthenticatedUser
from app.core.config import Settings, get_settings
from app.core.supabase_rest import post_rpc, select_rows
from app.intelligence.assessments import (
    QUESTION_BANK,
    answers_match_question_bank,
    public_assessment,
)

router = APIRouter(prefix="/api/v1", tags=["intelligence"])


class AssessmentSubmission(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answers: dict[str, str] = Field(min_length=3, max_length=3)


@router.get("/assessments/catalog")
def assessment_catalog() -> dict:
    return {"items": [{"skill_code": key, "title": title, "question_count": len(questions), "version": "m4-v1"}
                       for key, (title, questions) in QUESTION_BANK.items()]}


@router.get("/assessments/{skill_code}/questions")
def assessment_questions(skill_code: str, user: AuthenticatedUser) -> dict:
    del user
    assessment = public_assessment(skill_code)
    if assessment is None:
        raise HTTPException(status_code=404, detail="No assessment is available for that skill yet.")
    return assessment


@router.post("/assessments/{skill_code}/submit")
async def submit_assessment(
    skill_code: str,
    body: AssessmentSubmission,
    user: AuthenticatedUser,
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict:
    if not answers_match_question_bank(skill_code, body.answers):
        raise HTTPException(status_code=422, detail="Complete this assessment with valid answer choices.")
    result = await post_rpc(settings, user["_access_token"], "submit_orvex_assessment", {
        "p_skill_code": skill_code,
        "p_answers": body.answers,
    })
    return {"result": result, "feedback": "Review the questions you missed and practice before your next attempt."}


@router.get("/assessments/history")
async def assessment_history(
    user: AuthenticatedUser,
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict:
    records = await select_rows(settings, user["_access_token"], "orvex_assessments", {
        "select": "id,skill_code,assessment_version,correct_answers,question_count,score_percent,passed,created_at",
        "order": "created_at.desc",
        "limit": "100",
    })
    return {"items": records}
