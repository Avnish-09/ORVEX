from app.intelligence.project_mentor import recommend_projects
from app.intelligence.taxonomy import canonical_skill_id


def recommendations(role="data-analyst", evidence=None, projects=None, hours=5, interests=None, learning=None):
    return recommend_projects(
        {"target_role_id": role, "career_interest_ids": interests or [], "weekly_study_hours": hours,
         "degree_id": "btech", "study_year_id": "year-2"},
        evidence or [], projects or [], learning or [],
    )


def all_recommendations(result):
    return result["comparison_catalog"]


def test_beginner_gets_starter_projects_and_no_unverified_skill_credit():
    result = recommendations(role="software-developer")
    assert result["recommendations"]["build_now"]
    assert any(item["required_skills"] == [] for item in result["recommendations"]["build_now"])
    assert all("market" not in item["career_relevance"][0].casefold() for item in all_recommendations(result))


def test_intermediate_student_gets_verified_skill_credit_and_future_options():
    result = recommendations(evidence=[
        {"skill_taxonomy_id":"python", "evidence_type":"assessment_verified", "proficiency_level":1},
        {"skill_taxonomy_id":"pandas", "evidence_type":"evidence_backed", "proficiency_level":2},
        {"skill_taxonomy_id":"data-analysis", "evidence_type":"assessment_verified", "proficiency_level":1},
    ])
    notebook = next(item for item in all_recommendations(result) if item["id"] == "python-data-quality-notebook")
    assert {item["id"] for item in notebook["possessed_skills"]} == {"python", "pandas", "data-analysis"}
    assert notebook["category"] == "build_next"  # Statistics remains an explicit prerequisite gap.
    assert result["recommendations"]["future"]


def test_completed_or_active_projects_are_not_recommended_again():
    result = recommendations(projects=[
        {"project_recommendation_id":"python-data-quality-notebook", "title":"Data quality notebook for a public dataset", "status":"demonstrated"},
        {"project_recommendation_id":"student-opportunity-audit", "title":"Student opportunity source audit", "status":"in_progress"},
    ])
    ids = {item["id"] for item in all_recommendations(result)}
    assert "python-data-quality-notebook" not in ids
    assert "student-opportunity-audit" not in ids


def test_target_role_change_changes_career_alignment_ranking():
    analyst = recommendations("data-analyst")
    designer = recommendations("product-designer")
    analyst_by_id = {item["id"]:item for item in all_recommendations(analyst)}
    designer_by_id = {item["id"]:item for item in all_recommendations(designer)}
    assert analyst_by_id["python-data-quality-notebook"]["rank_score"] > designer_by_id["python-data-quality-notebook"]["rank_score"]
    assert designer_by_id["accessible-campus-directory"]["rank_score"] > analyst_by_id["accessible-campus-directory"]["rank_score"]


def test_misspelled_and_custom_skills_are_not_treated_as_confirmed():
    assert canonical_skill_id("pytin") is None
    result = recommendations(evidence=[
        {"skill_code":"pytin", "evidence_type":"self_reported", "custom_unverified":True},
        {"skill_code":"python", "skill_taxonomy_id":"python", "evidence_type":"self_reported", "custom_unverified":False},
    ])
    assert "python" not in {item["id"] for item in result["verified_skills"]}
    assert "python" in {item["id"] for item in result["declared_unverified_skills"]}
    notebook = next(item for item in all_recommendations(result) if item["id"] == "python-data-quality-notebook")
    assert "python" in {item["id"] for item in notebook["missing_skills"]}
    assert "pytin" in result["unmatched_unverified_skills"]


def test_gap_closure_and_estimates_show_assumptions_and_roadmap():
    result = recommendations(hours=2)
    classifier = next(item for item in all_recommendations(result) if item["id"] == "study-resource-classifier")
    gaps = {item["id"] for item in classifier["missing_skills"]}
    assert {"python", "statistics", "machine-learning"}.issubset(gaps)
    assert classifier["estimated_weeks"]["maximum"] == 30
    assert "focused hours" in classifier["duration_assumptions"]
    assert [task["phase"] for task in classifier["learning_tasks"]][-2:] == ["Implement", "Demonstrate"]


def test_learning_progress_updates_gap_status_without_verifying_the_skill():
    untouched = recommendations()
    active = recommendations(learning=[{"skill_code":"statistics", "status":"in_progress"}])
    before = next(item for item in all_recommendations(untouched) if item["id"] == "python-data-quality-notebook")
    after = next(item for item in all_recommendations(active) if item["id"] == "python-data-quality-notebook")
    statistics = next(item for item in after["missing_skills"] if item["id"] == "statistics")
    assert statistics["learning_status"] == "in_progress"
    assert before["rank_score"] + 1 == after["rank_score"]
    assert "statistics" not in {item["id"] for item in active["verified_skills"]}
