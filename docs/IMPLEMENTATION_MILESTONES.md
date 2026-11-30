# ORVEX Implementation Milestones

Updated: 2026-11-30 (Asia/Kolkata)

## M0 — Repository and service audit

- Confirmed this workspace is the existing ORVEX repository on `main` with its Git remote intact and no existing app source/package manifests or commits.
- Preserved product, API, architecture, database, design and implementation documents, `.env`, `.git`, and existing Supabase `public.student_data` (empty, RLS enabled).
- Verified `.env` has configured AI-provider names/values without displaying values; Supabase settings were absent initially. Connected project's URL/publishable key are now appended to existing `.env`; no service-role key was added.
- Inspected approved Figma cockpit and corrected Offer Timeline desktop/tablet/mobile frames. All three show a persistent graph area and an explicit unavailable state; no numerical curves are shown without valid provenance.

## M1 — Foundation and first workflows

- Created `frontend/`, `backend/`, `supabase/migrations/`, and `docs/` within this repository; did not make a second project or change Git history.
- Implemented the public home, career exploration, signup/sign-in, protected workspace, direction onboarding, initial cockpit, and Decision Duel presentation.
- Implemented FastAPI health/config/authenticated route contracts and a strict offer-probability schema.
- Applied the additive `orvex_core` Supabase migration. The existing `student_data` table was not touched.
- Added a README, submission notes, and this milestone log based on code currently present.

## M2 — Authenticated workflows and validation

- Added Supabase Auth signup/sign-in, a protected route boundary and profile onboarding persistence.
- Added user-owned project, learning and self-reported-skill forms with real Supabase reads/writes and loading, error, success and empty states.
- Tightened RLS so students cannot mark their own skills assessment-verified or evidence-backed. Those states require a future trusted assessment/review workflow.
- Added the Decision Duel comparison interface and a chart component that renders only validated curve inputs. No curve is currently supplied; the graph shows the honest unavailable state.
- Applied two index migrations after the Supabase advisor identified missing foreign-key coverage. The security advisor returned zero lints; the remaining performance findings concern unused indexes on empty new tables and the untouched legacy table.
- Self-hosted the approved Plus Jakarta Sans and Inter font families.
- Frontend production build passes. Frontend suite: 5 passed. Backend suite: 7 passed. Ruff: passed. The last successful install audit reported zero vulnerabilities after the Vitest update.
- Browser QA confirmed the mobile landing/explore screens, protected-route redirect, live API health, and locale defaults. Desktop/tablet screenshots remain unverified in the current browser viewport.

## Verification state

- Frontend dependency install: complete with a checked-in generated lockfile; the local offline cache audit reported zero vulnerabilities, but the fresh registry audit could not resolve due DNS/network restrictions. Do not interpret the cached result as current.
- Python dependency install/tests: complete. Python 3.14.6 emits one pytest-asyncio deprecation warning from the test runtime.
- Frontend build/tests and mobile browser smoke checks: passed. Desktop/tablet visual QA is pending.
- Latest Supabase security advisor: zero lints. New-table foreign-key findings were fixed; remaining performance notices are unused indexes on empty tables and policy/index notices on untouched legacy `student_data`.
- Code review covered auth boundaries, source-aware evidence, opportunity/app state changes and bounded reads. Full accessibility/SAST audit remains pending.

## M3 — Profile integrity and opportunity tracking

