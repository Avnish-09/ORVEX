# ORVEX Architecture

## Runtime

- `frontend/`: React 19 + Vite SPA. Supabase Auth owns signup, login, and refresh. Authenticated browser calls include the student's JWT so PostgreSQL RLS remains the authorization boundary.
- `backend/`: FastAPI API for AI orchestration, deterministic matching/readiness calculations, PDF parsing, opportunity-source adapters, and validation. Every private request validates the Supabase access token and uses the caller's JWT for database access; no service-role key is needed in the browser or routine API reads.
- Supabase provides PostgreSQL, Auth, and private Storage. Alembic owns versioned schema changes. Every private table has row-level policies tied to `auth.uid()`.

## Profile and geography

India (`IN`) and INR are defaults. Country, currency, education system, academic year, location, and opportunity-source rules are data/configuration rather than assumptions embedded in matching or storage code. Store ISO country and currency codes; preserve original opportunity URLs and source metadata.

## AI

`backend/app/ai/` contains provider adapters and a single orchestration service. The service enforces a model allowlist, paid-model block, configured fallback order, request limits, concurrency limit, output-token cap, response validation, and a bounded 24-hour cache. It records provider/model/usage without logging secrets or resume content. If every provider is unavailable, requests return a clear error and the UI offers manual workflows where possible.

## Security and consent

- Frontend configuration contains only the Supabase URL and publishable key. Provider credentials stay in the backend environment.
- Authenticated REST and Storage requests carry the user's access token and rely on RLS.
- Resume and profile text is not sent to an AI provider until the user has recorded explicit consent for that operation.
- Opportunity matching, eligibility, progress, and application state use deterministic logic.
- Generated resume content is a draft. Saving requires student approval and each claim traces back to profile data or verified activity.

## External opportunity feeds

Each source is an adapter with its own attribution, schema mapping, rate handling, location/country filters, and verification timestamp. No source configured means the product shows an honest unavailable/empty state, not fabricated listings.
