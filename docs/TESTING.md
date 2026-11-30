# Testing and verification

Updated 2026-11-30.

## Earlier M4 local checks

- Frontend: `npm run build` passed; `npm test -- --run` passed (5 tests).
- Backend: `python -m ruff check app tests` passed; `python -m pytest -q` passed (20 tests after M4.2 additions; one pytest-asyncio/Python 3.14 deprecation warning).
- Provider check: one generic no-student-data call succeeded for configured Gemini and OpenRouter free paths; see [AI integration](AI_INTEGRATION.md).
- Supabase: additive proficiency migration applied to the connected project. RLS was inspected on ORVEX tables before migration; no ownership policy/table was changed by this column-only migration.
- Figma: approved design remains the source of truth. This code milestone did not write to Figma.

## M4 autonomous closure recheck

- Frontend production build passed; frontend suite passed (5 tests).
- Backend suite passed (22 tests) with one Python 3.14 / pytest-asyncio deprecation warning; Ruff passed. The root `uv run` wrapper could not persist in the sandbox's AppData cache, so the existing backend `.venv` executables were used.
- `git diff --check` passed.
- Supabase migrations 001–015 are applied. Student-owned tables have RLS enabled. The two AI quota tables were updated by migration 015: RLS enabled, no direct `anon`/`authenticated` grants. Existing RPCs remain the only intended quota path.
- Figma file was inspected read-only. Offer timeline desktop, tablet and mobile frames each retain an explicit insufficient-data chart state.

## Not verified yet

- Authenticated CRUD with a real student's session in browser and FastAPI (no disposable test user was created in the connected project).
- Live ESCO results from the running local API (normalization and source-link tests are covered, but the external live call was not part of this run).
- Desktop/tablet browser visual QA and full accessibility audit.
- Multi-worker quota concurrency, production deployment, authorized opportunity feed ingestion, calibrated offer predictions, and student-authenticated assessment/roadmap/project workflows.
- Keyboard/screen-reader accessibility, desktop/tablet browser visual QA, PDF rendering and SAST.
- Dependency vulnerability audit could not be freshly completed in an earlier run because the package registry could not be reached; prior successful install audit reported zero advisories.

## M5/M6 integration update — 2026-11-30

- Onboarding and editable settings now save career interests, self-reported skill labels, optional student-entered project context, experience, learning preferences and weekly study availability alongside education and goals.
- The consented Career Assistant receives bounded, authenticated summaries of assessment, learning, project, resume-status and application records. It does not send resume body text, contact details or conversation history.
- Applications support user-set follow-up dates. In-app reminders now also use persisted assessment, learning and project milestone dates from migration 017; see the continuation verification below.
- Outreach saves private, source-linked user drafts and opens a Gmail compose window only after the current draft is saved and the user supplies a syntactically valid recipient address. ORVEX does not verify contacts, send mail, or track replies. Google OAuth is not configured.
- Migration 016 is applied. Verified live state: owner RLS policy and authenticated CRUD grants for outreach drafts; student tables remain RLS-enabled; quota tables have RLS enabled and no browser SELECT/INSERT/UPDATE/DELETE grants. No student test rows were created.
- Browser smoke at 1440px, 768px and 390px found no horizontal overflow on public career exploration. API `/health` returned `{"status":"ok","service":"orvex-api"}`. ESCO search was attempted from the UI and displayed its correct unavailable state because outbound access was blocked.
- That earlier check set passed a frontend build, 10 frontend tests, 25 backend tests, and Ruff. It was superseded by the M5/M6 continuation verification below (12 frontend tests, 26 backend tests). Full authenticated CRUD, keyboard/screen-reader accessibility, SAST, fresh dependency audit and production deployment checks remain unverified.

## M5/M6 continuation verification — 2026-11-30

