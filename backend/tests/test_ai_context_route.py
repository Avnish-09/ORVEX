from app.ai.schemas import AIUsageMetadata, CareerExplanation, CareerExplanationRequest
from app.api import ai_routes
from app.core.config import Settings


def test_consenting_assistant_uses_rls_scoped_context_without_resume_body(monkeypatch):
    records = {
        "orvex_profiles": [{
            "career_goals": [{"title": "Research analyst"}],
            "career_interests": ["Climate research"],
            "learning_preferences": {"notes": "Project practice"},
            "weekly_study_hours": 5,
            "experience_summary": "Must not be queried for assistant context",
        }],
        "orvex_evidence": [{"skill_code": "python", "evidence_type": "self_reported", "description": "Python"}],
        "orvex_assessments": [{"skill_code": "sql", "passed": True, "score_percent": 67}],
        "orvex_learning_items": [{"title": "SQL practice", "status": "in_progress", "provider": None}],
        "orvex_projects": [{"title": "Survey study", "summary": "Email alex@example.org for access", "skills": ["Python"], "status": "complete"}],
        "orvex_resume_versions": [{"title": "Research resume", "target_role": "Research analyst", "approved_at": None, "source_refs": [], "resume_content": "Must not be selected"}],
        "orvex_applications": [{"status": "applied", "opportunity_id": "opportunity-id"}],
        "orvex_opportunities": [{"id": "opportunity-id", "title": "Research intern", "organization": "Institute"}],
    }
    seen_queries = []

    async def select_rows(settings, token, table, params):
        assert token == "student-session"
        seen_queries.append((table, params["select"]))
        return records[table]

    async def claim_quota(settings, token):
        assert token == "student-session"

    async def record_usage(settings, token, usage):
        assert token == "student-session"

    async def gather_inline(*awaitables):
        return [await item for item in awaitables]

    class FakeService:
        context = None

        async def generate(self, user_id, request, context, quota_claimed):
            self.context = context
            assert user_id == "student-id"
            assert quota_claimed is True
            return CareerExplanation(
                relevance="This role connects to your stated research interest.",
                existing_strengths=["Python (self-reported)"],
                skill_gaps_to_explore=["Review the role's source requirements"],
                first_steps=["Review your project evidence"],
                caveats=["This is exploratory guidance."],
            ), AIUsageMetadata(provider="gemini", model="test-free-model", latency_ms=1)

    monkeypatch.setattr(ai_routes, "select_rows", select_rows)
    monkeypatch.setattr(ai_routes, "claim_quota", claim_quota)
    monkeypatch.setattr(ai_routes, "record_usage", record_usage)
    monkeypatch.setattr(ai_routes.asyncio, "gather", gather_inline)
    service = FakeService()

    pending = ai_routes.career_explanation(
        CareerExplanationRequest(consent_to_ai=True, target_role="Research analyst"),
        {"id": "student-id", "_access_token": "student-session"},
        service,
        Settings(),
    )
    try:
        pending.send(None)
    except StopIteration as result:
        response = result.value
    finally:
        pending.close()

    assert service.context.career_interests == ["Climate research"]
    assert service.context.projects[0].find("[contact removed]") >= 0
    assert "alex@example.org" not in str(service.context.model_dump())
    assert "experience_summary" not in dict(seen_queries)["orvex_profiles"]
    assert "resume_content" not in dict(seen_queries)["orvex_resume_versions"]
    assert "Research resume" in service.context.resumes[0]
    assert "applications and linked opportunities" in response.context_used
