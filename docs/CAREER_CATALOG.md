# ORVEX India-first career catalog

Reviewed: 2026-11-30 · Catalog version: `india-careers-2026.1`

## Scope

ORVEX now maintains a first-party, country-keyed career catalog for India. The initial curated set contains 53 common student-facing profiles across technology, finance, engineering, healthcare and life sciences, research, education, public service and law, design and media, business operations, agriculture, food, environment and geospatial work. This is a useful launch catalog, not an exhaustive inventory of every occupation in India.

The source of truth is `backend/app/intelligence/career_catalog.py`; migration `20261130132037_india_career_catalog.sql` seeds the same version into Supabase. The catalog has canonical IDs, names, aliases, sector/family, short descriptions, skill topics to explore, example education routes, adjacent directions, regulatory cautions, source references, version and review date. The profile taxonomy reuses these canonical role IDs for autocomplete and planning.

## Sources and interpretation

- [National Classification of Occupations 2015, Volume II-A](https://www.ncs.gov.in/Documents/National%20Classification%20of%20Occupations%20_Vol%20II-A-%202015.pdf) grounds Indian occupational groupings and descriptions. It is an older edition and does not establish current demand or hiring requirements.
- [National Career Service](https://www.ncs.gov.in/) provides the government career-service portal context. The [Accountant role record, NCO 2411.0100](https://www.ncs.gov.in/content-repository/Lists/NCO%20Job%20Roles/attachments/4271/2411.0100.pdf) presents one progression as indicative; ORVEX does not generalize it to other roles.
- [NCVET National Qualification Register](https://nqr.gov.in/qualifications-search) is linked for qualification records and progression where the record is relevant. Eligibility remains qualification-specific and must be rechecked at the source.
- [NSDC Sector Skill Councils](https://nsdcindia.org/sector-skill-councils) informs Indian sector grouping.

The role-specific summaries, topic tags, example education routes and adjacent directions are ORVEX-authored planning aids. Topic tags are explicitly exploratory, not mandatory skills or validated hiring criteria. Education routes are examples, not eligibility determinations. Regulated careers retain a caution to check current regulator and institution rules. No salary, demand, employment outcome, opportunity listing, or probability data was imported.

Public discussion forums were not used as the core source: anecdotal posts cannot substantiate occupation classifications or eligibility. They may be considered later as separately labeled, non-authoritative student-experience context with moderation and privacy safeguards.

## Storage and access

The additive migration creates `orvex_career_sources` and `orvex_career_catalog`, with a composite country/role key so future countries can use independent identifiers. Browser roles receive `SELECT` only, and RLS exposes active records only. The catalog is seeded on the `orvex-staging` project; no production database was modified. The API uses the database catalog when available and deterministic in-code data as an availability fallback.

Country defaults remain configurable. Search and profile resolution use canonical ORVEX role IDs while legacy explicit ESCO lookups remain supported for backward compatibility. Decision Duel, career insight and career assistant resolve selected roles against the first-party catalog. Project Mentor uses skill-topic overlap only as a small explainable ranking signal; it does not interpret topic overlap as hiring demand.

## Maintenance

Review occupational sources and role coverage before each catalog version. Add a role only with source references and an explicit distinction between sourced facts and ORVEX planning guidance. Refresh regulated-career cautions and country mappings before making eligibility claims. Keep source access/redistribution terms under review; this catalog contains curated records and links, not copied listing feeds.
