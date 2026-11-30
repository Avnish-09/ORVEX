from app.ai.prompts import build_career_explanation_prompt
from app.ai.schemas import CareerExplanationRequest, CareerTwinAIContext
from app.api.ai_routes import _summary_text


def test_career_explanation_prompt_includes_bounded_cross_engine_context() -> None:
    context = CareerTwinAIContext(
        career_goal="Research analyst",
        career_interests=["Climate research"],
        learning_preferences="Practice projects",
        available_weekly_hours=5,
        self_reported_skills=["Python"],
        assessment_verified_skills=["SQL"],
        evidence_backed_skills=["Data notebook"],
        assessments=["SQL: passed foundational assessment (67%)."],
        learning=["SQL joins — in_progress"],
        projects=["Research notebook — complete; saved summary: survey analysis"],
        resumes=["Research analyst — needs review; source references: 2"],
        applications=["Research internship — applied"],
    )
    request = CareerExplanationRequest(consent_to_ai=True, target_role="Research analyst")

    prompt = build_career_explanation_prompt(request, context)

    for evidence_class in ("self_reported", "assessment_verified", "evidence_backed"):
        assert evidence_class in prompt
    for area in ("assessments", "learning", "projects", "resumes", "applications"):
        assert area in prompt
    assert "Research notebook" in prompt
    assert "Climate research" in prompt
    assert "available_weekly_hours" in prompt


def test_context_summary_redacts_common_contact_details_and_stays_bounded() -> None:
    result = _summary_text("Research notes: student@example.org, call +91 98765 43210", 100)

    assert "student@example.org" not in result
    assert "98765 43210" not in result
    assert "[contact removed]" in result
    assert len(result) <= 100
