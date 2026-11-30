"""Deterministic career-aligned project ranking and progression plans."""
from __future__ import annotations

from math import ceil

from app.intelligence.taxonomy import TAXONOMY, canonical_skill_id, normalize_text
from app.intelligence.career_catalog import CAREER_BY_ID

SKILLS = {item["id"]: item["name"] for item in TAXONOMY["skill"]}
ROLE_LABELS = {item["id"]: item["name"] for item in TAXONOMY["target_role"]}
ROLE_ALIASES = {normalize_text(label): identifier for identifier, label in ROLE_LABELS.items()}
ROLE_ALIASES.update({normalize_text(alias): item["id"] for item in TAXONOMY["target_role"] for alias in item["aliases"]})

SKILL_PREREQUISITES: dict[str, tuple[str, ...]] = {
    "pandas": ("python",),
    "machine-learning": ("python", "statistics"),
    "react": ("javascript",),
    "typescript": ("javascript",),
    "data-analysis": ("statistics",),
}

# Hours are planning ranges for a deliberately bounded student project, not market estimates.
PROJECTS: tuple[dict, ...] = (
    {
        "id": "learning-evidence-journal", "title": "Learning and evidence journal",
        "summary": "Build a small, navigable record of one learning goal, weekly practice, and the artifacts that demonstrate progress.",
        "required_skills": [], "optional_skills": ["communication", "research-methods"],
        "roles": ("software-developer", "data-analyst", "research-assistant", "product-designer", "product-manager"),
        "industries": (), "difficulty": 1, "hours": (5, 9),
        "competencies": ["structured reflection", "documentation", "evidence selection"],
        "deliverables": ["A simple journal or repository", "Three dated learning entries", "One linked practice artifact"],
        "portfolio_evidence": ["A public or privately shareable artifact", "A short explanation of decisions and limitations"],
        "scope": "Use a static page, document, or repository; no specific framework is required.",
    },
    {
        "id": "student-opportunity-audit", "title": "Student opportunity source audit",
        "summary": "Compare a small set of public opportunities and document eligibility fields, source freshness, and missing information.",
        "required_skills": ["research-methods", "communication"], "optional_skills": ["data-analysis"],
        "roles": ("research-assistant", "data-analyst", "product-manager"),
        "industries": ("research", "education", "technology"), "difficulty": 2, "hours": (8, 14),
        "competencies": ["source evaluation", "data quality", "concise reporting"],
        "deliverables": ["A source-linked comparison table", "A short audit note", "A list of unresolved eligibility questions"],
        "portfolio_evidence": ["Dated source links", "Documented inclusion and exclusion criteria"],
        "scope": "Use only public listings that permit access; do not republish restricted listing content.",
    },
    {
        "id": "python-data-quality-notebook", "title": "Data quality notebook for a public dataset",
        "summary": "Inspect one public dataset, record quality issues, and produce a reproducible analysis notebook.",
        "required_skills": ["python", "pandas", "data-analysis"], "optional_skills": ["statistics"],
        "roles": ("data-analyst", "research-assistant", "software-developer"),
        "industries": ("research", "finance", "climate", "healthcare"), "difficulty": 2, "hours": (12, 20),
        "competencies": ["data validation", "reproducible analysis", "technical communication"],
        "deliverables": ["A notebook with validation checks", "A clean-data export or documented transformation", "A concise findings note"],
        "portfolio_evidence": ["Runnable notebook", "Dataset source and license", "Limitations and assumptions"],
        "scope": "Assumes a small, openly licensed dataset and basic familiarity with tabular data.",
    },
    {
        "id": "sql-campus-service-review", "title": "Campus service request analysis",
        "summary": "Model a small set of fictional or permissioned service requests and answer operational questions with SQL.",
        "required_skills": ["sql", "data-analysis"], "optional_skills": ["communication", "statistics"],
        "roles": ("data-analyst", "software-developer", "product-manager"),
        "industries": ("education", "technology", "consulting"), "difficulty": 2, "hours": (10, 18),
        "competencies": ["relational querying", "metric definition", "privacy-aware analysis"],
        "deliverables": ["A small schema", "Saved SQL queries", "A short interpretation of results"],
        "portfolio_evidence": ["Schema and example data provenance", "Queries with expected outputs", "Privacy and scope note"],
        "scope": "Use synthetic or permissioned data; do not include identifiable student records.",
    },
    {
        "id": "accessible-campus-directory", "title": "Accessible campus resource directory",
        "summary": "Create a small directory prototype and test whether students can find a resource using keyboard navigation and clear labels.",
        "required_skills": ["javascript", "communication"], "optional_skills": ["react", "research-methods"],
        "roles": ("software-developer", "product-designer", "product-manager"),
        "industries": ("education", "technology"), "difficulty": 3, "hours": (16, 28),
        "competencies": ["interaction design", "accessible implementation", "user feedback"],
        "deliverables": ["A working directory prototype", "A keyboard test checklist", "A short feedback summary"],
        "portfolio_evidence": ["Runnable prototype", "Test notes", "Known limitations"],
        "scope": "Assumes a small directory and voluntary feedback; no personal data is required.",
    },
    {
        "id": "research-replication-brief", "title": "Small research result replication",
        "summary": "Reproduce one bounded result from an open paper or public dataset and document where the reproduction differs.",
        "required_skills": ["research-methods", "statistics", "python"], "optional_skills": ["pandas", "data-analysis"],
        "roles": ("research-assistant", "data-analyst"),
        "industries": ("research", "healthcare", "climate"), "difficulty": 4, "hours": (24, 40),
        "competencies": ["reproducibility", "statistical reasoning", "limitations reporting"],
        "deliverables": ["A reproduction protocol", "Code or calculations", "A comparison with the source result"],
        "portfolio_evidence": ["Source citation and license notes", "Reproduction artifact", "Deviation and limitations log"],
        "scope": "Choose a result with accessible methods and data; this is not a claim of research validation.",
    },
    {
        "id": "study-resource-classifier", "title": "Study resource topic classifier",
        "summary": "Compare a transparent baseline with a small classifier that groups a permissioned set of learning-resource titles.",
        "required_skills": ["python", "statistics", "machine-learning"], "optional_skills": ["data-analysis", "pandas"],
        "roles": ("data-analyst", "research-assistant", "software-developer"),
        "industries": ("education", "research", "technology"), "difficulty": 5, "hours": (36, 60),
        "competencies": ["baseline comparison", "evaluation design", "model limitations"],
        "deliverables": ["A documented dataset", "A baseline and classifier", "An evaluation note"],
        "portfolio_evidence": ["Reproducible code", "Data-use note", "Evaluation results and limitations"],
        "scope": "Requires permissioned or openly licensed text; avoid personal student data and unsupported accuracy claims.",
    },
)


