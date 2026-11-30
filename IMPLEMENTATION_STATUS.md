# ORVEX Implementation Status

## Phase 1 — Complete product build

- [x] Product brief and India-first/global-ready constraints recorded.
- [x] Existing Supabase project identified; existing `student_data` table inspected and left untouched.
- [x] Figma design system and initial public, onboarding, and dashboard screens created.
- [x] Dashboard redesign to ORVEX Career Intelligence Cockpit; the approved responsive compositions are in the new Figma file. React implementation is now authorized and underway.
- [x] Frontend scaffold, public pages, authenticated shell, public career exploration, signup/sign-in, and initial onboarding.
- [x] Supabase Auth integration, additive ORVEX schema, RLS, migrations, and initial profile/evidence/project/learning persistence. Broader CRUD remains in progress.
- [~] M4 intelligence implementation is in build-first integration: assessments, roadmap activities, projects/evidence, readiness, resume editing/PDF, application history, career comparison, consented AI assistant and offer chart are implemented or in progress. See the feature-by-feature statuses in `docs/IMPLEMENTATION_MILESTONES.md`.
- [~] AI orchestration, manual provider choice, live model-catalog routes, zero-cost automatic routing, consent, atomic shared request quotas and usage metadata are implemented; response caching remains process-local. User confirmed Groq Free ($0); local calls are enabled for the allowlisted `openai/gpt-oss-20b`, but network restrictions prevented model-catalog and generation verification.
- [~] M4 comprehensive verification has started: frontend production build and tests, backend tests/Ruff, migration-history/RLS inspection and database advisors were checked. Authenticated browser CRUD, accessibility, SAST and live provider calls remain unverified. No M4 capability is marked verified complete yet.

## Phase 2 — Production hardening and delivery

- [ ] Unit, integration, browser, RLS, privacy, and provider-fallback tests.
- [ ] Accessibility, responsive, performance, and security review.
- [ ] Deployment configuration and environment/setup documentation.
- [ ] Public repository preparation and demo checklist.

## Current limitations

- The current approved Figma file is [ORVEX — Career Intelligence Cockpit](https://www.figma.com/design/vzcd5oqWc40f3yjVTaceb6/ORVEX---Career-Intelligence-Cockpit). The earlier Figma link in historical documents is preserved for traceability.
- Offer Timeline responsive frames were confirmed: Desktop `20:67`, Tablet `23:350`, Mobile `21:390`. The app currently presents the strict no-data state; it does not generate production probabilities.
- No verified opportunity source or calibrated offer model is configured. The application shows no fabricated listing or curve.
- Current implementation and verification details are tracked in [docs/IMPLEMENTATION_MILESTONES.md](docs/IMPLEMENTATION_MILESTONES.md). M4 is not complete: no live opportunity feed or calibrated offer model is connected; learning does not invent durations or automatically reschedule workload.
