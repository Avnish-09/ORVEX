"""Curated, source-linked Indian qualification records from NCVET's NQR."""

from datetime import date
from typing import Any

_NQR_RECORDS: tuple[dict[str, Any], ...] = (
    {
        "record_id": "14732",
        "title": "NQR qualification record for Data Analyst (NSQF Level 5)",
        "sector": "IT-ITeS",
        "nsqf_level": "5",
        "valid_through": "2028-10-07",
        "source_updated": "2026-11-16",
        "aliases": ("data analyst", "business analyst", "business intelligence"),
        "pathway_terms": ("Business Analyst (BA)", "Senior BA", "Lead BA", "Principal BA"),
        "source_url": "https://www.nqr.gov.in/qualifications/14732",
    },
    {
        "record_id": "11977",
        "title": "Fundamentals of Data Visualization with Tableau",
        "sector": "IT-ITeS",
        "nsqf_level": "4.5",
        "valid_through": "2027-08-27",
        "source_updated": "2026-11-24",
        "aliases": ("data analyst", "business intelligence", "data visualization", "tableau"),
        "pathway_terms": (
            "Data analyst", "BI analyst", "Data visualization specialist", "Tableau developer", "Data scientist",
        ),
        "source_url": "https://www.nqr.gov.in/qualifications/11977",
    },
    {
        "record_id": "14625",
        "title": "Data Scientist qualification record (NSQF Level 6)",
        "sector": "IT-ITeS",
        "nsqf_level": "6",
        "valid_through": "2028-10-07",
        "source_updated": "2026-11-24",
        "aliases": ("data scientist", "data science"),
        "pathway_terms": ("Chief Data Officer",),
        "source_url": "https://www.nqr.gov.in/qualifications/14625",
    },
)


def qualification_references_for_role(
    role: str,
    country_code: str = "IN",
    as_of: date | None = None,
) -> list[dict[str, Any]]:
    """Return current NQR links for an exact, curated role keyword match.

    Records stay links with short factual metadata; they are not represented as
    employer requirements or as a universal career ladder.
    """
    if country_code.strip().upper() != "IN":
        return []

    normalized = " ".join(role.casefold().replace("-", " ").split())
    today = as_of or date.today()
    matches = []
    for record in _NQR_RECORDS:
        valid_through = date.fromisoformat(record["valid_through"])
        if valid_through < today:
            continue
        aliases = record["aliases"]
        if not any(alias in normalized for alias in aliases):
            continue
        matches.append({key: value for key, value in record.items() if key not in {"aliases"}})
    return matches
