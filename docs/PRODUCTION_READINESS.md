# ORVEX Production Readiness

Updated 2026-11-30. This is a preparation checklist, not a deployment claim.

## Current deployment state

- No public frontend or API deployment has been created.
- No domain, paid host, subscription or provider billing change has been purchased.
- The frontend is a Vite static build; the API is FastAPI. Supabase Auth/Postgres remains the data and identity service.
- API CORS origins are configurable with `CORS_ORIGINS` (JSON array). Production mode disables FastAPI docs/OpenAPI and applies baseline security headers including HSTS. Set the exact deployed frontend origin and use an HTTPS reverse proxy before release; production runtime and TLS behavior are not yet verified.
- A root `vercel.json` is prepared for the Vite frontend build output, SPA deep links and baseline security headers. Configure the Vercel project to use the repository root, supply `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_URL`, and configure matching backend `CORS_ORIGINS`. No Vercel project/deployment was created. See [Vercel's SPA rewrite guidance](https://vercel.com/docs/frameworks/frontend/vite).
- `frontend/package-lock.json` was generated from the existing local npm cache; Vercel installation uses `npm ci`. A fresh npm advisory check still requires registry access.
- An empty Supabase staging project has received all current schema migrations through migration 019 and passed a live RLS/grant audit. It has no disposable auth user yet, so authenticated browser validation still requires a student-operated staging signup/account. The production `.env` was left pointing at the existing production project.
- `GET /health` is a process health check, not a dependency or provider readiness probe.
- Local `.env` remains ignored by Git. `.env.example` is the setup contract; provider keys belong only in server-side environment variables.

## Required before a public release

1. Create separate staging and production Supabase projects; configure redirect URLs, email confirmation, SMTP and allowed origins for the final domains.
2. Apply and verify additive migrations in a staging project, exercise ownership/RLS with two test users, then run the same migrations in production after backup.
3. Configure only the Gemini, Groq and OpenRouter credentials needed for zero-cost models. Verify each account's current quota independently. Never set paid-model or monthly-budget overrides.
4. Host the Vite build and FastAPI API on approved free tiers. Set the frontend API origin and CORS allowlist. Enforce HTTPS and security headers at the edge. Confirm free-tier limits and sleeping/cold-start behavior before choosing hosts.
5. Add uptime and error monitoring with PII-safe logs. Do not log prompts, full provider responses, email addresses, tokens or resume bodies.
6. Configure automated encrypted Supabase backups and rehearse restore into a separate project. No restore drill has been completed.
7. Run production dependency, secret, RLS, accessibility, performance and authenticated browser checks. Fix all critical/high findings before launch.
8. Obtain a redistribution-safe opportunity feed and an India-relevant role/labor-market source before presenting live opportunity or local-market coverage.
9. If Gmail API send/reply tracking is approved later, configure Google OAuth consent, least-privilege scopes, verification and token storage. Current ORVEX only makes user-authored drafts and opens Gmail compose; it sends no mail.
10. Complete authenticated end-to-end checks with a dedicated disposable test account. No test account has been created in the connected student database.

## Prepared environment variables

The checked-in `.env.example` documents current Supabase, API, provider, locale, quota and zero-cost controls. Google OAuth/Gmail variables are intentionally absent because that integration is not configured. Never place frontend-visible provider secrets behind a `VITE_` prefix.

## Recovery and operations

- Database backup and restore: not yet configured or verified.
- Monitoring/alerting: not yet configured.
- Public deployment: intentionally not performed; explicit user approval is required after the above release gates.
- Incident response: revoke exposed provider credentials in their source console, rotate server environment values, review metadata-only logs, and assess whether student data was accessed. No credential values belong in issue reports or chat.

## Staging migration update — 2026-11-30

The user-provided staging project now has the repository schema through migration 019 (19 migration records), and all 16 public tables have RLS enabled. The existing production project also records migration 019 and has RLS enabled on all 17 public tables. Migration 019 explicitly restricts SECURITY DEFINER execution grants. No student/test data was created. Authenticated two-user isolation still needs a disposable staging account and end-to-end run.

### Latest staging-only schema and security refresh

The empty user-provided staging project was advanced additively through migrations 020 (`profile_taxonomy`), 021 (`project_mentor`) and 022 (`project_roadmap_fk_index`), for 22 ledger entries. Production was not modified during this pass. Current advisors report no health issues and no unindexed foreign keys. They still report two INFO lints on RLS-enabled quota tables with no policies (direct browser grants are revoked) and four authenticated SECURITY DEFINER RPC notices. Definitions were checked for empty `search_path`, `auth.uid()` checks, and intended grants, but cross-user abuse behavior is unverified.

The Vercel Services file now includes a frontend SPA fallback plus baseline CSP/HSTS headers. The repository has no linked Vercel project; framework/service settings, environment variables, platform build and deployment are unverified. User approval is still required before public deployment or Git push.

## ORVEX Git and preview preparation — 2026-11-30

- The correct target is `Avnish-09/ORVEX`, which is currently empty (no branches, commits or contents). The local `main` branch has no commits; the two histories are compatible for an initial commit. The local `origin` was updated to that URL before the latest user pause. Source additions remain local/staged; `.env`, skill instructions, dependencies and build output are excluded.
- The root Vercel configuration now describes one ORVEX project with a Vite frontend service and FastAPI backend service, routing `/api/*` to the backend and other routes to the frontend. The frontend uses same-origin API URLs in production. This configuration has not been deployed or validated by a Vercel build.
- User instructed that pushing and public deployment require approval. Neither was performed. The unrelated `careeros` Vercel project was left untouched.
- M4–M6 remain the implementation priority; deployment setup is not a milestone completion substitute.
