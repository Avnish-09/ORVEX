import pytest
from fastapi import HTTPException
from starlette.responses import Response

from app.api import routes
from app.api.routes import group_evidence, public_config
from app.core.auth import current_user
from app.core.config import Settings
from app.main import apply_security_headers, health


def test_health_is_available_without_external_credentials():
    assert health() == {"status": "ok", "service": "orvex-api"}


def test_security_header_middleware_sets_baseline_headers():
    response = apply_security_headers(Response())
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert "default-src 'self'" in response.headers["content-security-policy"]
    assert "https://*.supabase.co" in response.headers["content-security-policy"]


def test_production_security_headers_enable_hsts(monkeypatch):
    monkeypatch.setattr("app.main.is_production", True)
    response = apply_security_headers(Response())
    assert response.headers["strict-transport-security"] == "max-age=31536000; includeSubDomains"


def test_config_defaults_to_india_and_inr():
    assert public_config(Settings()) == {"default_country": "IN", "default_currency": "INR"}


def test_private_dependency_requires_authentication():
    pending = current_user(settings=Settings(), authorization=None)
    with pytest.raises(HTTPException) as error:
        pending.send(None)
    assert error.value.status_code == 401


def test_evidence_is_grouped_by_provenance():
    result = group_evidence([{"skill_code": "python", "evidence_type": "self_reported"}])
    assert result == {
        "self_reported": [{"skill_code": "python", "evidence_type": "self_reported"}],
        "assessment_verified": [],
        "evidence_backed": [],
    }


def test_public_career_search_returns_source_attributed_occupation(monkeypatch):
    async def search(query: str, limit: int):
        assert query == "software developer"
        assert limit == 10
        return [{"label": "Software developer", "uri": "http://data.europa.eu/esco/occupation/demo", "description": None, "source": "European Commission ESCO", "source_url": "http://data.europa.eu/esco/occupation/demo"}]

    monkeypatch.setattr(routes, "search_occupations", search)
    pending = routes.career_discovery(query="software developer", limit=10)
    try:
        pending.send(None)
    except StopIteration as result:
        response = result.value
    finally:
        pending.close()

    assert response["taxonomy"] == "ESCO"
    assert response["items"][0]["label"] == "Software developer"


def test_career_profile_adds_country_scoped_nqr_sources(monkeypatch):
    async def profile(uri: str):
        assert uri.endswith("occupation/data-analyst")
        return {
            "label": "Data analyst",
            "uri": uri,
            "description": "Analyze and report data.",
            "source_url": uri,
            "essential_skills": [],
            "optional_skills": [],
            "taxonomy_version": "v1.2.0",
        }

    monkeypatch.setattr(routes, "occupation_profile", profile)
    coroutine = routes.career_profile(
        settings=Settings(default_country="IN"),
        uri="https://data.europa.eu/esco/occupation/data-analyst",
        country_code=None,
    )
    try:
        coroutine.send(None)
    except StopIteration as result:
        response = result.value
    finally:
        coroutine.close()

    assert response["country_code"] == "IN"
    assert {item["record_id"] for item in response["india_qualification_sources"]} == {"14732", "11977"}


def test_career_profile_omits_india_references_for_other_countries(monkeypatch):
    async def profile(uri: str):
        return {"label": "Data analyst", "uri": uri, "source_url": uri}

    monkeypatch.setattr(routes, "occupation_profile", profile)
    coroutine = routes.career_profile(
        settings=Settings(default_country="IN"),
        uri="https://data.europa.eu/esco/occupation/data-analyst",
        country_code="US",
    )
    try:
        coroutine.send(None)
    except StopIteration as result:
        response = result.value
    finally:
        coroutine.close()

    assert response["country_code"] == "US"
    assert response["india_qualification_sources"] == []