- `npm run build`: passed (TypeScript and Vite production bundle).
- `npm run test:frontend`: passed, **12 tests**, including new reminder-selection cases for assessment, learning and project deadlines.
- `backend/.venv/Scripts/python.exe -m pytest backend/tests -q`: passed, **26 tests**, one Python 3.14 / pytest-asyncio deprecation warning.
- `backend/.venv/Scripts/python.exe -m ruff check backend/app backend/tests`: passed.
- `git diff --check`: passed for tracked diff; project files are currently untracked in this repository, so this is not full patch-diff assurance.
- Connected browser: public home and sign-in have no document/body horizontal overflow at 1440, 768 and 390 CSS pixels. Both sign-in inputs expose labels. A protected `/workspace` request redirects to `/login`. Browser console reported no errors. This does not verify authenticated workflows or every authenticated screen at each breakpoint.
- Supabase: version `20261129204807` is present. Assessment deadlines have owner RLS and authenticated-only grants; project/roadmap/outreach ownership policies remain; quota tables have RLS enabled and no direct `anon`/`authenticated` table grants. Security advisor has four intentional authenticated SECURITY DEFINER warnings and two quota RLS/no-policy INFO notices. Performance advisor now shows no unindexed foreign key; legacy `student_data` policy initplan warnings and unused-index notices remain. Health advisor clear.
- Read-only RPC privilege inspection confirmed all four SECURITY DEFINER functions have empty `search_path`, no anon execution, authenticated execution, and an `auth.uid()` check. This does not replace testing ownership behavior with two distinct signed-in users.
- Dependency audit: `npm audit --omit=dev` returned no audit data because DNS resolution for `registry.npmjs.org` failed. `pip-audit` is not installed. No SAST/secret-scanner result is available.
- Lockfile: generated with `npm --prefix frontend install --package-lock-only --ignore-scripts --offline`; Vercel config uses `npm --prefix frontend ci`. The offline npm audit cache reported zero vulnerabilities, but the advisory database could not be refreshed from the registry.
- Not verified: authenticated onboarding/profile/Career Twin persistence, multi-user RLS isolation, full intelligence-engine student journey, reminder persistence in browser, Gmail OAuth, successful user-facing Groq schema response, live external career sources, WCAG/keyboard/screen-reader, PDF visual output, backups/restore, monitoring, and production deployment/TLS/CORS.
- Current Groq documentation lists `openai/gpt-oss-20b`; Free base limits are 30 RPM, 1,000 RPD, 8,000 TPM and 200,000 TPD, subject to the account's organization limits. The model's Developer-tier input/output prices are listed separately. The account's authenticated catalog and inference were not reached due network restrictions; no request was sent. See [model list](https://console.groq.com/docs/models), [rate limits](https://console.groq.com/docs/rate-limits), and [model detail](https://console.groq.com/docs/model/openai/gpt-oss-20b).
- Root `vercel.json` parses as valid JSON and the local Vite production build passes. Vercel deployment itself, dependency installation in Vercel, runtime environment variables, and backend hosting/CORS remain unverified.
- `npm --prefix frontend ci --dry-run --ignore-scripts --offline`: passed against the generated lockfile without replacing the installed dependency tree.
- A local FastAPI production-mode smoke was attempted, but the sandbox denied loopback socket access; therefore production docs-disable, HSTS and configurable CORS behavior are unit/config reviewed, not runtime verified here.

## Supabase staging and grant verification — 2026-11-30

