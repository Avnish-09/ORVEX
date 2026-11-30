from dataclasses import dataclass

from app.intelligence.taxonomy import canonical_skill_id


@dataclass(frozen=True)
class SkillEvidence:
    skill_code: str
    evidence_type: str
    proficiency: int | None = None
    skill_taxonomy_id: str | None = None
    custom_unverified: bool = False


@dataclass(frozen=True)
class RequiredSkill:
    skill_code: str
    importance: int
    required_proficiency: int
    prerequisites: tuple[str, ...] = ()


def analyze_skill_gaps(
    required: list[RequiredSkill],
    evidence: list[SkillEvidence],
) -> dict[str, list[dict[str, str | int | None]]]:
    """Compare explicit proficiency levels; evidence presence alone is not a level."""
    by_code: dict[str, list[SkillEvidence]] = {}
    for item in evidence:
        if item.custom_unverified:
            continue
        canonical = item.skill_taxonomy_id or canonical_skill_id(item.skill_code)
        if canonical:
            by_code.setdefault(canonical.casefold(), []).append(item)

    gaps: list[dict[str, str | int | None]] = []
    strengths: list[dict[str, str | int | None]] = []
    for requirement in required:
        canonical_requirement = canonical_skill_id(requirement.skill_code) or requirement.skill_code.casefold()
        records = by_code.get(canonical_requirement.casefold(), [])
        levels = [record.proficiency for record in records if record.proficiency is not None]
        current = max(levels) if levels else None
        evidence_kinds = sorted({record.evidence_type for record in records})
        item = {
            "skill_code": requirement.skill_code,
            "current_proficiency": current,
            "required_proficiency": requirement.required_proficiency,
            "importance": requirement.importance,
            "evidence_types": ", ".join(evidence_kinds) if evidence_kinds else "none",
        }
        if current is not None and current >= requirement.required_proficiency:
            strengths.append(item)
        else:
            gaps.append(item)
    gaps.sort(key=lambda item: (-(int(item["importance"]) * (int(item["required_proficiency"]) - int(item["current_proficiency"] or 0))), str(item["skill_code"]).casefold()))
    return {"gaps": gaps, "strengths": strengths}
