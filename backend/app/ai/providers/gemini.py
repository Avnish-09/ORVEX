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

# Keep only the current stable model whose standard Free tier is verified.
# Older Gemini 2.5 models are deprecated and are not eligible for new projects.
FREE_MODELS = {"gemini-3.1-flash-lite"}
API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


class GeminiProvider:
    name = "gemini"

    def __init__(self, settings: Settings):
        self.settings = settings

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        max_tokens: int,
        response_schema: dict[str, Any] | None = None,
    ) -> ProviderResult:
        if not self.settings.gemini_api_key:
            raise MissingAPIKey("Gemini is not configured. Add GEMINI_API_KEY locally.")
        model = self.settings.gemini_primary_model
        if model not in FREE_MODELS:
            raise UnsupportedModel("The configured Gemini model is not on the approved free-tier allowlist.")
        payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "maxOutputTokens": max_tokens,
                "temperature": 0.2,
            },
        }
        if response_schema:
            payload["generationConfig"]["responseJsonSchema"] = response_schema
        start = time.perf_counter()
        for attempt in range(2):
            try:
                async with httpx.AsyncClient(timeout=15) as client:
                    response = await client.post(
                        API_URL.format(model=model),
                        headers={"x-goog-api-key": self.settings.gemini_api_key.get_secret_value()},
                        json=payload,
                    )
            except httpx.TimeoutException as exc:
                if attempt == 0:
                    await asyncio.sleep(0.2)
                    continue
                raise ProviderTimeout("Gemini did not respond in time.") from exc
            except httpx.HTTPError as exc:
                raise ProviderUnavailable("Gemini is temporarily unreachable.") from exc
            if response.status_code == 429:
                raise ProviderRateLimited("Gemini's free-tier rate limit was reached.")
            if response.status_code >= 500 and attempt == 0:
                await asyncio.sleep(0.2)
                continue
            if response.status_code >= 400:
                raise ProviderUnavailable("Gemini rejected the request. Check the configured free-tier model and API access.")
            try:
                body = response.json()
                text = "".join(part["text"] for part in body["candidates"][0]["content"]["parts"] if "text" in part)
                usage = body.get("usageMetadata", {})
                if not text:
                    raise KeyError("text")
            except (ValueError, KeyError, IndexError, TypeError) as exc:
                raise InvalidAIResponse("Gemini returned an unsupported response shape.") from exc
            return ProviderResult(
                text=text,
                provider=self.name,
                model=model,
                input_tokens=usage.get("promptTokenCount"),
                output_tokens=usage.get("candidatesTokenCount"),
                latency_ms=round((time.perf_counter() - start) * 1000),
            )
        raise ProviderUnavailable("Gemini is temporarily unavailable.")
