import json

import pytest
from pydantic import SecretStr

from app.ai.errors import InvalidAIResponse, ProviderRateLimited, ProviderUnavailable
from app.ai.providers import groq
from app.ai.providers.groq import GroqProvider
from app.core.config import Settings


class FakeResponse:
    def __init__(self, status_code: int, payload: dict):
        self.status_code = status_code
        self._payload = payload

    def json(self):
        return self._payload


class FakeClient:
    def __init__(self, responses):
        self.responses = iter(responses)
        self.calls = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return None

    async def get(self, url, **kwargs):
        self.calls.append(("GET", url, kwargs))
        return next(self.responses)

    async def post(self, url, **kwargs):
        self.calls.append(("POST", url, kwargs))
        return next(self.responses)


def provider_settings(**overrides):
    values = {
        "_env_file": None,
        "groq_api_key": SecretStr("test-secret-never-log"),
        "groq_enabled": True,
        "groq_zero_cost_confirmed": True,
        "groq_model": "openai/gpt-oss-20b",
        "ai_monthly_budget_usd": 0,
        "ai_paid_models_allowed": False,
    }
    values.update(overrides)
    return Settings(**values)


def install_client(monkeypatch, client):
    monkeypatch.setattr(groq.httpx, "AsyncClient", lambda **_: client)


def run_without_io(coroutine):
    try:
        coroutine.send(None)
    except StopIteration as completed:
        return completed.value
    finally:
        coroutine.close()
    raise AssertionError("Mocked Groq adapter unexpectedly attempted external I/O")


def test_groq_adapter_selects_allowed_model_and_parses_completion(monkeypatch):
    client = FakeClient([
        FakeResponse(200, {"data": [{"id": "openai/gpt-oss-20b"}]}),
        FakeResponse(200, {
            "model": "openai/gpt-oss-20b",
            "choices": [{"message": {"content": json.dumps({"status": "ok"})}}],
            "usage": {"prompt_tokens": 9, "completion_tokens": 4},
        }),
    ])
    install_client(monkeypatch, client)

    result = run_without_io(GroqProvider(provider_settings()).generate("Return JSON.", '{"status":"ok"}', 32))

    assert result.provider == "groq"
    assert result.model == "openai/gpt-oss-20b"
    assert json.loads(result.text) == {"status": "ok"}
    assert (result.input_tokens, result.output_tokens) == (9, 4)
    assert [call[0] for call in client.calls] == ["GET", "POST"]
    assert client.calls[1][2]["json"]["model"] == "openai/gpt-oss-20b"


def test_groq_rate_limit_is_mapped_without_leaking_credentials(monkeypatch):
    client = FakeClient([
        FakeResponse(200, {"data": [{"id": "openai/gpt-oss-20b"}]}),
        FakeResponse(429, {"error": {"message": "provider error test-secret-never-log"}}),
    ])
    install_client(monkeypatch, client)

    with pytest.raises(ProviderRateLimited) as error:
        run_without_io(GroqProvider(provider_settings()).generate("Return JSON.", "{}", 32))

    assert "test-secret-never-log" not in str(error.value)


def test_groq_malformed_completion_shape_is_rejected(monkeypatch):
    client = FakeClient([
        FakeResponse(200, {"data": [{"id": "openai/gpt-oss-20b"}]}),
        FakeResponse(200, {"choices": []}),
    ])
    install_client(monkeypatch, client)

    with pytest.raises(InvalidAIResponse, match="unsupported response shape"):
        run_without_io(GroqProvider(provider_settings()).generate("Return JSON.", "{}", 32))


def test_groq_auth_failure_is_generic_and_does_not_leak_key(monkeypatch):
    client = FakeClient([FakeResponse(401, {"error": {"message": "test-secret-never-log"}})])
    install_client(monkeypatch, client)

    with pytest.raises(ProviderUnavailable) as error:
        run_without_io(GroqProvider(provider_settings()).list_models())

    assert "test-secret-never-log" not in str(error.value)
