import asyncio
import hashlib
import json
import logging
import re
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import httpx
from pydantic import ValidationError

from app.ai.errors import (
    AIServiceError,
    BudgetRestricted,
    InvalidAIResponse,
    MissingAPIKey,
    ProviderRateLimited,
    ProviderTimeout,
    ProviderUnavailable,
    QuotaExhausted,
    UnsupportedModel,
)
from app.ai.prompts import (
    PROJECT_MENTOR_SYSTEM_PROMPT,
    PROMPT_VERSION,
    RESUME_SYSTEM_PROMPT,
    SYSTEM_PROMPT,
    build_career_explanation_prompt,
    build_project_mentor_prompt,
    build_resume_bullet_prompt,
)
from app.ai.providers.base import ProviderAdapter
from app.ai.providers.gemini import FREE_MODELS as GEMINI_FREE_MODELS
from app.ai.providers.gemini import GeminiProvider
from app.ai.providers.groq import FREE_MODELS as GROQ_FREE_MODELS
from app.ai.providers.groq import MODELS_URL as GROQ_MODELS_URL
from app.ai.providers.groq import GroqProvider
from app.ai.providers.openrouter import OpenRouterProvider
from app.ai.schemas import (
    AIUsageMetadata,
    CareerExplanation,
    CareerExplanationRequest,
    CareerTwinAIContext,
    ProjectMentorGuidance,
    ProjectMentorRequest,
    ResumeBulletImprovement,
    ResumeBulletRequest,
)
from app.core.config import Settings

logger = logging.getLogger("orvex.ai")


def _career_explanation_from_provider(text: str) -> CareerExplanation:
    """Parse common JSON wrappers and validate bounded fields without inventing facts."""
    candidate = text.strip()
    if candidate.startswith("```"):
        candidate = re.sub(r"^```(?:json)?\s*|\s*```$", "", candidate, flags=re.IGNORECASE).strip()
    try:
        payload = json.loads(candidate)
    except ValueError:
        # Some providers prepend a short sentence despite JSON mode. Parse only the first
        # balanced object; validation still rejects any missing or malformed content.
        start = candidate.find("{")
        if start < 0:
            raise
        depth = 0
        quoted = False
        escaped = False
        end = -1
        for index in range(start, len(candidate)):
            char = candidate[index]
            if quoted:
                if escaped:
                    escaped = False
                elif char == "\\":
                    escaped = True
                elif char == '"':
                    quoted = False
            elif char == '"':
                quoted = True
            elif char == "{":
                depth += 1
            elif char == "}":
                depth -= 1
                if depth == 0:
                    end = index + 1
                    break
        if end < 0:
            raise
        payload = json.loads(candidate[start:end])
    if isinstance(payload, dict) and isinstance(payload.get("explanation"), dict):
        payload = payload["explanation"]
    if not isinstance(payload, dict):
        raise ValueError("AI response was not a JSON object")

    # Free-router models sometimes use familiar equivalent field names. Normalize only
    # those names, discard presentation-only extras, and retain strict Pydantic checks.
    aliases = {
        "relevance": ("summary", "role_fit"),
        "existing_strengths": ("strengths",),
        "skill_gaps_to_explore": ("gaps", "skills_to_develop"),
        "first_steps": ("next_steps", "actions"),
        "caveats": ("limitations",),
    }
    normalized = dict(payload)
    for field, names in aliases.items():
        if field not in normalized:
            for name in names:
                if name in normalized:
                    normalized[field] = normalized[name]
                    break
    for field in ("existing_strengths", "skill_gaps_to_explore", "caveats"):
        normalized.setdefault(field, [])
    allowed = set(CareerExplanation.model_fields)
    normalized = {key: value for key, value in normalized.items() if key in allowed}
    for field, maximum in (("relevance", 700),):
        if isinstance(normalized.get(field), str):
            normalized[field] = normalized[field].strip()[:maximum]
    for field, maximum in (("existing_strengths", 5), ("skill_gaps_to_explore", 5), ("first_steps", 4), ("caveats", 3)):
        values = normalized.get(field)
        if isinstance(values, list):
            normalized[field] = [item.strip()[:180] for item in values if isinstance(item, str) and item.strip()][:maximum]
    if not normalized.get("first_steps"):
        normalized["first_steps"] = ["Review one official role source and note its stated requirements before changing your learning plan."]
    return CareerExplanation.model_validate(normalized)


