# ORVEX

**Your career. Your direction. Your future.**

ORVEX is an India-first, globally extensible career intelligence workspace for students and early-career talent. This repository contains the product documentation, the approved design reference, a React/Vite frontend, a FastAPI API, and additive Supabase schema migrations.

## Current implementation

- Public landing page and career-path exploration before signup.
- Public career search backed by the European Commission's ESCO occupation classification, with source links and loading/empty/error states.
- Supabase email/password signup and sign-in, with protected authenticated workspace routes.
- Editable onboarding and settings for country/currency, education system/level, degree, institution, academic year, city/state, career interests, self-reported skills, project context, experience, learning preferences, weekly study hours and career goals.
- Editorial Career Intelligence Cockpit with explicit self-reported, assessment-verified and evidence-backed skill categories.
- Decision Duel ESCO role comparisons, exact-label evidence comparisons, preparation scenarios, and an accessible offer-probability unavailable state. No outcome curves are invented.
- Private CRUD for self-reported skills, projects and learning steps, with source-aware evidence categories and visible empty/error/success states.
- Self-reported skill levels are declarations distinct from assessment-verified or evidence-backed skills. Deterministic gap analysis requires explicit proficiency.
- Verified opportunity browsing with country/remote/eligibility filters, explainable skill overlap, application events and follow-up tracking. No opportunity source is connected, so the list is empty until verified records exist.
- Persisted deterministic skill assessments with DB-side grading and foundational evidence, roadmap activities, project milestones and explicit demonstration evidence.
- Evidence-based career readiness with source-linked ESCO role requirements; no universal score is inferred.
- Editable saved resume versions with source references, review approval, PDF export and consented AI suggestions from completed project records.
- FastAPI health/config, public ESCO search and profiles, JWT-validated workspace routes, consented career explanations and resume bullet suggestions.
- Gemini/Groq/OpenRouter zero-cost-only orchestration, structured validation, persistent shared daily quotas, metadata-only usage records and a process-local response cache. Live provider eligibility is account-specific and documented in [AI integration](docs/AI_INTEGRATION.md).
- Source-linked private outreach drafts, Gmail compose handoff, application follow-up dates and date-derived in-app notifications. ORVEX does not send mail; OAuth sending and reply tracking are not configured.
- Additive Supabase tables with row-level security. Existing `public.student_data` was left unchanged.

M4 remains in progress: no authorized opportunity feed or calibrated offer outcomes are connected, India-specific role progression/labor sources remain unavailable, and Groq's live catalog/request could not be verified from this network. The new M5 onboarding/integration work is implemented locally but awaits final browser/authenticated verification. Public deployment is intentionally not configured; see [production readiness](docs/PRODUCTION_READINESS.md) and [M4–M6 milestones](docs/IMPLEMENTATION_MILESTONES.md). No sample student metrics, listings, or offer probabilities are shown as real.

## Stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS 4, React Router.
- API: FastAPI, Pydantic, HTTPX.
- Data/auth: Supabase Auth and PostgreSQL with RLS.
- Product/design reference: [Approved ORVEX Figma file](https://www.figma.com/design/vzcd5oqWc40f3yjVTaceb6/ORVEX---Career-Intelligence-Cockpit).

## Local setup

Requirements: Node.js 20+ and `uv` with a supported Python runtime.

1. Copy `.env.example` to `.env` only if you are setting up a new environment. Existing `.env` is ignored by Git and must not be committed.
2. Configure the Supabase URL and publishable key in the four existing Supabase variables (`VITE_…` for the browser, non-prefixed for the API). Provider secrets stay server-side.
3. Install frontend packages: `npm install --prefix frontend`.
4. Install API packages: `uv sync --project backend`.
5. Start the API: `uv run --project backend uvicorn app.main:app --app-dir backend --reload`.
6. Start the frontend in another terminal: `npm run dev`.

The API health endpoint is `/health`; OpenAPI docs are at `/api/docs`. The frontend development server uses port 5173.

## Checks

- Frontend build: `npm run build`.
- Frontend tests: `npm run test:frontend`.
- API tests: `npm run test:backend`.

## Data and privacy

India (`IN`) and INR are configurable defaults, not global business-logic constants. Personal profile data is protected by Supabase RLS. AI requests require explicit consent and send only the target role, saved career goal and bounded categorized skill labels; selected project text is sent only for explicitly requested resume suggestions. The Google Free Tier disclosure appears before submission. No live opportunity source is connected, so opportunity results remain empty until a verified source is configured. See [testing status](docs/TESTING.md) and [M4 milestones](docs/IMPLEMENTATION_MILESTONES.md).

## Submission notes

See [docs/SUBMISSION.md](docs/SUBMISSION.md) for an evidence-based implementation summary and [docs/IMPLEMENTATION_MILESTONES.md](docs/IMPLEMENTATION_MILESTONES.md) for the current build log. Skill invocation records are maintained in [docs/DEVELOPMENT_SKILLS.md](docs/DEVELOPMENT_SKILLS.md). Public repository publication, screenshots and demo recording have not been performed.
