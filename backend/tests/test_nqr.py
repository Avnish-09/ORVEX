from datetime import date

from app.intelligence.nqr import qualification_references_for_role


def test_data_analyst_uses_current_source_linked_indian_qualifications():
    refs = qualification_references_for_role("Data Analyst", as_of=date(2026, 11, 30))

    assert {ref["record_id"] for ref in refs} == {"14732", "11977"}
    assert all(ref["source_url"].startswith("https://www.nqr.gov.in/qualifications/") for ref in refs)
    assert all(date.fromisoformat(ref["valid_through"]) >= date(2026, 11, 30) for ref in refs)


def test_expired_qualification_is_not_returned():
    refs = qualification_references_for_role("Data Analyst", as_of=date(2028, 1, 1))

    assert "11977" not in {ref["record_id"] for ref in refs}
    assert "14732" in {ref["record_id"] for ref in refs}


def test_non_india_country_and_unmatched_roles_return_no_nqr_records():
    assert qualification_references_for_role("Data Analyst", country_code="US") == []
    assert qualification_references_for_role("Marine Biologist", country_code="IN") == []


def test_data_science_reference_is_role_specific():
    refs = qualification_references_for_role("Data Scientist")

    assert [ref["record_id"] for ref in refs] == ["14625"]
    assert refs[0]["pathway_terms"] == ("Chief Data Officer",)