@dataclass(frozen=True)
class CachedResult:
    expires_at: datetime
    payload_json: str
    usage: AIUsageMetadata


class AIOrchestrator:
    """Runs bounded, free-tier-only provider calls with data-minimized logs."""

    def __init__(self, settings: Settings, providers: list[ProviderAdapter] | None = None):
        self.settings = settings
        self.providers = providers or [GeminiProvider(settings), OpenRouterProvider(settings), GroqProvider(settings)]
        self._semaphore = asyncio.Semaphore(settings.ai_max_concurrent_requests)
        self._lock = asyncio.Lock()
        self._cache: dict[str, CachedResult] = {}
        self._daily_users: dict[str, tuple[str, int]] = {}
        self._daily_global: tuple[str, int] = (self._today(), 0)

    @staticmethod
    def _today() -> str:
        return datetime.now(UTC).date().isoformat()

    def provider_status(self) -> list[dict[str, str | bool]]:
        statuses = []
        for name, key, model, allowed in (
            ("gemini", self.settings.gemini_api_key, self.settings.gemini_primary_model,
             self.settings.gemini_primary_model in GEMINI_FREE_MODELS),
            ("openrouter", self.settings.openrouter_api_key, self.settings.openrouter_model,
             self.settings.openrouter_model == "openrouter/free" or self.settings.openrouter_model.endswith(":free")),
        ):
            statuses.append({"provider": name, "configured": bool(key), "model": model, "free_model_allowed": allowed})
        statuses.append({"provider": "groq", "configured": bool(self.settings.groq_api_key), "model": self.settings.groq_model,
                         "enabled": self.settings.groq_enabled and self.settings.groq_zero_cost_confirmed,
                         "zero_cost_confirmed": self.settings.groq_zero_cost_confirmed})
        return statuses

    async def discover_models(self, provider: str) -> list[dict[str, str | bool]]:
        """Fetch live model identifiers, exposing only models eligible under the $0 policy."""
        headers: dict[str, str] = {}
        url = ""
        key = None
        if provider == "gemini":
            key = self.settings.gemini_api_key
            url = "https://generativelanguage.googleapis.com/v1beta/models"
        elif provider == "openrouter":
            key = self.settings.openrouter_api_key
            url = "https://openrouter.ai/api/v1/models?max_price=0"
        elif provider == "groq":
            key = self.settings.groq_api_key
            url = GROQ_MODELS_URL
        else:
            raise UnsupportedModel("Choose Gemini, OpenRouter or Groq for model discovery.")
        if not key:
            raise MissingAPIKey(f"{provider.title()} is not configured.")
        if provider == "groq" and not (self.settings.groq_enabled and self.settings.groq_zero_cost_confirmed):
            raise UnsupportedModel("Groq model discovery is disabled until zero-cost account status is confirmed.")
        secret = key.get_secret_value()
        if provider == "gemini":
            headers["x-goog-api-key"] = secret
        else:
            headers["Authorization"] = f"Bearer {secret}"
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(url, headers=headers)
            if response.status_code >= 400:
                raise ProviderUnavailable(f"{provider.title()} model discovery is unavailable.")
            rows = response.json().get("data", []) if provider != "gemini" else response.json().get("models", [])
            result: list[dict[str, str | bool]] = []
            for row in rows:
                if not isinstance(row, dict):
                    continue
                identifier = row.get("id") if provider != "gemini" else str(row.get("name", "")).removeprefix("models/")
                if not isinstance(identifier, str) or not identifier:
                    continue
                eligible = False
                if provider == "gemini":
                    eligible = identifier in GEMINI_FREE_MODELS and "generateContent" in row.get("supportedGenerationMethods", [])
                elif provider == "openrouter":
                    pricing = row.get("pricing") or {}
                    try:
                        eligible = float(pricing.get("prompt", 1)) == 0 and float(pricing.get("completion", 1)) == 0
                    except (TypeError, ValueError):
                        eligible = False
                else:
                    # Only the explicitly reviewed Free-plan model is eligible.
                    eligible = identifier in GROQ_FREE_MODELS
                result.append({"id": identifier, "eligible_for_zero_budget": eligible,
                               "selected": identifier == ({"gemini": self.settings.gemini_primary_model, "openrouter": self.settings.openrouter_model, "groq": self.settings.groq_model}[provider])})
            return result
        except httpx.TimeoutException as exc:
            raise ProviderTimeout(f"{provider.title()} model discovery timed out.") from exc
        except httpx.HTTPError as exc:
            raise ProviderUnavailable(f"{provider.title()} model discovery is unavailable.") from exc
        except (ValueError, TypeError, KeyError) as exc:
            raise ProviderUnavailable(f"{provider.title()} returned an unsupported model catalog.") from exc

    def _ordered_providers(self, requested: str = "auto") -> list[ProviderAdapter]:
        lookup = {provider.name: provider for provider in self.providers}
        if requested != "auto":
            # Explicit selection is strict: a manually selected provider never falls back.
            order = [requested]
        else:
            order = [self.settings.ai_default_provider]
            if self.settings.ai_fallback_enabled:
                order.extend(name for name in ("gemini", "openrouter", "groq") if name not in order)
        return [lookup[name] for name in order if name in lookup]

    def _eligible_providers(self, requested: str = "auto") -> list[ProviderAdapter]:
        configured = {"gemini": bool(self.settings.gemini_api_key), "openrouter": bool(self.settings.openrouter_api_key),
                      "groq": bool(self.settings.groq_api_key) and self.settings.groq_enabled and self.settings.groq_zero_cost_confirmed}
        allowed = {
            "gemini": self.settings.gemini_primary_model in GEMINI_FREE_MODELS,
            "openrouter": self.settings.openrouter_model == "openrouter/free" or self.settings.openrouter_model.endswith(":free"),
            # Groq availability is gated by explicit zero-cost account confirmation.
            "groq": self.settings.groq_enabled and self.settings.groq_zero_cost_confirmed
            and self.settings.groq_model in GROQ_FREE_MODELS,
        }
        providers = [
            provider for provider in self._ordered_providers(requested)
            if configured.get(provider.name, False) and allowed.get(provider.name, False)
        ]
        if providers:
            return providers
        if requested != "auto":
            raise UnsupportedModel(f"The selected {requested} provider is not configured for zero-cost use.")
        if any(configured.values()):
            raise UnsupportedModel("No configured provider has a model on ORVEX's free-tier allowlist.")
        raise MissingAPIKey("No free AI provider is configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY locally.")

    def _cache_key(self, user_id: str, prompt: str, requested_provider: str) -> str:
        raw = f"{user_id}|{PROMPT_VERSION}|{requested_provider}|{prompt}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    async def _check_and_claim_quota(self, user_id: str) -> None:
        today = self._today()
        async with self._lock:
            if self._daily_global[0] != today:
                self._daily_global = (today, 0)
                self._daily_users.clear()
                self._cache = {key: value for key, value in self._cache.items() if value.expires_at > datetime.now(UTC)}
            user_day, user_count = self._daily_users.get(user_id, (today, 0))
            global_count = self._daily_global[1]
            if user_day == today and user_count >= self.settings.ai_daily_user_limit:
                raise QuotaExhausted("Your daily AI request limit has been reached. Try again tomorrow.")
            if global_count >= self.settings.ai_daily_global_limit:
                raise QuotaExhausted("ORVEX's daily AI capacity has been reached. Try again tomorrow.")
            self._daily_users[user_id] = (today, user_count + 1)
            self._daily_global = (today, global_count + 1)

    async def generate(
        self,
        user_id: str,
        request: CareerExplanationRequest,
        context: CareerTwinAIContext,
        quota_claimed: bool = False,
    ) -> tuple[CareerExplanation, AIUsageMetadata]:
        if self.settings.ai_paid_models_allowed or self.settings.ai_monthly_budget_usd != 0:
            raise BudgetRestricted("AI is restricted to explicitly free models and a zero monthly budget.")
        prompt = build_career_explanation_prompt(request, context)
        if len(prompt) > 4000:
            raise InvalidAIResponse("The supplied context is too large for a safe AI request.")
        cache_key = self._cache_key(user_id, prompt, request.provider)
        cached = self._cache.get(cache_key) if self.settings.ai_cache_enabled else None
        now = datetime.now(UTC)
        if cached and cached.expires_at > now:
            try:
                return CareerExplanation.model_validate_json(cached.payload_json), cached.usage.model_copy(update={"cached": True})
            except ValidationError:
                self._cache.pop(cache_key, None)
        providers = self._eligible_providers(request.provider)
        if not quota_claimed:
            await self._check_and_claim_quota(user_id)

        failures: list[AIServiceError] = []
        async with self._semaphore:
            for provider in providers:
                try:
                    result = await provider.generate(
                        SYSTEM_PROMPT,
                        prompt,
                        self.settings.ai_max_output_tokens,
                        response_schema=CareerExplanation.model_json_schema(),
                    )
                    try:
                        validated = _career_explanation_from_provider(result.text)
                    except (ValidationError, ValueError) as exc:
                        logger.warning(
                            "ai_response_schema_invalid provider=%s model=%s error_types=%s",
                            result.provider,
                            result.model,
                            ",".join(sorted({str(item.get("type", "unknown")) for item in exc.errors()}))
                            if isinstance(exc, ValidationError) else "invalid_json",
                        )
                        raise InvalidAIResponse("The AI response did not match ORVEX's validated response schema.") from exc
                    usage = AIUsageMetadata(
                        provider=result.provider,
                        model=result.model,
                        input_tokens=result.input_tokens,
                        output_tokens=result.output_tokens,
                        latency_ms=result.latency_ms,
                    )
                    if self.settings.ai_cache_enabled:
                        self._cache[cache_key] = CachedResult(
                            expires_at=now + timedelta(hours=self.settings.ai_cache_ttl_hours),
                            payload_json=validated.model_dump_json(),
                            usage=usage,
                        )
                    logger.info(
                        "ai_request_complete request_id=%s provider=%s model=%s input_tokens=%s output_tokens=%s latency_ms=%s",
                        uuid.uuid4(), result.provider, result.model, result.input_tokens, result.output_tokens, result.latency_ms,
                    )
                    return validated, usage
                except AIServiceError as exc:
                    failures.append(exc)
                    if isinstance(exc, BudgetRestricted) or (isinstance(exc, InvalidAIResponse) and request.provider != "auto"):
                        break
                except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError):
                    # Provider internals may contain request details; log only a generic event.
                    logger.warning("ai_provider_unexpected_failure provider=%s", provider.name)
                    failures.append(AIServiceError("AI provider is temporarily unavailable."))
        if failures:
            # Prefer useful rate-limit/timeout information; never return provider body or credentials.
            for error_type in (
                QuotaExhausted,
                InvalidAIResponse,
                ProviderRateLimited,
                ProviderTimeout,
                ProviderUnavailable,
                UnsupportedModel,
            ):
                found = next((error for error in failures if isinstance(error, error_type)), None)
                if found:
                    raise found
            raise AIServiceError("AI guidance is temporarily unavailable. Your saved career records are unchanged.")
        raise AIServiceError("No free AI provider is configured. Add a supported API key locally to enable explanations.")

    async def improve_resume_bullet(
        self,
        user_id: str,
        request: ResumeBulletRequest,
        project: dict,
        quota_claimed: bool = False,
    ) -> tuple[ResumeBulletImprovement, AIUsageMetadata]:
        if self.settings.ai_paid_models_allowed or self.settings.ai_monthly_budget_usd != 0:
            raise BudgetRestricted("AI is restricted to explicitly free models and a zero monthly budget.")
        prompt = build_resume_bullet_prompt(request.target_role, project)
        if len(prompt) > 2000:
            raise InvalidAIResponse("The saved project context is too large to process safely.")
        providers = self._eligible_providers(request.provider)
        if not quota_claimed:
            await self._check_and_claim_quota(user_id)
        failures: list[AIServiceError] = []
        async with self._semaphore:
            for provider in providers:
                try:
                    result = await provider.generate(RESUME_SYSTEM_PROMPT, prompt, min(self.settings.ai_max_output_tokens, 500))
                    improvement = ResumeBulletImprovement.model_validate_json(result.text)
                    if not improvement.requires_more_detail:
                        source_text = " ".join([str(project.get("title") or ""), str(project.get("summary") or ""), " ".join(project.get("skills") or [])])
                        source_numbers = set(re.findall(r"\d+(?:\.\d+)?%?", source_text))
                        bullet_numbers = set(re.findall(r"\d+(?:\.\d+)?%?", improvement.bullet))
                        if not bullet_numbers.issubset(source_numbers):
                            raise InvalidAIResponse("The generated bullet included an unsupported numeric claim.")
                    usage = AIUsageMetadata(
                        provider=result.provider, model=result.model, input_tokens=result.input_tokens,
                        output_tokens=result.output_tokens, latency_ms=result.latency_ms,
                    )
                    logger.info(
                        "ai_resume_bullet_complete request_id=%s provider=%s model=%s input_tokens=%s output_tokens=%s latency_ms=%s",
                        uuid.uuid4(), result.provider, result.model, result.input_tokens, result.output_tokens, result.latency_ms,
                    )
                    return improvement, usage
                except AIServiceError as exc:
                    failures.append(exc)
                    if isinstance(exc, BudgetRestricted) or (isinstance(exc, InvalidAIResponse) and request.provider != "auto"):
                        break
                except (ValidationError, ValueError, KeyError, TypeError, IndexError, httpx.HTTPError):
                    logger.warning("ai_resume_bullet_unexpected_failure provider=%s", provider.name)
                    failures.append(AIServiceError("AI provider is temporarily unavailable."))
        for error_type in (QuotaExhausted, InvalidAIResponse, ProviderRateLimited, ProviderTimeout, ProviderUnavailable):
            found = next((error for error in failures if isinstance(error, error_type)), None)
            if found:
                raise found
        raise AIServiceError("Resume assistance is temporarily unavailable. Your saved records are unchanged.")

    async def generate_project_mentor(
        self, user_id: str, request: ProjectMentorRequest, recommendation: dict,
        student_context: dict, quota_claimed: bool = False,
    ) -> tuple[ProjectMentorGuidance, AIUsageMetadata]:
        if self.settings.ai_paid_models_allowed or self.settings.ai_monthly_budget_usd != 0:
            raise BudgetRestricted("AI is restricted to explicitly free models and a zero monthly budget.")
        prompt = build_project_mentor_prompt(recommendation, student_context)
        if len(prompt) > 6000:
            raise InvalidAIResponse("The project context is too large for a safe AI request.")
        cache_key = self._cache_key(user_id, prompt, request.provider + ":project-mentor")
        cached = self._cache.get(cache_key) if self.settings.ai_cache_enabled else None
        now = datetime.now(UTC)
        if cached and cached.expires_at > now:
            try:
                return ProjectMentorGuidance.model_validate_json(cached.payload_json), cached.usage.model_copy(update={"cached": True})
            except ValidationError:
                self._cache.pop(cache_key, None)
        providers = self._eligible_providers(request.provider)
        if not quota_claimed:
            await self._check_and_claim_quota(user_id)
        failures: list[AIServiceError] = []
        async with self._semaphore:
            for provider in providers:
                try:
                    result = await provider.generate(PROJECT_MENTOR_SYSTEM_PROMPT, prompt, min(self.settings.ai_max_output_tokens, 1200))
                    try:
                        guidance = ProjectMentorGuidance.model_validate_json(result.text)
                    except (ValidationError, ValueError) as exc:
                        raise InvalidAIResponse("The AI response did not match ORVEX's validated response schema.") from exc
                    usage = AIUsageMetadata(provider=result.provider, model=result.model, input_tokens=result.input_tokens,
                                            output_tokens=result.output_tokens, latency_ms=result.latency_ms)
                    if self.settings.ai_cache_enabled:
                        self._cache[cache_key] = CachedResult(now + timedelta(hours=self.settings.ai_cache_ttl_hours), guidance.model_dump_json(), usage)
                    logger.info("ai_project_mentor_complete request_id=%s provider=%s model=%s input_tokens=%s output_tokens=%s latency_ms=%s",
                                uuid.uuid4(), result.provider, result.model, result.input_tokens, result.output_tokens, result.latency_ms)
                    return guidance, usage
                except AIServiceError as exc:
                    failures.append(exc)
                    if isinstance(exc, BudgetRestricted) or (isinstance(exc, InvalidAIResponse) and request.provider != "auto"):
                        break
                except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError):
                    logger.warning("ai_project_mentor_unexpected_failure provider=%s", provider.name)
                    failures.append(AIServiceError("AI provider is temporarily unavailable."))
        for error_type in (QuotaExhausted, InvalidAIResponse, ProviderRateLimited, ProviderTimeout, ProviderUnavailable, UnsupportedModel):
            found = next((error for error in failures if isinstance(error, error_type)), None)
            if found:
                raise found
        raise AIServiceError("Project guidance is temporarily unavailable. Your saved records are unchanged.")


_orchestrator: AIOrchestrator | None = None
_orchestrator_settings: Settings | None = None


def get_ai_orchestrator(settings: Settings) -> AIOrchestrator:
    global _orchestrator, _orchestrator_settings
    if _orchestrator is None or _orchestrator_settings is not settings:
        _orchestrator = AIOrchestrator(settings)
        _orchestrator_settings = settings
    return _orchestrator
