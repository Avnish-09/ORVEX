"""Small deterministic profile taxonomies shared by every ORVEX workflow."""
from __future__ import annotations

import re
import unicodedata
from difflib import SequenceMatcher


def _item(identifier: str, name: str, category: str, *aliases: str) -> dict:
    return {"id": identifier, "name": name, "category": category, "aliases": list(aliases)}


TAXONOMY: dict[str, list[dict]] = {
    "skill": [
        _item("python", "Python", "Programming", "py", "python programming"),
        _item("machine-learning", "Machine Learning", "AI & Data", "ml", "machine learning"),
        _item("sql", "SQL", "Data", "structured query language"),
        _item("data-analysis", "Data Analysis", "Data", "data analytics"),
        _item("javascript", "JavaScript", "Programming", "js", "ecmascript"),
        _item("typescript", "TypeScript", "Programming", "ts"),
        _item("react", "React", "Programming", "reactjs", "react.js"),
        _item("communication", "Communication", "Professional"),
        _item("research-methods", "Research Methods", "Research", "research methodology"),
        _item("excel", "Microsoft Excel", "Productivity", "excel", "ms excel"),
        _item("pandas", "Pandas", "Data", "python pandas"),
        _item("statistics", "Statistics", "Data", "statistical analysis"),
    ],
    "career_interest": [
        _item("software-engineering", "Software Engineering", "Technology", "software development"),
        _item("data-science", "Data Science", "Technology", "data analytics"),
        _item("research", "Research", "Research"),
        _item("product-design", "Product Design", "Design", "ux design", "user experience"),
        _item("finance", "Finance", "Business", "fintech"),
        _item("climate-tech", "Climate Technology", "Climate", "climate tech"),
    ],
    "target_role": [
        _item("software-developer", "Software Developer", "Technology", "software engineer", "software development engineer", "sde"),
        _item("data-analyst", "Data Analyst", "Technology", "business analyst"),
        _item("research-assistant", "Research Assistant", "Research"),
        _item("product-designer", "Product Designer", "Design", "ux designer"),
        _item("product-manager", "Product Manager", "Product", "pm"),
    ],
    "degree": [
        _item("btech", "B.Tech", "Undergraduate", "bachelor of technology"),
        _item("be", "B.E.", "Undergraduate", "bachelor of engineering"),
        _item("bsc", "B.Sc.", "Undergraduate", "bachelor of science"),
        _item("ba", "B.A.", "Undergraduate", "bachelor of arts"),
        _item("bcom", "B.Com.", "Undergraduate", "bachelor of commerce"),
        _item("mtech", "M.Tech", "Postgraduate", "master of technology"),
        _item("msc", "M.Sc.", "Postgraduate", "master of science"),
        _item("mba", "MBA", "Postgraduate", "master of business administration"),
        _item("phd", "Ph.D.", "Doctoral", "doctor of philosophy"),
    ],
    "branch": [_item(code, label, "Engineering") for code, label in [
        ("computer-science", "Computer Science"), ("information-technology", "Information Technology"),
        ("electronics", "Electronics and Communication"), ("mechanical", "Mechanical Engineering"),
        ("electrical", "Electrical Engineering"), ("civil", "Civil Engineering"),
        ("chemical", "Chemical Engineering"), ("biotechnology", "Biotechnology"),
    ]],
    "study_year": [_item(f"year-{n}", f"Year {n}", "Academic year", f"year {n}") for n in range(1, 7)] + [_item("recent-graduate", "Recent graduate", "Academic year", "graduate")],
    "experience_level": [_item(code, label, "Experience") for code, label in [("student", "Student"), ("internship", "Internship experience"), ("entry-level", "Entry level"), ("experienced", "Experienced")]],
    "industry": [_item(code, label, "Industry", *aliases) for code, label, aliases in [
        ("technology", "Technology", ("tech", "IT")), ("finance", "Finance", ("banking", "fintech")),
        ("healthcare", "Healthcare", ("health tech",)), ("education", "Education", ("edtech",)),
        ("climate", "Climate and Energy", ("climate tech", "renewable energy")),
        ("research", "Research", ("academia",)), ("consulting", "Consulting", ()),
    ]],
}


def normalize_text(value: str) -> str:
    folded = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().casefold()
    return re.sub(r"[^a-z0-9]+", " ", folded).strip()


def search_taxonomy(kind: str, query: str = "", limit: int = 12) -> dict:
    entries = TAXONOMY.get(kind)
    if entries is None:
        return {"kind": kind, "items": [], "match": "unknown_kind"}
    needle = normalize_text(query)
    if not needle:
        return {"kind": kind, "items": entries[:limit], "match": "catalog"}
    scored: list[tuple[float, dict]] = []
    for entry in entries:
        labels = [entry["name"], *entry["aliases"]]
        score = max((1.0 if needle == normalize_text(label) else SequenceMatcher(None, needle, normalize_text(label)).ratio() for label in labels), default=0)
        if any(normalize_text(label).startswith(needle) for label in labels):
            score = max(score, .86)
        if score >= .52:
            scored.append((score, entry))
    scored.sort(key=lambda pair: (-pair[0], pair[1]["name"].casefold()))
    results = [dict(entry, match_score=round(score, 3)) for score, entry in scored[:limit]]
    exact = [score for score, _ in scored if score == 1]
    ambiguous = len(scored) > 1 and scored[0][0] < .92 and scored[0][0] - scored[1][0] < .08
    match = "exact" if exact else "ambiguous" if ambiguous else "suggestions" if results else "unmatched"
    return {"kind": kind, "items": results, "match": match}


def resolve_known_skill(value: str) -> dict | None:
    result = search_taxonomy("skill", value, 5)
    if result["match"] == "exact" and result["items"]:
        return result["items"][0]
    return None


def canonical_skill_id(value: str) -> str | None:
    """Resolve only an exact name, alias, or canonical identifier; never fuzzily coerce data."""
    key = normalize_text(value)
    if key.endswith(" fundamentals"):
        key = key.removesuffix(" fundamentals")
    for item in TAXONOMY["skill"]:
        if key in {normalize_text(item["id"]), normalize_text(item["name"]), *(normalize_text(alias) for alias in item["aliases"])}:
            return item["id"]
    return None