- User-provided staging project was confirmed active and empty. Applied 18 existing repository migrations in order and then migration `security_definer_grants` (local file `202611300019_security_definer_grants.sql`). Staging migration history now contains 19 entries.
- Staging: all 16 public tables have RLS enabled. Production project: all 17 public tables have RLS enabled. No student rows, test accounts, or email sends were created as part of this audit.
- The staging audit initially found the default PUBLIC/anon execute grant on `claim_orvex_ai_request`, `demonstrate_orvex_project`, `submit_orvex_assessment`, and the internal application trigger function. Migration 019 revoked PUBLIC/anon from browser-callable RPCs, preserved authenticated execution for those four operations, and revoked direct browser execution of the trigger function. Verified afterward: anon execution false for all five; authenticated true for the four RPCs and false for the trigger. Trigger remains installed and enabled.
- Applied migration 019 to the existing Supabase project after read-only verification that its grants were already safe. Both security advisors now have no anon SECURITY DEFINER warning; each retains four authenticated RPC warnings because these functions intentionally support signed-in app workflows. Both report two INFO notices for quota tables with RLS and no direct table policies; the tables also have no direct browser grants. Cross-user authorization remains unverified.
- The `.env` presence/config check printed no values and confirmed `GROQ_API_KEY` exists, Groq is enabled for `openai/gpt-oss-20b`, the zero-cost flag is true, the budget is zero, and the local Supabase URL/key pair still points to production. `.env` was not changed.
- Credential-backed Groq model-catalog GET failed again with `HttpRequestException`; no inference request was sent. A Supabase staging project does not provide network access to `api.groq.com`.

## Final refresh — 2026-11-30

- Re-run after migration 019: frontend production build passed; frontend tests passed (12/12); backend tests passed (26/26, one pytest-asyncio deprecation warning); Ruff passed.
- Staging migration history: 19 records; all 16/16 public tables have RLS enabled. Existing production: 19 migration records; all 17/17 public tables have RLS enabled. SECURITY DEFINER grants verified after migration 019: anon execution denied for application RPCs and trigger; authenticated execution retained only for the four signed-in application RPCs.
- Groq config presence/flags were checked without exposing values. Catalog request failed before HTTP response under outbound network restrictions; no inference request was sent. The configured model and Free account confirmation are not a successful live verification.
- Authenticated journeys, two-user isolation, live Groq inference, production security scanning, accessibility, backups/restore, monitoring and deployment remain unverified.

## Groq adapter focused verification — 2026-11-30

- One minimal call was sent through the real ORVEX `AIOrchestrator` and existing Groq adapter using the existing local `GROQ_API_KEY`, explicit Groq selection, `openai/gpt-oss-20b`, and non-personal test context. Groq model discovery succeeded and included the configured model; the completion endpoint returned a parseable adapter result.
- ORVEX rejected the returned completion at strict `CareerExplanation` schema validation (`InvalidAIResponse`). Therefore the live provider request, credentials, catalog/model selection and transport parsing were exercised, but a successful user-facing ORVEX explanation was **not** verified. No fallback occurred.
- The request claimed one in-memory daily quota slot. Persistent Supabase quota and usage RPC accounting were not exercised because this did not run under an authenticated API session.
- Focused tests: `pytest backend/tests/test_groq_provider.py backend/tests/test_ai_service.py -q` — **17 passed**, one existing Python 3.14/pytest-asyncio warning. Ruff passed on the adapter and changed tests.
- Security checks: `GROQ_API_KEY` is a backend `SecretStr`; response/status contracts expose configuration status only; errors are generic; logging records provider/model/token counts/latency only; frontend source contains no Groq key references. Tests cover model selection/result parsing, 429 mapping, malformed response, generic auth failure and status secret redaction.

## India qualification references — 2026-11-30

- Added current NCVET NQR qualification reference mapping for Data Analyst and Data Scientist roles. The mapping is country-scoped, filters records whose validity date has passed, includes source URLs and labels the terms as records rather than universal career ladders.
- Focused verification: `pytest backend/tests/test_nqr.py backend/tests/test_api.py -q` — 12 passed, one existing Python 3.14/pytest-asyncio warning. Ruff passed on all changed backend files. Frontend production build passed.
- Browser testing of the new reference section at tablet/mobile widths and authenticated source flow remains unverified.

## M4 closure pass — 2026-11-30