- Extended onboarding to persist ISO country/currency codes, education system and level, degree/program, institution, academic year, and city/state separately. India remains the default; fields accept other valid country and currency codes.
- Reworked cockpit record presentation to use actual saved data, chronological activity, and explicit loading/error states without placeholder zeroes.
- Added verified-opportunity browsing with country and remote-access filters. Students can save verified records into their application list and track status changes; the current verified feed is empty, so no sample listings are shown.
- Added editable profile/locale settings, an evidence-only progress view, and a downloadable plain-text resume draft composed from saved records.
- Re-ran frontend production build and tests after these changes: build passed; 5 tests passed. Backend: 7 tests passed (one Python 3.14 / pytest-asyncio deprecation warning). Ruff passed.
- Latest Supabase security advisor returned zero lints. Performance advisor reports only unused indexes on currently empty ORVEX tables and existing RLS evaluation / unused-index notices on the untouched legacy `student_data` table. See the remediation guidance [here](https://supabase.com/docs/guides/database/database-linter?lint=0003_auth_rls_initplan) and [here](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index).
- The latest `npm audit` request could not reach the registry due to DNS/network unavailability; the previous successful dependency install audit reported zero vulnerabilities.

## M3 handoff verification state (before M4)

- Core landing, exploration, authentication, onboarding, cockpit, evidence/project/learning, decision scenario, verified-opportunity and application-tracking workflows are implemented.
- Browser smoke review previously covered mobile public landing/exploration, private-route redirect, and local API health/config. Desktop/tablet runtime visual checks remain pending; approved Figma includes those compositions.
- API credential/JWT integration, realistic authenticated browser CRUD, external opportunity feeds, calibrated predictions, production deployment, and cross-device browser QA remain unverified or unavailable.
- Review focus: `frontend/src/App.tsx` now contains several workflows and is larger than the code-review skill's preferred single-responsibility limit; split into feature modules as the next maintainability milestone. Full security/SAST and accessibility audits remain pending.

## M4 — Intelligence (in progress; build-first)

Status vocabulary: **Not started**, **In progress**, **Implemented — pending final verification**, **Verified complete**, **Blocked**. No M4 feature is being marked verified during implementation.

| M4 feature | Status | Implemented scope / remaining gap |
|---|---|---|
| M4.1 Unified AI infrastructure | Implemented — pending final verification | Gemini/OpenRouter/Groq adapters are registered; authenticated model discovery and strict manual selection are implemented. Auto fallback only considers approved zero-cost models. User confirmed Groq Free ($0); local Free-plan flags are enabled and Groq is restricted to `openai/gpt-oss-20b`. Live catalog and one completion were exercised through ORVEX on 2026-11-30; the model was listed and selected, but the generated response failed strict CareerExplanation validation. Strict schemas, explicit consent, minimized context, retry/timeouts, persistent atomic daily quota RPC and metadata-only usage remain. Response cache is process-local. |
| M4.2 Career Discovery | Implemented — pending final verification | Public ESCO occupation search/profile plus country-scoped NCVET NQR qualification references for matched Data Analyst/Data Scientist roles. Current records show pathway terms, NSQF level, expiry and primary source link; outdated records are omitted. This is a limited qualification reference layer, not labor-market data or a universal role ladder. |
| M4.3 Skill Intelligence and assessments | Implemented — pending final verification | Self-declared proficiency separate from evidence classes; deterministic gap calculation module; server-authenticated assessments, DB-side deterministic grading, persisted history and foundational verification evidence at 2/3. Role-linked required-skill catalogs, practical assessments and AI explanations remain. |
| M4.4 Adaptive learning | Implemented — pending final verification | Persisted roadmap, role-linked ESCO focus, weekly availability, phases, pause/resume, tracked activity status and deterministic cadence. Adds curated first-party Python, pandas and PostgreSQL tutorial links for recognized skills; unknown skills intentionally receive no link. Resource URLs, persistence, and cadence need final source/runtime verification. |
| M4.5 Project and portfolio intelligence | Implemented — pending final verification | Added authenticated deterministic Project Mentor recommendations in Build now / Build next / Future stages; canonical skill and prerequisite mapping; role/industry ranking; explicit duration assumptions; learning → implementation → portfolio evidence plans; comparison; optional consent-gated AI guidance through existing providers/quotas; project/roadmap persistence; completed/current project suppression; and custom/unresolved skill labeling. Existing manual projects and demonstration RPC remain. New focused tests and frontend build pass. Additive migration 021 is not applied remotely; authenticated browser/RLS journey and cross-engine persistence still need final verification. See [Project Mentor](PROJECT_MENTOR.md). |
| M4.6 Career readiness | Implemented — pending final verification | Readiness view uses actual education, three evidence classes, project and learning records, and now source-linked resume version count/approval/completeness; lists missing milestones and next step without a universal percentage. It compares exact evidence labels with source-linked ESCO essential skills and states taxonomy limits. |
| M4.7 Dynamic resume | Implemented — pending final verification | Persisted target-role versions, source refs, editable saved drafts, approval reset after edits, PDF export and consented AI bullet suggestions from completed/demo projects. ATS visual quality and PDF rendering remain for final verification. |
| M4.8 Opportunity intelligence | Blocked | Verified-record filters, country/remote access, eligibility checks, deterministic saved-skill overlap, source/deadline display and application events. A redistribution-safe live feed/API contract and credentials are required; the feed remains honestly empty. |
| M4.9 Decision Duel | Implemented — pending final verification | Career record comparison via ESCO, essential-skill comparison against exact saved evidence labels, two strategy inputs, skill/time/project scenario controls and grounded next actions. No numeric outcome multiplier is claimed. |
| M4.10 Offer Probability Timeline | Implemented — pending final verification | Chart preserves the graph area, axes, two strategies, status/provenance/confidence and unavailable state; no numerical curves are supplied without supported data. Only insufficient-data state is currently available from the API. |
| M4.11 Shared Career Twin / Evidence Ledger / Trajectory / Next Best Action | Implemented — pending final verification | Three evidence classes flow through cockpit/readiness/resume/consented AI; readiness includes resume review/source references, and next action prioritizes saved application follow-ups/deadlines, goal, evidence, projects and learning. Final authenticated cross-engine review remains. |

### Build checks (not comprehensive verification)

- Frontend TypeScript build check passed after the new workflow modules were wired. This is a quick integration check only; the full frontend build/test suite is intentionally deferred to the final verification phase.
- Frontend TypeScript check passed again after integrating the Career Assistant, saved-resume editing, exact evidence-to-role comparisons and ESCO-derived roadmap focus suggestions. No comprehensive test suite was run during this build pass.
- `git diff --check` passed after the implementation/documentation updates.
- Database migrations 007–011 were applied to the connected Supabase project during implementation. They create assessment, roadmap, resume, project evidence, opportunity fields, application history and durable AI quota/usage structures. Final RLS/security verification is pending.
- Migration 012 hardens direct assessment RPC submissions by validating exact answer keys, permitted choice values, string bounds and serialized payload size; it was applied to the connected Supabase project.
- The authenticated Career Assistant now calls the consent-gated AI explanation endpoint. Saved resume versions are editable; edits revoke approval until the student reviews the changed version again.
- Career Discovery returns full ESCO profiles where the source provides them. Decision Duel and readiness compare exact matched labels against private evidence without generating readiness or outcome scores.
- Feed review: [101 Careers' public API terms](https://101.careers/legal/api) permit attribution but note that partner-sourced rows are subject to partner terms. No source importer was added without a confirmed first-party-only payload and freshness/verification contract.
- During the build-first phase, backend/frontend full suites, authenticated browser flows, live ESCO, PDF rendering, security and accessibility checks were deferred; see the final verification section below for the completed and outstanding checks.
- Existing M3 behavior and environment files were preserved; no secrets were printed, and no paid services/deployments were introduced.

Next build focus: close adaptive roadmap behavior, audit remaining workflow integration, document the current verified-opportunity feed limitation, and finish any remaining M4 gaps. Then stop implementation and run the single comprehensive verification phase.

### M4 continuation notes — 2026-11-30

- Added a Groq adapter and registered it in orchestration, live model discovery for all three providers, explicit provider selection in both consented AI workflows, and strict no-fallback behavior for manual choices. After the user confirmed the account is on Groq Free ($0), set the local Groq flags true and restricted generation to `openai/gpt-oss-20b`.
- Added official first-party learning references only for Python, pandas/data analysis and PostgreSQL/SQL focus labels. Other skills continue without a fabricated link or duration.
- Career readiness now reads persisted targeted resume versions and surfaces saved, approved and source-linked counts as distinct milestones.
- Added migration 013 for Groq metadata events and two advisor-identified foreign-key indexes. It was applied to the existing Supabase project without changing student rows or existing RLS policies.
- Final security review found that authenticated callers could pass elevated limits directly to the AI quota RPC. Migration 014 now enforces hard 10-per-user / 100-global maximums in the database, regardless of client-supplied arguments; it was applied additively.
- No AI provider/model or new link has been marked verified in this build pass. Final test/build, migration/RLS, authenticated browser and accessibility/security verification remain pending.
- The live opportunity importer remains unimplemented because the reviewed feed terms do not establish a first-party-only, current, redistribution-safe verified dataset. Verified-only browse and honest empty states remain the implemented behavior.

### M4 final verification pass — 2026-11-30

- Frontend production build: passed. Frontend tests: 5 passed. Backend tests: 20 passed (one Python 3.14 / pytest-asyncio deprecation warning). Ruff: passed.
- Supabase migration history confirms migrations 001–014 are applied. Read-only inspection confirms RLS is enabled on the ORVEX student, resume, assessment, project, roadmap, learning, application and evidence tables. AI quota tables intentionally have no client table privileges; only the authenticated RPC can mutate them. Provider usage metadata now accepts Gemini, OpenRouter and Groq.
- Supabase database advisor: no remaining unindexed foreign keys. Performance notices remain for indexes not yet observed as used on this low/empty-data app and existing policies/indexes on untouched legacy `student_data`. Four security notices identify authenticated-executable `SECURITY DEFINER` RPCs; these are intentional, use empty `search_path`, validate `auth.uid()`, and are scoped to atomic quota, metadata, project demonstration and assessment submission. The quota function now enforces hard 10/user and 100/global maxima in SQL after the review found caller-controlled limits.
- Browser smoke: signup view rendered in the connected local app. No user was created and no authenticated CRUD workflow was exercised. Authenticated browser flows, keyboard/screen-reader accessibility, PDF rendering, SAST, and multi-device QA remain unverified.
- Provider status: Gemini and OpenRouter had historical one-shot generic non-personal checks (Gemini `gemini-3.1-flash-lite`; OpenRouter `openrouter/free`, served by `baidu/ernie-5.5-flash-preview:free`). User confirmed Groq Free ($0). Groq model selected from current official model/pricing docs: `openai/gpt-oss-20b`, $0.075/M input and $0.30/M output on a paid tier; Free plan limits show 30 RPM, 1,000 RPD, 8,000 TPM and 200,000 TPD. Credential-backed catalog call failed with `HttpRequestException` due outbound network restrictions; no response was received and no generation call was sent. ₹0/month policy remains enforced by the Free-only model allowlist and account flags.
- M4 status: implementation is integrated, but M4 is **not yet fully verified or complete**. Limited India-specific qualification references now link to current NCVET NQR records; broader Indian labor-market data remains unavailable. The verified opportunity feed remains empty until a redistribution-safe listing source is confirmed. Groq transport/model selection succeeded live but the returned content failed ORVEX schema validation. Authenticated workflows and accessibility/security review are pending. M5 implementation has since started; see the M5 continuation section below.

### M4 autonomous completion recheck — 2026-11-30

- Read the current repository, all M4 status rows, architecture/AI/testing/skills documentation, provider adapters, frontend workflows and local migrations before making changes. Branch remains `main`; all project files remain untracked and the repository has no commits. Git history was not rewritten or created.
- Inspected the approved Figma file `ORVEX — Career Intelligence Cockpit` (`vzcd5oqWc40f3yjVTaceb6`) read-only. Page inventory includes desktop cockpit and workflows, tablet/mobile product screens, interaction states, decision outcomes, and system architecture. Desktop/tablet/mobile Offer Probability Timeline frames each retain the chart axes, Strategy A/B, graph area and an explicit insufficient-data state; no curves are fabricated.
- Current provider documentation review confirms `gemini-3.1-flash-lite` is stable, structured-output capable and free on the Standard Free Tier. The code allowlist now contains only that Gemini model. Deprecated Gemini 2.5 models were removed from zero-budget eligibility. Google does not guarantee a universal quota number; limits are model/project-specific and the active AI Studio limits page is authoritative.
- OpenRouter Free is documented as 20 RPM / 50 RPD without purchased credits; no credits were purchased. The free router and exact `$0` model pricing are preserved. Groq remains user-confirmed Free ($0), restricted to `openai/gpt-oss-20b`; published Free quota is 30 RPM / 1,000 RPD / 8,000 TPM / 200,000 TPD, subject to the account's organization Limits page. Its published input/output prices apply to billed Developer usage and are not the confirmed Free-plan charge.
- Groq catalog check again could not complete because outbound network access failed. No catalog data or completion was received; no provider generation call was sent. Prior Gemini/OpenRouter genuine generic checks remain historical and are not a substitute for present account limits/catalog verification.
- Closure checks: production frontend build passed; frontend tests: 5 passed; backend tests: 22 passed (one Python 3.14/pytest-asyncio deprecation warning); Ruff passed; `git diff --check` passed. The top-level `uv run` wrapper could not write its cache in the sandboxed Windows app-data location, so backend tests and Ruff were run directly from the repository's existing `.venv` instead.
- Connected Supabase migration history confirms 001–014. Read-only inspection originally found RLS disabled on `orvex_ai_user_daily_quota` and `orvex_ai_global_daily_quota`; migration 015 has since enabled RLS and revoked direct browser grants on both. The exact state is independently verified below. The live remediation was applied as an additive migration under the user's standing authorization for routine additive schema changes.

  ```sql
  ALTER TABLE public.orvex_ai_user_daily_quota ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.orvex_ai_global_daily_quota ENABLE ROW LEVEL SECURITY;
  REVOKE ALL ON TABLE public.orvex_ai_user_daily_quota FROM anon, authenticated;
  REVOKE ALL ON TABLE public.orvex_ai_global_daily_quota FROM anon, authenticated;
  ```

- Fresh Supabase advisors report four intentional authenticated-callable `SECURITY DEFINER` RPC warnings (empty `search_path`, user identity checks, scoped operations); four performance notices on the untouched legacy `student_data` policies; and unused indexes on empty ORVEX tables. Health advisor has no notices. These were not changed in this pass.
- Source review identifies India's National Career Service (NCS) as an official career/jobs portal with API integrations to public/private partners, but no open redistribution/API contract suitable for ORVEX was found. MoSPI PLFS is an official macro employment survey, not role-level vacancy or salary feed. ORVEX preserves source attribution and an honest empty state rather than scraping or importing partner listings. Sources: [DGE on NCS and NCO-2015](https://www.dge.gov.in/ncs), [MoSPI PLFS catalogue](https://microdata.gov.in/NADA/index.php/catalog/PLFS), [PIB on NCS's direct and partner-supplied postings](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1953024&lang=2&reg=48).
- **M4 remains In progress and is not complete**: migration 015 resolved the quota-table RLS warning; Groq user-facing schema conformity, an authorized opportunity feed, Indian role progression/labor context, authenticated end-to-end workflows, and accessibility/browser verification remain outstanding. M5 implementation is advancing around the M4 external blockers; see the current M5/M6 sections below.

## M5 — Product integration (in progress)

| M5 workflow | Status | Current implementation / remaining gap |
|---|---|---|
| Student onboarding and editable Career Twin profile | Implemented — pending final verification | Onboarding captures configurable locale, education, interests, explicit self-reported skills, an optional real project and summary, experience, learning preference, weekly hours and goal. Settings edits the profile context. Duplicate checks are scoped by RLS. Requires authenticated browser CRUD verification. |
| Career Intelligence Cockpit and shared evidence | Implemented — pending final verification | Existing trajectory, evidence classes, next action, learning/project/application context are preserved. No synthetic scores are added. Verify first-time and returning-user experience with a disposable account. |
| Cross-engine AI Career Assistant | Implemented — pending final verification | Consent now covers bounded, RLS-scoped summaries of goals, all three evidence classes, assessment results, learning items, project summaries/status, resume title/target/approval/source-count metadata, and application status/opportunity title. It does not send resume contents, contact data or transcripts. Provider requests remain subject to M4's model/network blockers. |
| Application lifecycle and follow-up | Implemented — pending final verification | Existing saved/status/event history remains; students can set and clear a follow-up datetime. Follow-up reminders derive only from saved user dates. Test authenticated status/event behavior and local-time editing. |
| Notifications | Implemented — pending final verification | In-app list derives application follow-ups, verified opportunity closing dates, and user-selected assessment, learning and project milestone dates within a 30-day window. No email/push notification is sent. Pure reminder selection has unit coverage; authenticated persisted flow remains unverified. |
| Outreach | Blocked | Private source-linked editable drafts and user-initiated Gmail compose handoff are available; no message is sent. Verified opportunity feed is empty. Gmail API OAuth, approved sending flow and reply tracking require Google OAuth configuration and approval; no OAuth credentials are configured. |
| Responsive/navigation integration | Implemented — pending final verification | Outreach and Notifications have authenticated navigation/routes and editorial responsive styles. Requires browser tablet/mobile and keyboard QA. |

### M5 continuation — 2026-11-30

- Added additive migration 016 for editable profile interests, learning preferences, weekly study time and bounded experience summary; added private source-linked outreach drafts with owner RLS and authenticated-only table grants. Migration was applied through the connected Supabase MCP as `20261129195207_orvex_m5_profile_outreach`; local filename matches that server version. Existing student data and policies were not deleted or rewritten.
- Onboarding now persists optional real skills as `self_reported` evidence and an optional user-provided project; it checks owned records for duplicates. Learning preferences persist as a JSON object matching the existing profile column type. Roadmap creation defaults to saved weekly availability.
- Added authenticated Outreach and Notifications routes, verified-listing source links, private user-authored draft persistence and Gmail compose handoff. Gmail API sending/reply tracking remain blocked by missing Google OAuth configuration. No real email was sent.
- Added editable application follow-up dates and limited notification dates to the prior/next 30-day window.
- Extended consented assistant context via the user's Supabase access token/RLS to include limited assessment, learning, project, resume metadata and application summaries. No resume body, email address, or transcript is sent. Added prompt-context tests. Full tests/build are run in the M6 closure log after this build pass.

## M6 — Production hardening and submission readiness (in progress)

| M6 area | Status | Current state |
|---|---|---|
| Security/RLS/auth | Implemented — pending final verification | M4 review found student-table RLS and quota-table direct grants hardened; migration 016 adds own-row RLS for drafts. Live final policy/grant and two-user isolation audit, SAST, and authenticated ownership tests remain pending. |
| Accessibility | In progress | New onboarding uses semantic fieldsets/legends and labelled native controls; responsive/focus styles exist. Whole-app keyboard, screen-reader and contrast audits remain pending. |
| Performance | Implemented — pending final verification | Current Vite production bundle builds without a large-chunk warning; large App module and route-level code splitting remain improvement areas. No production load profile exists. |
| Reliability | Implemented — pending final verification | Added a workspace render error boundary. API/provider timeouts, structured safe AI logs, loading and empty states exist. Full fault-injection and dependency-failure browser checks remain pending. |
| Deployment/recovery | Blocked | No hosting project, production Supabase separation, domain, backups/restore drill or monitoring is configured. Prepared checklist in `docs/PRODUCTION_READINESS.md`. No public deployment was made. |
| Submission materials | Implemented — pending final verification | README/API/testing/submission/skills/milestone docs exist. No public repo push, screenshots, or demo recording/upload has been performed. Follow `docs/SUBMISSION.md`; verify claims against the final build before publishing. |

M4 remains incomplete and blocks acceptance: the only current live provider evidence is historical Gemini/OpenRouter; Groq transport/model selection succeeded in a live ORVEX check but its returned content failed schema validation; verified opportunity ingestion lacks redistribution authorization, India-specific labor-market data is not connected, and authenticated end-to-end validation has not been exercised. Limited current NQR progression references have now been added for data roles; broader role coverage remains incomplete. M5 and M6 are being advanced safely around these blockers; none of their new states are marked verified during implementation.

### M5/M6 continuation — 2026-11-30

| Work item | Status | Evidence / remaining gap |
|---|---|---|
| Assessment target-date reminders | Implemented — pending final verification | Additive owner-scoped `orvex_assessment_deadlines` table; students can set/update a date, and a completed assessment resolves its matching reminder. No authenticated account flow was exercised. |
| Learning and project milestone reminders | Implemented — pending final verification | Students can set dates on saved roadmap items and project milestones. Notification selection uses persisted records, excludes completed items, and limits reminders to 30 days. Unit tests cover pending/completed/missing/out-of-window cases. |
| Outreach FK performance | Implemented — pending final verification | Added migration `20261129204807_outreach_opportunity_fk_index`; Supabase migration history confirms applied. The missing-FK advisor finding cleared; the new index is expected to show as unused until the app has workload. |
| API deployment posture | Implemented — pending final verification | CORS origins are environment-configurable; production mode disables interactive OpenAPI/docs and adds baseline security headers/HSTS. The baseline header helper is unit-tested; production runtime and TLS proxy behavior remain unverified. `.env.example` documents production origin configuration. |
| Static frontend deployment configuration | Implemented — pending final verification | Root `vercel.json` configures frontend dependency installation, Vite build output, SPA route rewrites and baseline response headers. JSON syntax and offline `npm ci --dry-run` pass; no Vercel project was linked or deployed, and deployment environment variables remain unset. |
| M4 opportunity data source | Blocked | AICTE National Internship Portal is suitable as a student-facing destination, but its terms reserve portal design/text/software and prohibit automated collection of users’ data; no redistribution license/API was found. OGD India offers a Government Open Data License for published datasets and API access, but no current live listings dataset with a confirmed listing-level reuse contract was identified. No importer was added. |
| Groq live request | Implemented — pending final verification | One request through the existing ORVEX orchestrator authenticated and selected `openai/gpt-oss-20b`; the adapter parsed a completion, but strict CareerExplanation validation rejected its content. Free-plan account was confirmed by the user; no fallback or billing change. Durable quota accounting remains unverified. |
| Authenticated M5 student journey | Implemented — pending final verification | Onboarding/profile, intelligence routes and persisted reminders are implemented. No disposable auth user was created; cross-engine CRUD, ownership isolation, assessment submission and notification refresh remain unverified. |
| Gmail API OAuth | Blocked | OAuth client credentials are absent. Gmail compose handoff remains user initiated; no messages were sent. |
| M6 security/RLS | Implemented — pending final verification | Migration history now confirms through 019. Live checks verify RLS + owner policies on reminders/project/roadmap/outreach tables and RLS/no table grants on quota tables. All four authenticated-callable SECURITY DEFINER RPCs have empty `search_path`, deny anon EXECUTE, allow authenticated EXECUTE, and reference `auth.uid()`. Two-user isolation and authenticated ownership tests remain unverified. |
| M6 accessibility/responsive | Implemented — pending final verification | Browser checked public home and sign-in at 1440/768/390px: no horizontal overflow, sign-in inputs labelled, and no browser console errors. Workspace navigation now has labels, expanded state and Escape-to-close; full keyboard/screen reader, contrast and authenticated routes remain unverified. |
| M6 dependency/SAST | Blocked | Added the frontend lockfile offline and configured `npm ci` for reproducible Vercel installs. Offline cached npm audit reported zero vulnerabilities, but live `npm audit` could not reach `registry.npmjs.org` (`ENOTFOUND`); `pip-audit` and dedicated SAST/secret scanners are not installed. No fresh vulnerability-clearance claim is made. |
| M6 operations/recovery/release | Blocked | No monitoring, backup/restore drill, production/staging split or public deployment. Release checklist remains in `docs/PRODUCTION_READINESS.md`; `.env.example` and API origin controls are prepared. |

### M5/M6 closure refresh — 2026-11-30

- Re-read the milestone, testing and skills records before the closure work. Preserved all existing application features and Git history.
- Staging only: applied additive migrations 020 (`profile_taxonomy`), 021 (`project_mentor`) and 022 (`project_roadmap_fk_index`) to the empty user-provided staging project. Migration 020's legacy target-role backfill was corrected locally after the first atomic apply failed; no partial schema change was left by that failed attempt. The staging migration ledger now has 22 records. The existing production project was not modified in this pass.
- Re-ran Supabase advisors. Health has no findings. Performance has no unindexed FK findings; it reports unused indexes on the empty tables. Security still reports two INFO entries for quota tables with RLS and no policies (the tables have no direct browser grants), and four WARN entries for authenticated-callable SECURITY DEFINER RPCs. Reviewed each RPC: empty `search_path`, no anon execute, authenticated-only as needed, and `auth.uid()` ownership/identity checks. These findings are documented, not silently suppressed; cross-user execution remains unverified.
- Added API CSP response header and a production-only HSTS header with focused unit assertions. Vercel config includes corresponding edge headers and a frontend service-scoped SPA fallback. JSON parsing passed; no Vercel project setting/build/deployment was available to validate the service routing.
- Final local verification: frontend tests **19/19**, frontend production build passed (TypeScript + Vite), backend tests **57 passed** (one Python 3.14/pytest-asyncio deprecation warning), Ruff passed. `pip check` could not run because pip is absent in the managed backend virtualenv. Registry-backed npm audit previously failed on DNS (`ENOTFOUND registry.npmjs.org`); dedicated SAST and secret-scanning tools are unavailable.
- M5 remains **Implemented — pending final verification**. The required authenticated student journey, two-user isolation, persisted milestone/assessment interaction, and cross-engine UI still need a disposable staging login. No account was created and no email was sent.
- M6 remains **Blocked** pending staging-auth/RLS abuse checks, a full keyboard/screen-reader/contrast and responsive audit, online dependency/SAST/secret scanning, production monitoring and backup/restore evidence, and user-approved hosting setup/deployment. No deployment, push, billing change, or public release occurred.
- Gmail API OAuth remains unavailable due absent credentials/authorization; no email has been sent. The existing compose handoff is a partial workflow only.
- M4 remains open and is not masked by this M5/M6 work: opportunity-feed reuse authorization, broad India-specific labor-market progression data, and successful schema-valid Groq product response remain unresolved. Offer probability continues to use honest insufficient-data state when calibration data is absent.
- Authenticated smoke found the local `.env` still targets the existing production project. Read-only browser checks confirmed Cockpit, workspace Discover, logo-to-Cockpit navigation, eight authenticated routes and reload retain the session. The Projects view returned its explicit load error against production. Read-only schema inspection confirms production lacks all columns from migrations 020–021 while staging contains them. No profile/project data was edited; further student workflow checks must run against staging.
- A separate temporary staging frontend/API process was attempted without editing `.env`, but the in-app browser received `ERR_CONNECTION_REFUSED` on the preview port. The process launch did not yield a reachable app; this is a test-environment blocker, not a verified staging workflow result.

#### Consolidated verification evidence for this continuation

- Frontend production build passed; frontend suite passed **12 tests**.
- Backend suite passed **26 tests**, with one existing Python 3.14 / pytest-asyncio deprecation warning; Ruff passed.
- The root `uv run` wrapper could not persist its cache under the sandboxed Windows app-data directory; existing `backend/.venv` executables were used directly.
- `npm audit --omit=dev` returned no audit data because the npm advisory endpoint could not resolve. `pip-audit` is unavailable in this environment.
- `npm --prefix frontend install --package-lock-only --ignore-scripts --offline` generated a frontend lockfile; the local offline npm audit reported zero advisories from available cache. Treat it as an offline check, not a current registry audit.
- Supabase confirms migration versions through `20261129204807`. Live RLS flags, policies, and direct table grants were queried after application. Security advisor retains two INFO notices for quota tables with RLS but no policies (no anon/authenticated table grants), plus four authenticated-callable SECURITY DEFINER RPC warnings. Performance advisor has no remaining unindexed foreign keys; notices remain for the untouched legacy `student_data` RLS initplan and indexes not yet observed as used. Health advisor is clear.
- Read-only function audit confirms all four warned RPCs set an empty `search_path`, deny anon EXECUTE, allow authenticated EXECUTE, and contain an `auth.uid()` check. Advisor warnings remain because authenticated users intentionally call these functions; cross-user abuse testing is pending a staging account.
- Browser test covered only public home/sign-in and protected-route redirect. Authenticated student CRUD and cross-user isolation were not attempted without a disposable test environment/account.
- Overall M4, M5 and M6 remain **In progress**, not complete. M4 remains blocked by lawful live source contracts and live Groq access; M5 needs authenticated E2E and Gmail OAuth is unavailable; M6 needs production security/dependency/accessibility and operations evidence.
- Source refresh: NCS partner terms restrict reuse/dissemination and require consent for citations; PLFS is an employment/unemployment indicator survey, not a live job feed. NQR describes official NSQF qualifications and progression pathways, but the current portal notice says the register is migrating to Kaushalverse; a machine-readable interface and reuse terms for ORVEX were not established. See [NCS terms](https://www.ncs.gov.in/NCSPolicyDocuments/NCS%20Onboarding%20Policy_07Jan2016.pdf), [PLFS](https://www.mospi.gov.in/themes/product/69-periodic-labour-force-survey-plfs), [NQR](https://www.nqr.gov.in/aboutus), and [migration notice](https://www.nqr.gov.in/).
- Groq source refresh: [model catalogue](https://console.groq.com/docs/models), [Free rate limits](https://console.groq.com/docs/rate-limits), and [GPT-OSS 20B model detail/pricing](https://console.groq.com/docs/model/openai/gpt-oss-20b). Published Developer pricing is not treated as the confirmed charge for the user's Free account.

### Staging access and authorization hardening — 2026-11-30

| Work item | Status | Evidence / remaining gap |
|---|---|---|
| Staging schema | Implemented — pending final verification | User-provided `ORVEX Staging` project was active and empty. Applied the repository's 18 existing migrations in order, then migration 019. Live staging now has 19 migration records and 16/16 public tables with RLS. No user/account/student test data was created. |
| SECURITY DEFINER execution grants | Implemented — pending final verification | The blank staging project's default function grants exposed three per-user RPCs and a trigger function to `anon` before hardening. Added migration 019 to revoke PUBLIC/anon and grant authenticated only for the four app RPCs; the trigger is executable by no browser role but remains installed/enabled. Applied to staging and existing project. Both advisors now show zero anon SECURITY DEFINER warnings; four authenticated RPC advisories remain intentional. |
| Existing production project status | Implemented — pending final verification | Read-only audit showed all 17/17 public tables have RLS; RPC grants were already correctly restricted before migration 019. Applied the same idempotent grants migration to record the security state consistently with the repository. No student rows or records were modified. |
| Groq credential check | Blocked | Local config was checked without printing values: key present, `GROQ_ENABLED=true`, `GROQ_MODEL=openai/gpt-oss-20b`, zero-cost confirmation true, monthly budget zero. A fresh catalog GET again failed with `HttpRequestException`; no inference was sent. The screenshot's Supabase project is unrelated to Groq network access. |
| Authenticated staging journeys | Blocked | Staging credentials in the screenshot contain URL and a publishable key, but no disposable student auth account. No account was created and no email was sent. Authenticated onboarding/E2E still needs a student-operated staging test account or an authorized non-email test-account flow. |

Migration 019 narrows grants per the current [Supabase SECURITY DEFINER advisor guidance](https://supabase.com/docs/guides/observability/advisors?queryGroups=lint&lint=0028_anon_security_definer_function_executable), including revoking default `PUBLIC` access and considering both anon and authenticated roles.

### M5/M6 verification refresh — 2026-11-30

- Frontend production build passed; frontend tests passed 10/10; backend tests passed 25/25 with one Python 3.14 / pytest-asyncio deprecation warning; Ruff passed.
- Public browser smoke verified the career exploration route at 1440px, 768px and 390px without horizontal overflow and confirmed the local API health endpoint. ESCO search returned the designed unavailable state because external access was blocked. No authenticated student workflow was exercised.
- Read-only Supabase review confirms migration 016 and RLS on inspected student-owned tables, owner-scoped outreach policy, and no direct browser grants on AI quota tables. No test account or student data was created. Two-user isolation, concurrent quotas and authenticated application/onboarding CRUD remain unverified.
- Current deliverables do not close M4: there is still no redistribution-safe opportunity feed, India-specific progression/labor source, or credential-backed Groq model response in this network environment. Current submission is not production-ready: no accessibility/SAST/fresh dependency review, backup/restore drill, monitoring or deployment has been completed.


### Groq adapter live check — 2026-11-30

- Loaded the existing backend `Settings` from the repository `.env` using Pydantic `SecretStr`; a minimal request was executed through `AIOrchestrator` with explicit `provider="groq"`, synthetic test identity, and generic career context. No student records or key values were sent to logs/output.
- The provider model-catalog GET succeeded (otherwise the adapter would have failed before inference) and the configured `openai/gpt-oss-20b` model was present/selected. The completion endpoint returned a response that the adapter parsed into a provider result; ORVEX then rejected the generated content because it did not match the strict `CareerExplanation` schema. This is a real provider transport/auth/model-selection success, but not a successful ORVEX feature response.
- The strict manual Groq request did not fall back. The orchestrator's in-memory per-user quota counter claimed one slot before the call. Durable Supabase quota claim and usage metadata were not tested because this isolated check did not use an authenticated API session.
- No adapter rebuild or configuration change was made. `$0` budget, Free confirmation, model allowlist, Gemini/OpenRouter adapters and persisted quota limits remain unchanged.
- Focused provider/orchestrator tests: 17 passed. Ruff on the adapter and touched tests passed. Frontend source search found no Groq API key references. Live response schema conformity remains unverified/failed for this one completion; a later live check should use a schema-constrained minimal prompt only if explicitly needed.


### India career qualification sources — 2026-11-30

- Added `backend/app/intelligence/nqr.py`, a small, country-scoped NCVET National Qualifications Register reference layer. The career profile API returns current matching qualification links for Data Analyst/Data Scientist roles, including level, valid-through date, listed pathway terms, record update date and source URL. It omits expired records and returns no India records when the configured/requested country is not IN.
- The UI labels these as qualification records, not employer requirements or one universal career ladder. Roles without a curated current record link to NQR search rather than inventing a pathway.
- NQR About Us says the Register is the official public record and is read-only to the public; its copyright policy permits accurate reproduction with prominent source acknowledgement, while excluding third-party material. Only brief facts from selected NCVET records are displayed with source links and dates. Sources: [NQR About](https://www.nqr.gov.in/aboutus), [NQR copyright policy](https://www.nqr.gov.in/copyright-policy), [Data Analyst qualification record 14732](https://www.nqr.gov.in/qualifications/14732), [Tableau / data visualization record 11977](https://www.nqr.gov.in/qualifications/11977), [Data Scientist record 14625](https://www.nqr.gov.in/qualifications/14625).
- Opportunity source review remains separate: [AICTE National Internship Portal terms](https://internship.aicte-india.org/terms-and-conditions) give no content redistribution/API authorization and prohibit automated collection of user data; the [OGD India platform](https://www.data.gov.in/Godl) licenses published datasets, but no current, listing-level opportunities dataset with confirmed reuse terms was identified. Do not ingest AICTE listings by scraping.
- Focused checks: NQR/API tests passed 12/12; Ruff passed for changed backend code; frontend production build passed. Cross-device browser verification of the new references remains pending.

### M4 closure pass — 2026-11-30

- **Status: In progress; not complete.** Product implementation and local test criteria are substantially present, but M4 acceptance cannot be honestly closed while opportunity listing reuse is unauthorized/unverified, authenticated multi-engine workflows have not been exercised by a student session, and the live Groq response has failed the product schema.
- Fixed automatic AI routing so schema-invalid structured output can continue to another configured zero-cost provider. Explicit Gemini/Groq/OpenRouter selection remains strict and never switches. Made exact output keys/types and JSON-only behavior clearer in career and resume prompts.
- Added an India-only directory of direct NCS, AICTE National Internship Portal and MoSPI Internship Portal links in the verified-opportunity empty state. The directory does not import, duplicate, or label external records as ORVEX-verified.
- Verification after this change: backend suite **40 passed** (one Python 3.14 / pytest-asyncio deprecation warning); frontend suite **12 passed**; Vite production build passed (TypeScript included); Ruff passed for all backend application/tests.
- Source review: NCS shows public listings and generic terms describing public information dissemination, but the terms reviewed do not establish API access or a right to republish listing records. Partner rows have separate provenance. OGD India exposes a reuse license for datasets, but the current official catalog search did not surface a student vacancy/internship listing dataset with an active listing-level feed. No importer was added; the UI links directly to NCS, AICTE and MoSPI portals rather than copying records. AICTE terms protect portal content and prohibit automated collection of user data. See [NCS terms](https://ncs.gov.in/terms%26condition), [AICTE terms](https://internship.aicte-india.org/terms-and-conditions), and [OGD India catalog](https://data.gov.in/catalogs).
- Browser smoke: the public Career Discovery route rendered and showed the source/forecast limitations. Direct navigation to a protected workspace route returned the public experience because the browser had no student session; authenticated empty-state content and responsive desktop/tablet/mobile layouts could not be visually checked in this pass.
- India career progression: the current NCVET/NQR records are an authorized, source-acknowledged qualification reference layer for a small set of data roles; the official NQR describes itself as a public register and permits accurate reproduction with source acknowledgement, excluding third-party material. This is not a broad labor-market dataset. See [NQR About](https://www.nqr.gov.in/aboutus) and [NQR copyright policy](https://www.nqr.gov.in/copyright-policy).
- **Remaining M4 closure blockers:** obtain documented feed/API redistribution authorization or a suitable dataset; exercise the authenticated M4 journey and ownership/RPC checks using a disposable staging student account; resolve Groq's schema-conformity result through a live retest; complete remaining cross-device accessibility and PDF verification. A post-prompt Groq retest was attempted, but the local execution returned no result before its time window ended; no success or failure is inferred from it. No paid usage or new provider was introduced.
- Existing historical notes above remain chronological evidence; this closure pass supersedes their older contradictory status statements, particularly earlier Groq network-failure notes.

## Signed-in resume import and screen sweep — 2026-11-30

| Feature/workflow | Status | Evidence / blocker |
|---|---|---|
| Resume-to-profile update | Blocked | Settings save rejected with country/currency validation despite visible `IN`/`INR`; no profile update persisted. |
| Canonical skill import | Blocked | Taxonomy returned no canonical choices; custom skill save rejected because production `orvex_evidence` schema cache lacks `custom_unverified`. Existing records preserved. |
| Authenticated route rendering | Implemented — pending final verification | Cockpit, discovery, career insight, assessments, skills, roadmap, projects, opportunities, applications, outreach, notifications, resume, progress, assistant and settings loaded without sign-in redirect. This is not full workflow verification. |
| Cockpit / Decision Duel offer graph | Implemented — pending final verification | Both show a descriptive insufficient-data state with no invented offer-probability curves; confidence/model status remain unavailable/not calibrated. |
| Authenticated data-backed engines | Blocked | ESCO unavailable; assessment catalog unavailable; opportunity/profile records failed to load; project portfolio and readiness reported record-load failures. The local app points to production, which lacks taxonomy/project migrations 020–021. |
| AI submission / persistence | Not started | No AI context was transmitted without per-action provider consent; no assessment, project, application, outreach, reminder or resume-version writes were performed. |
| M4/M5/M6 overall | Blocked | Existing production schema drift prevents profile/evidence persistence. Staging browser session was not available. Next action: run the signed-in journey against staging after routing the local app to the staging project; do not migrate production without backup/release authorization. |

## Preview deployment and repository publication — 2026-11-30

| Area | Status | Evidence / limitation |
|---|---|---|
| GitHub source publication | Implemented — pending final verification | The previously empty `Avnish-09/ORVEX` repository now has the initial `main` commit `7b84984dc154178b8488f2c64b6c04bf551124fb`, pushed normally with no force/reset. `.env` was excluded and remains ignored. |
| Vercel preview deployment | Implemented — pending final verification | `orvex-preview` deployment is `READY` at [ORVEX preview](https://orvex-preview-m9vfhzsdu-slash-193c.vercel.app), connected to staging Supabase using its publishable client key only. SSO may be required. No production alias/target was created. Runtime/browser behavior is unverified. |
| M4/M5/M6 release completion | Blocked | This build is a preview, not a verified full release. Provider secrets were not transferred, staging authenticated workflows were not exercised, production schema remains behind migrations 020–021, and feed authorization, security/accessibility/operations checks remain outstanding. |

## Screenshot-reported workflow fixes — 2026-11-30

| Workflow | Status | Evidence / limitation |
|---|---|---|
| Career Insight and Career Assistant structured output | Implemented — pending final verification | Career explanations now pass a JSON Schema to Gemini and normalize fenced/wrapped JSON and supported field aliases before strict Pydantic validation. Missing optional arrays are empty; a general evidence-gathering action is used only if the model omits all actions. Malformed required content remains rejected. No live provider inference was made. |
| Groq preview routing | Implemented — pending final verification | The existing Groq key remains server-side. Preview-only settings enable the previously confirmed zero-cost account with `openai/gpt-oss-20b`; Gemini remains default, automatic fallback stays enabled, paid-model use remains false, and the budget remains $0. No inference request was made. |
| Career comparison / ESCO lookup | Implemented — pending final verification | ESCO result normalization accepts linked self URIs, localized labels, and common response containers. Singular role terms are retried in plural form when no record is found, and the UI identifies unmatched titles. Live source responses were not checked. |
| Learning roadmap resource | Implemented — pending final verification | The canonical Machine Learning activity links to the official scikit-learn getting-started guide. Existing roadmap items without a saved URL receive that curated link during rendering; saved records are not rewritten. |
| Opportunity listings | Blocked | The empty state is accurate: no redistribution-authorized listing feed is connected. Official source links remain available; no listings were fabricated or scraped. |
| Offer Probability Timeline | Implemented — pending final verification | Insufficient-data display is the required safe state. No probability curve appears without calibrated outcomes or sourced assumptions. |
| Roadmap progress controls | Implemented — pending final verification | The screenshot shows saved items and controls. `0 of 3` reflects recorded student progress. Database writes were not re-exercised in this pass. |
| Fresh Vercel Preview | Implemented — pending final verification | Commit `32b4c9b6f9b0ffdd3776904f8cb46acd08000cca` is READY at [ORVEX Preview](https://orvex-preview-7boam5336-slash-193c.vercel.app). No production promotion. Runtime behavior remains unverified. |

## India-first first-party career catalog — 2026-11-30

| Work item | Status | Evidence / remaining gap |
|---|---|---|
| Career catalog content and schema | Implemented — pending final verification | Added 53 curated India-first role profiles, source references, aliases, canonical IDs, education examples, exploratory skill topics and adjacent directions. The scope is explicitly not exhaustive; ORVEX-authored guidance is distinguished from official occupational context in `docs/CAREER_CATALOG.md`. |
| Staging database catalog | Implemented — pending final verification | Applied additive migration `20261130132037_india_career_catalog` to `orvex-staging`; verified 53 active roles, five active source records, and active-row SELECT-only RLS for anon/authenticated. Production was not modified. |
| Canonical profile and career workflows | Implemented — pending final verification | Target role autocomplete now uses the ORVEX catalog. Career discovery uses staged catalog records with deterministic local fallback; role profile, Career Insight, Career Assistant and Decision Duel resolve ORVEX role IDs. Legacy ESCO lookup remains available for backward compatibility. |
| Project Mentor integration | Implemented — pending final verification | Project recommendations include matched catalog exploration topics as an explainable, capped ranking signal. These topics are not stated as role requirements or market demand. |
| Evidence and limitations | Implemented — pending final verification | Source links are dated; no salaries, job demand, listings or probabilities were imported. Public forums were excluded as non-authoritative. Build, compilation and diff checks are pending in this milestone. |
