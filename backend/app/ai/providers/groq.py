"""Groq's OpenAI-compatible API adapter.

Calls are fail-closed unless the operator enables the adapter and confirms that
the configured account remains on a zero-cost tier. Never infer account billing
status from a successful model-list request.
"""
import asyncio
import time
from typing import Any

import httpx

from app.ai.errors import (
    InvalidAIResponse,
    MissingAPIKey,
    ProviderRateLimited,
    ProviderTimeout,
    ProviderUnavailable,
    UnsupportedModel,
)
from app.ai.providers.base import ProviderResult
from app.core.config import Settings

API_URL = "https://api.groq.com/openai/v1/chat/completions"
MODELS_URL = "https://api.groq.com/openai/v1/models"
# ORVEX only enables models whose Free-plan path and limits were reviewed.
# Pricing on Groq's model page describes token pricing outside the Free plan.
FREE_MODELS = {"openai/gpt-oss-20b"}


class GroqProvider:
    name = "groq"

    def __init__(self, settings: Settings):
        self.settings = settings

    def _assert_safe(self) -> None:
        if not self.settings.groq_api_key:
            raise MissingAPIKey("Groq is not configured. Add GROQ_API_KEY locally.")
        if not self.settings.groq_enabled or not self.settings.groq_zero_cost_confirmed:
            raise UnsupportedModel("Groq calls are disabled until zero-cost account status is explicitly confirmed in configuration.")
        if self.settings.groq_model not in FREE_MODELS:
            raise UnsupportedModel("The configured Groq model is not on ORVEX's approved Free-plan model allowlist.")

    async def list_models(self) -> list[dict[str, str]]:
        if not self.settings.groq_api_key:
            raise MissingAPIKey("Groq is not configured.")
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(MODELS_URL, headers={"Authorization": f"Bearer {self.settings.groq_api_key.get_secret_value()}"})
            if response.status_code >= 400:
                raise ProviderUnavailable("Groq model discovery is unavailable.")
            data = response.json().get("data", [])
            return [{"id": item["id"], "owned_by": str(item.get("owned_by", ""))} for item in data if isinstance(item, dict) and isinstance(item.get("id"), str)]
        except httpx.TimeoutException as exc:
            raise ProviderTimeout("Groq model discovery timed out.") from exc
        except httpx.HTTPError as exc:
            raise ProviderUnavailable("Groq model discovery is unavailable.") from exc
        except (ValueError, TypeError, KeyError) as exc:
            raise InvalidAIResponse("Groq returned an unsupported model catalog.") from exc

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        max_tokens: int,
        response_schema: dict[str, Any] | None = None,
    ) -> ProviderResult:
        del response_schema  # Groq JSON mode is enforced again by ORVEX's Pydantic validation.
        self._assert_safe()
        model = self.settings.groq_model
        active_models = await self.list_models()
        if not any(row["id"] == model for row in active_models):
            raise UnsupportedModel("The selected Groq Free-plan model is not present in the current active model catalog.")
        payload = {
            "model": model,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
            "response_format": {"type": "json_object"}, "max_tokens": max_tokens, "temperature": 0.2,
        }
        start = time.perf_counter()
        for attempt in range(2):
            try:
                async with httpx.AsyncClient(timeout=20) as client:
                    response = await client.post(API_URL, headers={"Authorization": f"Bearer {self.settings.groq_api_key.get_secret_value()}", "Content-Type": "application/json"}, json=payload)
            except httpx.TimeoutException as exc:
                if attempt == 0:
                    await asyncio.sleep(0.2)
                    continue
                raise ProviderTimeout("Groq did not respond in time.") from exc
            except httpx.HTTPError as exc:
                raise ProviderUnavailable("Groq is temporarily unreachable.") from exc
            if response.status_code == 429:
                raise ProviderRateLimited("Groq's request limit was reached.")
            if response.status_code >= 500 and attempt == 0:
                await asyncio.sleep(0.2)
                continue
            if response.status_code >= 400:
                raise ProviderUnavailable("Groq rejected the request. Check model availability and account access.")
            try:
                body = response.json()
                text = body["choices"][0]["message"]["content"]
                usage = body.get("usage", {})
                if not isinstance(text, str) or not text.strip():
                    raise KeyError("content")
            except (ValueError, KeyError, IndexError, TypeError) as exc:
                raise InvalidAIResponse("Groq returned an unsupported response shape.") from exc
            return ProviderResult(text, self.name, str(body.get("model", model)), usage.get("prompt_tokens"), usage.get("completion_tokens"), round((time.perf_counter() - start) * 1000))
        raise ProviderUnavailable("Groq is temporarily unavailable.")