- After automatic-only invalid-output fallback and prompt contract changes: `backend/.venv/Scripts/python.exe -m pytest backend/tests -q` — **40 passed**, one existing Python 3.14 / pytest-asyncio deprecation warning.
- `npm test` — **12 passed** across 3 files.
- `npm run build` — passed, including TypeScript and Vite production output.
- `backend/.venv/Scripts/ruff.exe check backend/app backend/tests` — passed.
- Added provider routing tests: auto mode can continue to an approved fallback after invalid schema output; manually selected provider remains strict and makes no fallback call.
- Not verified: authenticated student journey, two-user RLS isolation, live ESCO/API availability, a successful Groq product-schema completion after prompt changes, PDF visual rendering, keyboard/screen-reader audit, or tablet/mobile UI for the NQR section. One Groq retest was attempted after the prompt change, but the local execution returned no result before its time window ended; the model outcome is unknown and is not counted as a pass.
- No feed import was attempted because official portal terms reviewed did not establish listing redistribution/API authorization. OGD India catalog search did not identify an active listing-level jobs/internships dataset; its open license is not a blanket license for records hosted on other portals.
- Browser smoke: `/discover` rendered the public career discovery screen with ESCO attribution and forecast caveat. `/workspace/opportunities` did not expose the signed-in page because the browser had no authenticated student session and showed the public experience instead. No authenticated UI or responsive breakpoint result is claimed.
## Project Mentor implementation check — 2026-11-30

- Focused backend checks: `backend/.venv/Scripts/python.exe -m pytest backend/tests/test_project_mentor.py backend/tests/test_ai_service.py backend/tests/test_api.py -q` — **32 passed**, with the existing Python 3.14 / pytest-asyncio deprecation warning.
- The new deterministic tests cover beginner, intermediate verified skills, completed/current project suppression, target-role changes, misspelled/custom and self-reported skills, prerequisite closure, and duration assumptions. AI service tests cover structured output validation, explicit consent, and selected Groq routing using a fake provider; this does not make a live provider call.
- Frontend `npm run build` passed (TypeScript and Vite production bundle).
- Frontend `npm test -- --run` passed — **19 tests across 6 files**.
- Ruff passed for the modified backend source after import cleanup.
- Migration `202611300021_project_mentor.sql` is additive and remains unapplied remotely. No connected database records or RLS policies were changed by this work.
- Not verified: browser rendering/keyboard behavior for the new recommendation and comparison composition; authenticated project+roadmap persistence with Supabase; roadmap insert compatibility in the connected project; two-user RLS isolation; live AI provider response for this prompt; transaction rollback across the three client-side inserts. The UI reports partial persistence failures; a transactional RPC is a future reliability improvement.

## M5/M6 closure verification — 2026-11-30

- `npm test -- --run` in `frontend/`: **19 passed** (6 files).
- `npm run build` in `frontend/`: passed TypeScript and Vite production build.
- `backend/.venv/Scripts/python.exe -m pytest tests -q`: **57 passed**, one Python 3.14 / pytest-asyncio deprecation warning.
- `backend/.venv/Scripts/python.exe -m ruff check app tests`: passed.
- `pip check` is unavailable because this virtualenv does not include pip. `npm audit` cannot reach `registry.npmjs.org` from this environment (`ENOTFOUND`); no current registry audit result is claimed. Dedicated SAST/secret scanners are not installed.
- Supabase staging migration ledger now has 22 records (through `202611300022_project_roadmap_fk_index`). Security/performance/health advisors were rerun: health clear; no unindexed FK finding; unused indexes are expected on empty tables; two quota-table INFO lints and four authenticated SECURITY DEFINER WARNs remain. The RPC definitions/grants were inspected, but two-user behavior was not exercised.
- No staging auth user was created. Authenticated onboarding, full student journey, ownership isolation, assessment/learning/project persistence, Gmail OAuth, and notification rendering remain unverified. Browser accessibility/responsive testing was not completed in this verification pass.
- CSP/HSTS unit assertions pass in backend suite. Vercel config parses as JSON and contains SPA fallback/header rules; no Vercel project is linked, so platform build/routing/runtime remains unverified.
- No production migration, Git push, public deployment, email send, or paid usage occurred.