def _role_id(profile: dict) -> str | None:
    direct = profile.get("target_role_id")
    if direct in ROLE_LABELS:
        return direct
    goals = profile.get("career_goals")
    if isinstance(goals, list):
        for goal in goals:
            if isinstance(goal, dict) and goal.get("status", "active") == "active":
                identifier = goal.get("id")
                if identifier in ROLE_LABELS:
                    return identifier
                return ROLE_ALIASES.get(normalize_text(str(goal.get("title") or "")))
    return None


def _verified_skill_records(evidence: list[dict]) -> tuple[dict[str, dict], set[str]]:
    verified: dict[str, dict] = {}
    declared: set[str] = set()
    for row in evidence:
        if row.get("custom_unverified") is True:
            continue
        code = row.get("skill_taxonomy_id") or canonical_skill_id(str(row.get("skill_code") or ""))
        if not code or code not in SKILLS:
            continue
        kind = row.get("evidence_type")
        if kind in {"assessment_verified", "evidence_backed"}:
            level = row.get("proficiency_level")
            current = verified.get(code)
            if current is None or (level is not None and (current.get("proficiency_level") is None or level > current["proficiency_level"])):
                verified[code] = {"id": code, "name": SKILLS[code], "evidence_type": kind, "proficiency_level": level}
        elif kind == "self_reported":
            declared.add(code)
    return verified, declared


def _expand_missing(required: list[str], possessed: set[str]) -> list[str]:
    needed = set(required)
    pending = list(required)
    while pending:
        skill = pending.pop()
        for prerequisite in SKILL_PREREQUISITES.get(skill, ()):
            if prerequisite not in possessed and prerequisite not in needed:
                needed.add(prerequisite)
                pending.append(prerequisite)
    return sorted(needed - possessed, key=lambda item: SKILLS.get(item, item).casefold())


def _category(missing: list[str], difficulty: int) -> str:
    if not missing and difficulty <= 3:
        return "build_now"
    if len(missing) <= 2 and difficulty <= 3:
        return "build_next"
    return "future"


