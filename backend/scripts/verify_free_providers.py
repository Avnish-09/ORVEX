"""One-shot free-tier smoke check using a generic prompt, never Career Twin data."""

import json
import sys

import httpx

from app.core.config import Settings

GEMINI_FREE_MODELS = {"gemini-3.1-flash-lite", "gemini-2.5-flash", "gemini-2.5-flash-lite"}


def verify_gemini(settings: Settings) -> bool:
    if not settings.gemini_api_key:
        print("Gemini: skipped (GEMINI_API_KEY is not configured).")
        return True
    model = settings.gemini_primary_model
    if model not in GEMINI_FREE_MODELS:
        print("Gemini: blocked (configured model is not on the free-tier allowlist).")
        return False
    try:
        response = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            headers={"x-goog-api-key": settings.gemini_api_key.get_secret_value()},
            json={
                "contents": [{"role": "user", "parts": [{"text": 'Return JSON only: {"status":"ok"}'}]}],
                "generationConfig": {"responseMimeType": "application/json", "maxOutputTokens": 32, "temperature": 0},
            },
            timeout=20,
        )
        if not response.is_success:
            print(f"Gemini: request failed (HTTP {response.status_code}); response body withheld.")
            return False
        body = response.json()
        text = body["candidates"][0]["content"]["parts"][0]["text"]
        if json.loads(text).get("status") != "ok":
            print("Gemini: response failed JSON health validation.")
            return False
        print(f"Gemini: genuine free-tier request passed (model={model}).")
        return True
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        print("Gemini: request or response validation failed; response body withheld.")
        return False


def verify_openrouter(settings: Settings) -> bool:
    if not settings.openrouter_api_key:
        print("OpenRouter: skipped (OPENROUTER_API_KEY is not configured).")
        return True
    model = settings.openrouter_model
    if model != "openrouter/free" and not model.endswith(":free"):
        print("OpenRouter: blocked (model must use the free router or an explicit :free variant).")
        return False
    try:
        response = httpx.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {settings.openrouter_api_key.get_secret_value()}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "messages": [{"role": "user", "content": 'Return JSON only: {"status":"ok"}'}],
                "response_format": {"type": "json_object"},
                "max_tokens": 256,
                "temperature": 0,
            },
            timeout=25,
        )
        if not response.is_success:
            print(f"OpenRouter: request failed (HTTP {response.status_code}); response body withheld.")
            return False
        body = response.json()
        message = body["choices"][0]["message"]
        text = message.get("content")
        if not isinstance(text, str):
            print(f"OpenRouter: no text content (content_type={type(text).__name__}, message_fields={','.join(sorted(message))}).")
            return False
        try:
            parsed = json.loads(text)
        except ValueError:
            print("OpenRouter: content was not valid JSON; response body withheld.")
            return False
        if not isinstance(parsed, dict) or parsed.get("status") != "ok":
            print("OpenRouter: response failed JSON health validation.")
            return False
        print(f"OpenRouter: genuine free-tier request passed (served_model={body.get('model', model)}).")
        return True
    except httpx.HTTPError as exc:
        print(f"OpenRouter: network request failed ({type(exc).__name__}).")
        return False
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        print(f"OpenRouter: response validation failed ({type(exc).__name__}); response body withheld.")
        return False


def main() -> int:
    settings = Settings()
    if settings.ai_paid_models_allowed or settings.ai_monthly_budget_usd != 0:
        print("Provider check blocked because the configured AI budget is not zero.")
        return 2
    selected = sys.argv[1:] or ["gemini", "openrouter"]
    if any(provider not in {"gemini", "openrouter", "groq"} for provider in selected):
        print("Usage: verify_free_providers.py [gemini] [openrouter] [groq]")
        return 2
    results = []
    if "gemini" in selected:
        results.append(verify_gemini(settings))
    if "openrouter" in selected:
        results.append(verify_openrouter(settings))
    if "groq" in selected and not settings.groq_enabled:
        print("Groq: skipped (GROQ_ENABLED=false).")
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