## Authenticated browser smoke and environment mismatch — 2026-11-30

- The signed-in local browser session successfully loaded `/workspace`; workspace Discover stayed at `/workspace/discover`, and the ORVEX cockpit link returned to `/workspace`. A full reload on `/roadmap` retained the session and loaded saved direction/roadmap records. Eight authenticated routes (assessments, skills, roadmap, projects, opportunities, applications, notifications and settings) rendered without redirecting to sign-in.
- The local root `.env` points to the existing production Supabase project. The Projects page returned its explicit “Projects and evidence could not be loaded” state. Read-only schema inspection confirmed production does not have the canonical profile/evidence/project columns from migrations 020–021, while staging has them. The Projects error is therefore consistent with local UI/API and production schema drift; project recommender behavior against current staging was not verified.
- No production profile, project, roadmap, or application data was changed. After discovering the project target, remaining private workflows were not inspected against production.
- A second preview was started with temporary staging environment overrides (the existing `.env` was left unchanged), but the in-app browser could not connect to its port (`ERR_CONNECTION_REFUSED`). The preview was not usable; no staging-authenticated write workflow was run.
- M5 still needs a staging-backed authenticated journey. To resume, use a staging-targeted local app session; do not apply migrations 020–022 to production without explicit approval and the required backup/release process.

## Signed-in resume import attempt and authenticated screen sweep — 2026-11-30

- Parsed the user's one-page resume and manually attempted to save its education and experience summary in the already signed-in ORVEX browser account. Settings save failed with `Settings could not be saved. Check the country and currency codes.` even with the visible values `IN` and `INR`; the account was not updated.
- Tested adding Python from the skill autocomplete. Production taxonomy returned no canonical entries and offered only `Custom · unverified`. Saving was rejected because the connected schema cache has no `custom_unverified` column in `orvex_evidence`. No skill from the resume was saved; existing student records were left unchanged.
- Authenticated routes rendered without a sign-in redirect: cockpit, career discovery, career insight, assessments, skills, roadmap, projects, opportunities, applications, outreach, notifications, resume, progress, assistant and settings. The cockpit showed pre-existing `AiMl` direction, two skill records, one project and three roadmap activities. These are existing account records, not data imported from the resume.
- Cockpit and Decision Duel showed the Offer Probability Timeline with an accessible, explicit insufficient-data state and no fabricated curves. Decision Duel controls rendered. Offer prediction remains unavailable due missing validated outcomes.
- Failures observed in the signed-in production-connected app: ESCO search displayed “Career classification is unavailable right now”; assessment catalog unavailable/no checks; opportunities and profile evidence could not load; project portfolio load failed; career readiness reported some saved records could not load. The roadmap and resume preview loaded but reflected pre-existing `pythin`/`AiMl` records rather than the uploaded resume.
- Applications, outreach and notifications displayed honest empty states. AI features were not submitted because that would transmit profile context to a provider and no per-action consent was given. No application, email, assessment, project, reminder, or resume version was created.
- Environment root cause remains consistent with prior read-only inspection: local app targets the production Supabase project, which lacks profile taxonomy/evidence/project fields from migrations 020–021. No production migration or direct database write was attempted. Staging was not accessible through the current browser session.
- This is a route-level authenticated smoke test, not full feature verification: data writes, RLS isolation, AI, assessment submission/scoring, project lifecycle, resume save/PDF export, opportunity ingestion, responsive authenticated layouts, keyboard/screen-reader behavior and live source calls remain unverified or blocked. M4/M5/M6 are not complete.

## Vercel preview and GitHub initial push — 2026-11-30