def recommend_projects(
    profile: dict,
    evidence: list[dict],
    projects: list[dict],
    learning_items: list[dict],
) -> dict:
    role = _role_id(profile)
    interest_industries = {
        "software-engineering": {"technology"}, "data-science": {"technology", "research"},
        "research": {"research"}, "product-design": {"technology", "education"},
        "finance": {"finance"}, "climate-tech": {"climate"},
    }
    interests = set(profile.get("preferred_industry_ids") or [])
    for interest in profile.get("career_interest_ids") or []:
        interests.update(interest_industries.get(interest, set()))
    verified, declared = _verified_skill_records(evidence)
    unmatched_unverified = sorted({
        str(row.get("skill_code") or "Unresolved custom skill").strip()[:60]
        for row in evidence
        if row.get("custom_unverified") is True
        or (row.get("evidence_type") == "self_reported" and not (row.get("skill_taxonomy_id") or canonical_skill_id(str(row.get("skill_code") or ""))))
    }, key=str.casefold)[:20]
    possessed = set(verified)
    recorded_weekly_hours = profile.get("weekly_study_hours")
    has_recorded_hours = isinstance(recorded_weekly_hours, (int, float)) and recorded_weekly_hours > 0
    weekly_hours = recorded_weekly_hours if has_recorded_hours else 4
    education = {
        "degree_id": profile.get("degree_id"), "education_level": profile.get("education_level"),
        "study_year_id": profile.get("study_year_id"),
    }
    completed_ids = {row.get("project_recommendation_id") for row in projects if row.get("status") in {"complete", "demonstrated"}}
    active_ids = {row.get("project_recommendation_id") for row in projects if row.get("status") in {"planned", "in_progress"}}
    completed_names = {normalize_text(str(row.get("title") or "")) for row in projects if row.get("status") in {"complete", "demonstrated"}}
    learning_progress = {
        "completed_tasks": sum(row.get("status") == "complete" for row in learning_items),
        "active_tasks": sum(row.get("status") == "in_progress" for row in learning_items),
        "available_weekly_hours": weekly_hours,
        "availability_source": "profile" if has_recorded_hours else "temporary_planning_assumption",
    }
    learning_by_skill: dict[str, set[str]] = {}
    for row in learning_items:
        skill_id = canonical_skill_id(str(row.get("skill_code") or ""))
        if skill_id and row.get("status") in {"planned", "in_progress", "complete"}:
            learning_by_skill.setdefault(skill_id, set()).add(row["status"])
    recommendations: dict[str, list[dict]] = {"build_now": [], "build_next": [], "future": []}
    for template in PROJECTS:
        if template["id"] in completed_ids or normalize_text(template["title"]) in completed_names:
            continue
        if template["id"] in active_ids:
            continue
        missing = _expand_missing(template["required_skills"], possessed)
        category = _category(missing, template["difficulty"])
        role_fit = bool(role and role in template["roles"])
        career = CAREER_BY_ID.get(role) if role else None
        career_skill_overlap = sorted(set(career["skills_to_explore"]) & (set(template["required_skills"]) | set(template["optional_skills"]))) if career else []
        interest_fit = sorted(interests.intersection(template["industries"]))
        # Deterministic transparent ranking: role and verified skills count positively; gaps and
        # scope difficulty are visible penalties. No market-demand or hiring data is inferred.
        score = (5 if role_fit else 0) + min(2, len(career_skill_overlap)) + 2 * len(set(template["required_skills"]) & possessed) + len(interest_fit) - 2 * len(missing) - template["difficulty"]
        low, high = template["hours"]
        estimated_weeks = {"minimum": max(1, ceil(low / weekly_hours)), "maximum": max(1, ceil(high / weekly_hours))}
        steps = []
        for skill in missing:
            resource = {
                "python": ("https://docs.python.org/3/tutorial/", "Python official tutorial"),
                "sql": ("https://www.postgresql.org/docs/current/tutorial.html", "PostgreSQL official tutorial"),
                "pandas": ("https://pandas.pydata.org/docs/getting_started/index.html", "pandas official guide"),
            }.get(skill)
            steps.append({"phase": "Learn", "title": f"Prepare {SKILLS[skill]} for this project", "skill_id": skill,
                          "description": f"Complete a focused practice task in {SKILLS[skill]} and record an artifact before starting implementation.",
                          "resource_url": resource[0] if resource else None, "resource_source": resource[1] if resource else None})
        steps.extend([
            {"phase": "Implement", "title": f"Build a bounded version of {template['title']}", "skill_id": None, "description": template["scope"], "resource_url": None, "resource_source": None},
            {"phase": "Demonstrate", "title": "Prepare portfolio evidence", "skill_id": None,
             "description": "Publish or privately share the artifact, explain decisions, cite inputs, and list limitations.", "resource_url": None, "resource_source": None},
        ])
        rationale = []
        if role_fit:
            rationale.append(f"Mapped to your target role: {ROLE_LABELS[role]}.")
        elif role:
            rationale.append("This is an adjacent or foundational project; the current catalog does not map it directly to your target role.")
        else:
            rationale.append("No standardized target role is recorded, so career relevance is uncertain.")
        if interest_fit:
            rationale.append("Matches recorded industry interests: " + ", ".join(interest_fit) + ".")
        if career_skill_overlap:
            rationale.append("Develops catalog exploration topics for this role: " + ", ".join(SKILLS.get(skill, skill) for skill in career_skill_overlap) + ". These are not stated as hiring requirements.")
        rationale.append("Career relevance describes transferable competencies, not hiring outcomes.")
        related_skills = set(template["required_skills"]) | set(template["optional_skills"])
        learning_status = {
            skill: ("activity_completed_skill_still_unverified" if "complete" in learning_by_skill.get(skill, set())
                    else "in_progress" if "in_progress" in learning_by_skill.get(skill, set())
                    else "planned" if "planned" in learning_by_skill.get(skill, set()) else "not_started")
            for skill in missing
        }
        progress_bonus = min(1, sum(status in {"in_progress", "activity_completed_skill_still_unverified"} for status in learning_status.values()))
        score += progress_bonus
        rec = {
            "id": template["id"], "title": template["title"], "summary": template["summary"],
            "target_role": ROLE_LABELS.get(role) if role else None,
            "category": category, "rank_score": score, "required_skills": [{"id": code, "name": SKILLS[code]} for code in template["required_skills"]],
            "optional_skills": [{"id": code, "name": SKILLS[code]} for code in template["optional_skills"]],
            "possessed_skills": [verified[code] for code in sorted(related_skills) if code in verified],
            "missing_skills": [{"id": code, "name": SKILLS[code], "learning_status": learning_status[code]} for code in missing],
            "declared_unverified_skills": [{"id": code, "name": SKILLS[code], "evidence_type": "self_reported"} for code in sorted(declared.intersection(related_skills))],
            "skills_to_acquire": [{"id": code, "name": SKILLS[code], "learning_status": learning_status[code]} for code in missing],
            "learning_progress_bonus": progress_bonus,
            "dependencies": [{"skill_id": code, "requires": list(SKILL_PREREQUISITES.get(code, ()))} for code in template["required_skills"]],
            "difficulty": template["difficulty"], "estimated_hours": {"minimum": low, "maximum": high},
            "estimated_weeks": estimated_weeks,
            "duration_assumptions": (f"Bounded student scope; {low}–{high} focused hours, using your recorded availability of about {weekly_hours:g} hours per week. Range excludes external review delays."
                                      if has_recorded_hours else f"Bounded student scope; {low}–{high} focused hours. Week range temporarily assumes 4 hours per week because no availability is recorded; adjust it in your profile. Range excludes external review delays."),
            "deliverables": template["deliverables"], "portfolio_evidence": template["portfolio_evidence"],
            "competencies": template["competencies"], "career_relevance": rationale,
            "career_skill_overlap": [{"id": code, "name": SKILLS.get(code, code)} for code in career_skill_overlap],
            "learning_tasks": steps, "education_context": education,
            "learning_progress": learning_progress,
            "uncertainty": ["Only assessment-verified and project evidence-backed canonical skills count as possessed.",
                            "Self-reported canonical skills are shown separately; custom or unresolved entries are not matched."],
        }
        recommendations[category].append(rec)
    for group in recommendations.values():
        group.sort(key=lambda item: (-item["rank_score"], item["difficulty"], item["estimated_hours"]["minimum"], item["title"].casefold()))
    # Surface a manageable, diverse set in each stage; a separate whole-catalog list feeds comparison.
    all_items = sorted((item for group in recommendations.values() for item in group),
                       key=lambda item: (-item["rank_score"], item["difficulty"], item["title"].casefold()))
    return {
        "target_role": {"id": role, "name": ROLE_LABELS[role]} if role else None,
        "verified_skills": list(verified.values()),
        "declared_unverified_skills": [{"id": code, "name": SKILLS[code]} for code in sorted(declared)],
        "unmatched_unverified_skills": unmatched_unverified,
        "education": education,
        "completed_project_ids": sorted(item for item in completed_ids if item),
        "current_project_ids": sorted(item for item in active_ids if item),
        "learning_progress": learning_progress,
        "recommendations": {key: value[:3] for key, value in recommendations.items()},
        "comparison_catalog": all_items,
        "ranking_policy": "Deterministic role fit + verified skill overlap + recorded industry interest + a capped learning-activity progress tie-breaker − explicit prerequisite gaps − project difficulty. Learning completion never verifies a skill. No market-demand, salary, or hiring outcomes are used.",
    }
