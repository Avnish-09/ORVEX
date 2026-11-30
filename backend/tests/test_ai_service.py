import json

import pytest
from pydantic import SecretStr, ValidationError

from app.ai.errors import (
    BudgetRestricted,
    InvalidAIResponse,
    MissingAPIKey,
    ProviderUnavailable,
    QuotaExhausted,
    UnsupportedModel,
)
from app.ai.providers.base import ProviderResult
from app.ai.providers.groq import GroqProvider
from app.ai.schemas import (
    CareerExplanationRequest,
    CareerTwinAIContext,
    ProjectMentorGuidance,
    ProjectMentorRequest,
)
from app.ai.service import AIOrchestrator
from app.core.config import Settings


def run_without_io(coroutine):
    """Run the orchestration's immediate fake-provider path without a platform loop."""
    try:
        coroutine.send(None)
    except StopIteration as completed:
        return completed.value
    finally:
        coroutine.close()
    raise AssertionError("Fake-provider orchestration unexpectedly attempted asynchronous I/O")


class FakeProvider:
    name = "gemini"

    def __init__(self, result: str, name: str = "gemini", error: Exception | None = None):
        self.result = result
        self.name = name
        self.error = error
        self.calls = 0

    async def generate(self, system_prompt: str, user_prompt: str, max_tokens: int, response_schema=None) -> ProviderResult:
        self.calls += 1
        assert "career_goal" in user_prompt or "project" in user_prompt
        assert max_tokens > 0
        if "career_goal" in user_prompt:
            assert response_schema is not None
        if self.error:
            raise self.error
        model = "openrouter/free" if self.name == "openrouter" else "gemini-3.1-flash-lite"
        return ProviderResult(self.result, self.name, model, 23, 14, 12)


def valid_json() -> str:
    return json.dumps({
        "relevance": "This role can connect to the direction you shared.",
        "existing_strengths": ["Python (self-reported)"],
        "skill_gaps_to_explore": ["SQL fundamentals"],
        "first_steps": ["Build a small data project and record its source. "],
        "caveats": ["No external role-requirements dataset was consulted."],
    })


def make_request() -> CareerExplanationRequest:
    return CareerExplanationRequest(
        consent_to_ai=True,
        target_role="Data analyst",
    )


def make_context() -> CareerTwinAIContext:
    return CareerTwinAIContext(career_goal="Data work", self_reported_skills=["Python"])


def make_settings(**overrides) -> Settings:
    values = {
        "_env_file": None,
        "gemini_api_key": SecretStr("test-key"),
        "openrouter_api_key": None,
        "ai_cache_enabled": False,
    }
    values.update(overrides)
    return Settings(**values)


def test_structured_output_is_validated_and_usage_is_reported():
    provider = FakeProvider(valid_json())
    service = AIOrchestrator(make_settings(), [provider])
    result, usage = run_without_io(service.generate("user-1", make_request(), make_context()))

    assert result.existing_strengths == ["Python (self-reported)"]
    assert usage.model == "gemini-3.1-flash-lite"
    assert usage.input_tokens == 23


def test_invalid_provider_json_is_rejected():
    service = AIOrchestrator(make_settings(), [FakeProvider('{"relevance":"not enough"}')])

    with pytest.raises(InvalidAIResponse, match="did not match"):
        run_without_io(service.generate("user-1", make_request(), make_context()))


def test_identical_user_request_uses_scoped_cache():
    provider = FakeProvider(valid_json())
    service = AIOrchestrator(make_settings(ai_cache_enabled=True), [provider])

    run_without_io(service.generate("user-1", make_request(), make_context()))
    _, usage = run_without_io(service.generate("user-1", make_request(), make_context()))

    assert usage.cached is True
    assert provider.calls == 1


def test_user_daily_limit_blocks_extra_provider_calls():
    provider = FakeProvider(valid_json())
    service = AIOrchestrator(make_settings(ai_daily_user_limit=1), [provider])
    service.settings.ai_cache_enabled = False

    run_without_io(service.generate("user-1", make_request(), make_context()))
    with pytest.raises(QuotaExhausted):
        run_without_io(service.generate("user-1", make_request().model_copy(update={"target_role": "Product analyst"}), make_context()))
    assert provider.calls == 1


def test_free_tier_model_allowlist_rejects_unverified_model():
    settings = make_settings(gemini_primary_model="gemini-pro-paid")
    service = AIOrchestrator(settings)

    assert service.provider_status()[0]["free_model_allowed"] is False


def test_deprecated_gemini_models_are_not_eligible_for_zero_budget_routing():
    for model in ("gemini-2.5-flash", "gemini-2.5-flash-lite"):
        settings = make_settings(gemini_primary_model=model)
        service = AIOrchestrator(settings)

        assert service.provider_status()[0]["free_model_allowed"] is False


def test_missing_free_provider_fails_before_calling_external_service():
    service = AIOrchestrator(make_settings(gemini_api_key=None, openrouter_api_key=None))

    with pytest.raises(MissingAPIKey):
        run_without_io(service.generate("user-1", make_request(), make_context()))


def test_paid_budget_configuration_is_blocked():
    service = AIOrchestrator(make_settings(ai_paid_models_allowed=True))

    with pytest.raises(BudgetRestricted):
        run_without_io(service.generate("user-1", make_request(), make_context()))


