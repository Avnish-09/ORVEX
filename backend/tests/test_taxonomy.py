from pathlib import Path

from app.api.routes import profile_taxonomy
from app.intelligence.skills import RequiredSkill, SkillEvidence, analyze_skill_gaps
from app.intelligence.taxonomy import canonical_skill_id, search_taxonomy


def test_typo_returns_python_as_a_suggestion_not_an_automatic_resolution():
    result = search_taxonomy("skill", "pytin")
    assert result["items"][0]["id"] == "python"
    assert result["match"] == "suggestions"
    assert canonical_skill_id("pytin") is None


def test_alias_ml_resolves_to_machine_learning():
    result = search_taxonomy("skill", "ML")
    assert result["match"] == "exact"
    assert result["items"][0]["id"] == "machine-learning"
    assert canonical_skill_id("ML") == "machine-learning"


def test_custom_or_unknown_values_do_not_resolve_as_canonical_skills():
    assert canonical_skill_id("custom:my-own-skill") is None
    assert search_taxonomy("skill", "made-up terminology")["match"] == "unmatched"


def test_duplicate_alias_selection_has_one_canonical_identifier():
    selected = [canonical_skill_id("ML"), canonical_skill_id("Machine Learning"), canonical_skill_id("machine-learning")]
    assert list(dict.fromkeys(selected)) == ["machine-learning"]


def test_skill_gap_uses_canonical_id_and_ignores_custom_unverified_evidence():
    result = analyze_skill_gaps(
        [RequiredSkill("machine-learning", 3, 2)],
        [SkillEvidence("custom:ml", "self_reported", 4, custom_unverified=True), SkillEvidence("ML", "assessment_verified", 3)],
    )
    assert result["strengths"][0]["current_proficiency"] == 3


def test_profile_taxonomy_api_returns_fuzzy_suggestions():
    response = profile_taxonomy("skill", "pytin", 5)
    assert response["items"][0]["name"] == "Python"


def test_profile_taxonomy_migration_preserves_source_profile_values():
    migration = Path(__file__).parents[2] / "supabase" / "migrations" / "202611300020_profile_taxonomy.sql"
    sql = migration.read_text(encoding="utf-8")
    assert "career_interest_ids" in sql and "skill_taxonomy_id" in sql
    assert "custom_unverified = true" in sql
    assert "career_interests)" in sql
    assert "delete from public.orvex_profiles" not in sql.casefold()
    assert "delete from public.orvex_evidence" not in sql.casefold()
