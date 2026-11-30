"""Small deterministic profile taxonomies shared by every ORVEX workflow."""
from __future__ import annotations

import re
import unicodedata
from difflib import SequenceMatcher

from app.intelligence.career_catalog import role_options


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
        _item("programming", "Programming Fundamentals", "Programming", "coding fundamentals"),
        _item("research-methods", "Research Methods", "Research", "research methodology"),
        _item("excel", "Microsoft Excel", "Productivity", "excel", "ms excel"),
        _item("pandas", "Pandas", "Data", "python pandas"),
        _item("statistics", "Statistics", "Data", "statistical analysis"),
        _item("java", "Java", "Programming", "java programming"),
        _item("c", "C Programming", "Programming", "c language"),
        _item("git", "Git", "Software tools", "version control"),
        _item("html-css", "HTML and CSS", "Web development", "html", "css", "html css"),
        _item("accessibility", "Digital Accessibility", "Web development", "web accessibility", "a11y"),
        _item("databases", "Database Fundamentals", "Data", "database design"),
        _item("api-design", "API Design", "Software engineering", "rest api"),
        _item("testing", "Software Testing", "Software engineering", "qa", "test automation"),
        _item("cybersecurity", "Cybersecurity Fundamentals", "Technology", "information security"),
        _item("cloud-computing", "Cloud Computing Fundamentals", "Technology", "cloud"),
        _item("networking", "Computer Networking", "Technology", "networks"),
        _item("linux", "Linux", "Technology", "linux administration"),
        _item("data-visualization", "Data Visualization", "Data", "data viz"),
        _item("power-bi", "Power BI", "Data", "microsoft power bi"),
        _item("mathematics", "Mathematics", "Quantitative", "math"),
        _item("accounting", "Accounting Principles", "Finance", "accounting"),
        _item("bookkeeping", "Bookkeeping", "Finance", "accounts keeping"),
        _item("tax-compliance", "Tax Compliance Fundamentals", "Finance", "taxation"),
        _item("auditing", "Audit Fundamentals", "Finance", "audit"),
        _item("financial-analysis", "Financial Analysis", "Finance", "finance analysis"),
        _item("financial-modeling", "Financial Modelling", "Finance", "financial modeling"),
        _item("business-analysis", "Business Analysis", "Business", "business analyst"),
        _item("product-management", "Product Management", "Product", "product strategy"),
        _item("project-management", "Project Management", "Business", "project coordination"),
        _item("ux-design", "UX Design", "Design", "user experience design"),
        _item("user-research", "User Research", "Design", "ux research"),
        _item("visual-design", "Visual Design", "Design", "graphic design"),
        _item("writing", "Professional Writing", "Communication", "technical writing", "copywriting"),
        _item("digital-marketing", "Digital Marketing Fundamentals", "Marketing", "online marketing"),
        _item("communication", "Communication", "Professional"),
        _item("human-resources", "Human Resources Fundamentals", "Business", "hr"),
        _item("data-privacy", "Data Privacy Fundamentals", "Professional", "privacy"),
        _item("operations", "Operations Fundamentals", "Business", "operations management"),
        _item("supply-chain", "Supply Chain Fundamentals", "Business", "logistics"),
        _item("procurement", "Procurement Fundamentals", "Business", "purchasing"),
        _item("cad", "Computer-Aided Design", "Engineering", "computer aided design"),
        _item("civil-engineering", "Civil Engineering Fundamentals", "Engineering", "civil design"),
        _item("mechanical-design", "Mechanical Design Fundamentals", "Engineering", "mechanical engineering design"),
        _item("electrical-circuits", "Electrical Circuits Fundamentals", "Engineering", "electrical engineering"),
        _item("electronics", "Electronics Fundamentals", "Engineering", "electronics"),
        _item("lab-techniques", "Laboratory Methods", "Science", "lab techniques"),
        _item("clinical-research", "Clinical Research Fundamentals", "Healthcare", "clinical trial operations"),
        _item("public-health", "Public Health Fundamentals", "Healthcare", "population health"),
        _item("agriculture", "Agriculture Fundamentals", "Agriculture", "agricultural science"),
        _item("sustainability", "Sustainability Fundamentals", "Environment", "sustainability reporting"),
        _item("environmental-science", "Environmental Science Fundamentals", "Environment", "environmental studies"),
        _item("gis", "Geographic Information Systems", "Geospatial", "gis", "geospatial analysis"),
        _item("teaching", "Teaching Practice", "Education", "pedagogy"),
        _item("curriculum-design", "Curriculum Design", "Education", "learning design"),
        _item("food-science", "Food Science Fundamentals", "Science", "food technology"),
        _item("law-basics", "Legal Research Fundamentals", "Law", "legal research"),
        _item("compliance", "Compliance Fundamentals", "Governance", "regulatory compliance"),
    ],
    "career_interest": [
        _item("software-engineering", "Software Engineering", "Technology", "software development"),
        _item("data-science", "Data Science", "Technology", "data analytics"),
        _item("research", "Research", "Research"),
        _item("product-design", "Product Design", "Design", "ux design", "user experience"),
        _item("finance", "Finance", "Business", "fintech"),
        _item("climate-tech", "Climate Technology", "Climate", "climate tech"),
    ],
    "target_role": role_options(),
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