- Created Vercel project `orvex-preview` under the connected Hobby account. Configured preview-only Supabase URL and publishable key for the existing staging project; no provider API keys were copied to Vercel. Git integration was not connected.
- Uploaded the 76-file app source set directly to Vercel, excluding `.env`, dependency directories, build outputs and caches. Vercel preview build status is `READY` at [ORVEX preview](https://orvex-preview-m9vfhzsdu-slash-193c.vercel.app). The Vercel project has SSO protection; a signed-in Vercel account may be required. The deployment has no production target or alias. Runtime/browser checks were not performed; Vercel deployment guidance says not to fetch the deployment URL for verification.
- An initial API call that explicitly set `target: "preview"` was returned by Vercel as `production` and was canceled before use. The final deployment omitted `target`; Vercel reports it as `preview` with `target: null`, `READY`, and no alias.
- Read-only GitHub inspection confirmed `Avnish-09/ORVEX` was empty (no branches/commits). Secret-pattern scan found no provider keys in workspace sources; `.env` is ignored and absent from the commit. Created initial commit `7b84984dc154178b8488f2c64b6c04bf551124fb` and pushed it as a normal new `main` branch. Working tree is clean.
- This preview is a deployable build, not release verification: provider AI keys are intentionally absent, authenticated staging journeys still lack a staging account, and production remains unchanged. M4/M5/M6 remain incomplete pending source feeds/terms, authenticated student workflow evidence, provider/runtime verification, and remaining security/accessibility/operations checks.

## Screenshot-reported fixes — 2026-11-30

- Frontend `npm run build`: passed (TypeScript and Vite production bundle).
- Backend `python -m compileall -q app`: passed.
- Test suites and live Gemini/Groq/OpenRouter requests were not run in this pass. AI response parsing is pending provider/runtime verification.
- ESCO normalization and plural-query fallback were implemented but not checked against live responses.
- The Machine Learning roadmap now links to the official scikit-learn guide, including for prior canonical roadmap items without saved URLs. No database rows were rewritten.
- No verified opportunity listings were added: source redistribution/API authorization is still absent. The empty listing state and direct official portal links remain intentional.
- The Offer Probability Timeline remains in its insufficient-data state. No probability figures or curves were introduced.
- AI keys are scoped to Preview only. Groq uses `openai/gpt-oss-20b` with the confirmed Free-plan flags; paid models remain disabled and the monthly budget remains zero. The code changes still require a fresh preview deployment and authenticated workflow check.

## Fresh preview deployment — 2026-11-30

- Commit `32b4c9b6f9b0ffdd3776904f8cb46acd08000cca` is deployed at [ORVEX Preview](https://orvex-preview-7boam5336-slash-193c.vercel.app). Vercel reports `READY`; no production promotion occurred.
- Deployment readiness confirms packaging/build completion only. Authenticated workflow behavior, live provider responses, live ESCO matching and opportunity feed availability remain unverified or blocked as documented above.

## India career catalog integration — 2026-11-30

- Added a versioned, first-party India career catalog with canonical roles, aliases, source references and explicit ORVEX-curated guidance. It currently covers 53 common student-facing profiles, not every occupation in India.
- Added an additive catalog/source migration. Staging verification found 53 active roles, five active sources, and active-row SELECT-only RLS. Production was not touched.
- Career autocomplete and explanation flows now resolve canonical catalog IDs. ESCO remains a compatibility lookup, not a dependency for India-first career exploration.
- Project Mentor consumes catalog topic overlap only as a bounded, explainable planning signal.
- No full test suite, authenticated browser journey, external feed or live AI call was run for this change. Focused build/compile checks will be recorded below.

### Career catalog quick checks — 2026-11-30

- `frontend`: `npm run build` passed.
- `backend`: local virtualenv `python -m compileall -q backend/app` passed.
- Catalog integrity check passed: 53 unique role IDs, five source IDs available, 64 canonical skill IDs, all career exploration topic IDs resolve to the canonical skill taxonomy.
- `git diff --check` passed (Git emitted only its configured LF/CRLF normalization warnings).
- Automated test suites and authenticated browser flows were not run. Staging row/RLS evidence is recorded in `docs/IMPLEMENTATION_MILESTONES.md`.
