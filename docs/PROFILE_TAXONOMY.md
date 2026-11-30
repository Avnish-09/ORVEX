# ORVEX profile taxonomy

ORVEX profile selections use the deterministic registry in `backend/app/intelligence/taxonomy.py`. The public read-only endpoint is `GET /api/v1/taxonomy/{kind}?query=...`. It returns stable identifiers, canonical labels, categories, aliases, match scores and a match state. Matching is local and inexpensive; fuzzy results are suggestions and are never silently accepted.

The shared React `TaxonomySelect` provides keyboard operation, accessible combobox/listbox semantics, removable multi-select values and responsive chips. Custom entries keep a `custom:` ID and are visibly marked unverified. They are excluded from canonical opportunity matching and roadmap generation until mapped to a taxonomy item.

## Data compatibility

Migration `202611300020_profile_taxonomy.sql` is additive. It adds canonical profile and skill identifiers while retaining the existing free-text fields and arrays. Only exact, known legacy values are backfilled. Unknown self-reported skills are marked `custom_unverified`; source text remains untouched. Project demonstrations use canonical IDs where supplied and keep legacy labels as unverified evidence records.

Apply this migration before deploying the updated frontend/API. It has not been applied to any remote Supabase project from this change. Existing values that do not have an unambiguous catalog match remain in their original fields and require student clarification before a canonical roadmap can be created.

## Catalog scope and extension

The initial registry covers common student skills, roles, career-interest areas, Indian undergraduate/postgraduate degree labels, common engineering branches, study years, experience levels and industries. Country, currency, education system and location remain profile data and are not used as taxonomy IDs. Extend the backend registry deliberately as ORVEX adds new validated terms; aliases should point to one canonical ID.
