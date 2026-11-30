from app.intelligence.esco import normalize_occupations
from app.intelligence.skills import RequiredSkill, SkillEvidence, analyze_skill_gaps


def test_esco_results_keep_canonical_source_and_ignore_incomplete_rows():
    records = normalize_occupations({"_embedded": {"results": [
        {"preferredLabel": "Software developer", "uri": "http://data.europa.eu/esco/occupation/example", "description": "Develop software."},
        {"preferredLabel": "Incomplete result"},
    ]}})

    assert len(records) == 1
    assert records[0]["label"] == "Software developer"
    assert records[0]["source_url"].endswith("example")


def test_esco_normalizer_rejects_untrusted_external_links():
    assert normalize_occupations([{"title": "Role", "uri": "javascript:alert(1)"}]) == []


def test_skill_gap_requires_proficiency_and_preserves_evidence_categories():
    analysis = analyze_skill_gaps(
        [
            RequiredSkill("python", importance=3, required_proficiency=2),
            RequiredSkill("sql", importance=2, required_proficiency=1),
        ],
        [
            SkillEvidence("python", "self_reported", proficiency=2),
            SkillEvidence("sql", "self_reported"),
            SkillEvidence("sql", "assessment_verified"),
        ],
    )

    assert [row["skill_code"] for row in analysis["strengths"]] == ["python"]
    assert analysis["gaps"][0]["skill_code"] == "sql"
    assert analysis["gaps"][0]["current_proficiency"] is None
    assert analysis["gaps"][0]["evidence_types"] == "assessment_verified, self_reported"
