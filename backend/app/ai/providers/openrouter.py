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

API_URL = "https://openrouter.ai/api/v1/chat/completions"


class OpenRouterProvider:
    name = "openrouter"

    def __init__(self, settings: Settings):
        self.settings = settings

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        max_tokens: int,
        response_schema: dict[str, Any] | None = None,
    ) -> ProviderResult:
        del response_schema  # Free routed models have varying JSON-schema support; ORVEX validates the JSON.
        if not self.settings.openrouter_api_key:
            raise MissingAPIKey("OpenRouter is not configured. Add OPENROUTER_API_KEY locally.")
        model = self.settings.openrouter_model
        if model != "openrouter/free" and not model.endswith(":free"):
            raise UnsupportedModel("OpenRouter must use openrouter/free or a model explicitly suffixed :free.")
        payload = {
            "model": model,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
            "response_format": {"type": "json_object"},
            "max_tokens": max_tokens,
            "temperature": 0.2,
        }
        start = time.perf_counter()
        for attempt in range(2):
            try:
                async with httpx.AsyncClient(timeout=20) as client:
                    response = await client.post(
                        API_URL,
                        headers={"Authorization": f"Bearer {self.settings.openrouter_api_key.get_secret_value()}", "Content-Type": "application/json"},
                        json=payload,
                    )
            except httpx.TimeoutException as exc:
                if attempt == 0:
                    await asyncio.sleep(0.2)
                    continue
                raise ProviderTimeout("OpenRouter did not respond in time.") from exc
            except httpx.HTTPError as exc:
                raise ProviderUnavailable("OpenRouter is temporarily unreachable.") from exc
            if response.status_code == 429:
                # Free-router failures count against provider request limits; avoid a retry loop.
                raise ProviderRateLimited("OpenRouter's free-tier rate limit was reached.")
            if response.status_code >= 500 and attempt == 0:
                await asyncio.sleep(0.2)
                continue
            if response.status_code >= 400:
                raise ProviderUnavailable("OpenRouter rejected the request. Check free-model availability and API access.")
            try:
                body = response.json()
                text = body["choices"][0]["message"]["content"]
                usage = body.get("usage", {})
                model = body.get("model", model)
                if not isinstance(text, str) or not text.strip():
                    raise KeyError("content")
            except (ValueError, KeyError, IndexError, TypeError) as exc:
                raise InvalidAIResponse("OpenRouter returned an unsupported response shape.") from exc
            return ProviderResult(
                text=text,
                provider=self.name,
                model=model,
                input_tokens=usage.get("prompt_tokens"),
                output_tokens=usage.get("completion_tokens"),
                latency_ms=round((time.perf_counter() - start) * 1000),
            )
        raise ProviderUnavailable("OpenRouter is temporarily unavailable.")
