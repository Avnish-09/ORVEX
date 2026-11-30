# API Documentation

The FastAPI OpenAPI document is served at `/api/docs` during development.

## Authentication

Private endpoints require `Authorization: Bearer <Supabase access token>`. The API validates the token with Supabase Auth, scopes data access to its subject, and returns `401` for expired or invalid sessions. Supabase RLS is the database-level boundary.

## Implemented API routes

| Prefix | Purpose |
|---|---|
| `/health` | API process health |
| `/api/v1/config` | Configurable locale defaults (`IN`, `INR` by default) |
| `/api/v1/careers?query=...` | Public search of the official European Commission ESCO occupation taxonomy (v1.2.0) |
| `/api/v1/careers/profile?uri=...` | Public canonical occupation profile, including taxonomy-linked skills when supplied |
| `/api/v1/career-twin` | Authenticated student's evidence ledger grouped by provenance |
| `/api/v1/opportunities` | Authenticated results; empty until a verified source is configured |
| `/api/v1/decision-duel/offer-timeline` | Authenticated insufficient-data probability state |
| `/api/v1/ai/status` | Authenticated safe provider configuration (does not claim live health) |
| `POST /api/v1/ai/career-explanation` | Authenticated, explicit-consent role explanation from bounded RLS-scoped Career Twin summaries; response includes deterministic `context_used` provenance |
| `POST /api/v1/ai/resume-bullet` | Authenticated, explicit-consent suggestion from one selected completed project |
| `/api/v1/assessments/catalog` | Public deterministic assessment catalog |
| `/api/v1/assessments/{skill_code}/questions` | Authenticated assessment question set |
| `POST /api/v1/assessments/{skill_code}/submit` | Persist and deterministically grade an assessment through a database RPC |
| `/api/v1/assessments/history` | Authenticated student's RLS-scoped assessment history |

Projects, self-reported skill evidence, learning records, roadmaps, resumes, application status changes and profile onboarding use the Supabase client directly under RLS. The verified-opportunity table has no connected source feed yet, so the UI correctly shows an empty state instead of sample listings. The Offer Timeline intentionally returns insufficient data until calibration evidence exists.

The career explanation endpoint scopes reads through the student's Supabase access token and reports which data groups were actually included in `context_used`. It includes bounded profile, evidence, assessment, learning, project, resume-status and application summaries; it excludes resume body text and common email/phone patterns. These summaries still contain user-authored content, so students must review the consent disclosure before requesting external model processing. Browser database operations carry the user's Supabase session so RLS remains the data authorization boundary. Provider credentials, raw prompts and secrets are never returned to clients.