def test_provider_failure_uses_only_the_configured_free_fallback():
    settings = make_settings(openrouter_api_key=SecretStr("router-key"), ai_fallback_enabled=True)
    primary = FakeProvider("", error=ProviderUnavailable("offline"))
    fallback = FakeProvider(valid_json(), name="openrouter")
    service = AIOrchestrator(settings, [primary, fallback])

    result, usage = run_without_io(service.generate("user-1", make_request(), make_context()))

    assert result.first_steps
    assert usage.provider == "openrouter"
    assert primary.calls == fallback.calls == 1


def test_auto_routing_uses_next_free_provider_after_invalid_structured_output():
    settings = make_settings(openrouter_api_key=SecretStr("router-key"), ai_fallback_enabled=True)
    malformed = FakeProvider('{"relevance":"too short"}')
    fallback = FakeProvider(valid_json(), name="openrouter")
    service = AIOrchestrator(settings, [malformed, fallback])

    result, usage = run_without_io(service.generate("user-1", make_request(), make_context()))

    assert result.first_steps
    assert usage.provider == "openrouter"
    assert malformed.calls == fallback.calls == 1


def test_manual_provider_does_not_fallback_after_invalid_structured_output():
    settings = make_settings(openrouter_api_key=SecretStr("router-key"), ai_fallback_enabled=True)
    selected = FakeProvider('{"relevance":"too short"}', name="gemini")
    fallback = FakeProvider(valid_json(), name="openrouter")
    service = AIOrchestrator(settings, [selected, fallback])
    request = make_request().model_copy(update={"provider": "gemini"})

    with pytest.raises(InvalidAIResponse):
        run_without_io(service.generate("user-1", request, make_context()))

    assert selected.calls == 1
    assert fallback.calls == 0


def test_request_requires_explicit_consent_and_bounds_skill_inputs():
    with pytest.raises(ValidationError):
        CareerExplanationRequest(consent_to_ai=False, target_role="Analyst")
    with pytest.raises(ValidationError):
        CareerTwinAIContext(self_reported_skills=["x" * 61])


def test_project_mentor_validates_structured_guidance_and_uses_selected_provider():
    payload = json.dumps({"implementation_outline":["Define a small scope", "Build the first artifact"],
                          "scope_adjustments":[], "learning_tasks":["Practice SQL"],
                          "portfolio_checklist":["Link the artifact", "Document limitations"], "uncertainties":[]})
    provider = FakeProvider(payload, name="groq")
    provider.name = "groq"
    settings = make_settings(groq_api_key=SecretStr("test-groq-key"), groq_enabled=True,
                             groq_zero_cost_confirmed=True, groq_model="openai/gpt-oss-20b")
    service = AIOrchestrator(settings, [provider])
    request = ProjectMentorRequest(consent_to_ai=True, recommendation_id="sql-campus-service-review", provider="groq")
    recommendation = {"id":"sql-campus-service-review", "title":"Campus service request analysis", "category":"build_next",
                      "required_skills":[{"id":"sql", "name":"SQL"}], "possessed_skills":[], "missing_skills":[{"id":"sql", "name":"SQL"}],
                      "learning_tasks":[], "uncertainty":[]}
    result, usage = run_without_io(service.generate_project_mentor("user-1", request, recommendation, {"verified_skills":[]}))
    assert isinstance(result, ProjectMentorGuidance)
    assert usage.provider == "groq"
    assert provider.calls == 1


def test_project_mentor_requires_explicit_consent():
    with pytest.raises(ValidationError):
        ProjectMentorRequest(consent_to_ai=False, recommendation_id="learning-evidence-journal")


def test_groq_free_plan_allows_only_reviewed_zero_cost_model():
    free_account = make_settings(
        groq_api_key=SecretStr("test-groq-key"),
        groq_enabled=True,
        groq_zero_cost_confirmed=True,
        groq_model="openai/gpt-oss-20b",
    )
    GroqProvider(free_account)._assert_safe()

    paid_model_config = free_account.model_copy(update={"groq_model": "openai/gpt-oss-120b"})
    with pytest.raises(UnsupportedModel, match="Free-plan model allowlist"):
        GroqProvider(paid_model_config)._assert_safe()


def test_groq_secret_is_not_returned_by_provider_status():
    sentinel = "test-groq-secret-must-not-leak"
    settings = make_settings(
        groq_api_key=SecretStr(sentinel),
        groq_enabled=True,
        groq_zero_cost_confirmed=True,
    )
    response_text = json.dumps(AIOrchestrator(settings).provider_status())

    assert sentinel not in response_text
    assert '"configured": true' in response_text


def test_manual_groq_selection_is_strict_and_claims_one_quota_on_failure():
    from app.ai.errors import ProviderUnavailable

    settings = make_settings(
        groq_api_key=SecretStr("test-groq-key"),
        groq_enabled=True,
        groq_zero_cost_confirmed=True,
        groq_model="openai/gpt-oss-20b",
    )
    selected = FakeProvider("", name="groq", error=ProviderUnavailable("offline"))
    fallback = FakeProvider(valid_json(), name="gemini")
    service = AIOrchestrator(settings, [selected, fallback])
    request = make_request().model_copy(update={"provider": "groq"})

    with pytest.raises(ProviderUnavailable):
        run_without_io(service.generate("user-groq", request, make_context()))

    assert selected.calls == 1
    assert fallback.calls == 0
    assert service._daily_users["user-groq"][1] == 1
