# ORVEX — Submission Notes

## Product summary

ORVEX connects career exploration, a student's goals, skill evidence, learning, projects and applications into a career workspace. India is the launch default (INR, Indian education and local opportunity context), with country, currency, education system and location represented as configurable data. The public site lets students explore before creating an account.

## Implemented in this repository

- Public landing page and career-path exploration.
- Public occupation search through the European Commission ESCO API (v1.2.0) with canonical source links.
- Supabase email/password signup and sign-in, protected workspace routing, and onboarding profile persistence.
- Global-ready profile fields with India/INR defaults, configurable country/currency codes, degree/program, institution, academic year and structured city/state.
- Responsive cockpit composition with Career Twin evidence categories and a meaningful next-action entry point.
- Student-owned self-reported skill, project and learning records with CRUD creation and clear provenance.
- Self-reported skill levels are stored distinctly from assessment-verified/evidence-backed provenance; deterministic gap comparison requires explicit proficiency values.
- Verified opportunity browsing and country/remote filters, plus saving opportunities and updating application status. The feed is currently empty because no verified source is configured.
- Settings for country, currency, education and city/state, plus an evidence-based progress view and downloadable plain-text resume draft built only from actual saved records.
- Decision Duel strategy controls, qualitative milestones, and the required week 0–12 offer probability chart empty state.
- FastAPI routes for health, locale configuration, public ESCO search, authenticated Career Twin/opportunities/offer timeline, and consented AI career explanations.
- Gemini/Groq/OpenRouter zero-cost-only AI adapters with strict response validation, bounded usage, error mapping and privacy-minimized inputs; provider usage was checked with generic data, not student data.
- Additive normalized Supabase tables for profile, skill evidence, projects, verified opportunity metadata, applications and learning items. RLS policies scope private records to the authenticated user; the existing `student_data` table was not altered.

## Integrity and scope

The connected project has no configured opportunity feed. Opportunity results are empty. It has no calibrated offer model or sourced scenario records, so Strategy A/B curves are not fabricated; the graph explains missing data. Persisted assessment attempts and foundational verification, adaptive roadmaps, project lifecycle/evidence, explainable readiness, reviewed resume/PDF export, and source-backed role/scenario comparisons are implemented pending final authenticated-workflow verification. No redistribution-safe verified opportunity source is configured, and no calibrated or sourced offer probabilities are available. AI supports provider selection and automatic zero-cost routing; the user confirmed Groq Free ($0), with `openai/gpt-oss-20b` selected, but live catalog and inference checks are blocked by workspace networking. M4 is not fully verified or complete.

## Design reference

[ORVEX — Career Intelligence Cockpit in Figma](https://www.figma.com/design/vzcd5oqWc40f3yjVTaceb6/ORVEX---Career-Intelligence-Cockpit). Responsive offer timeline frames are Desktop `20:67`, Tablet `23:350`, Mobile `21:390`.

## Verification

Build/test results are recorded in [IMPLEMENTATION_MILESTONES.md](IMPLEMENTATION_MILESTONES.md). The current frontend production build, 10 frontend tests, 25 backend tests and Ruff checks passed. Public browser smoke confirmed responsive widths and API health; the live ESCO search displayed the expected unavailable state because outbound access was blocked. Authenticated CRUD, full accessibility checks, fresh dependency audit and production behavior remain unverified.

## M5/M6 implemented scope and current verification (2026-11-30)

- Onboarding/settings include education and locale, career interests, self-reported skills, an optional student-described project, experience, learning preference and weekly availability. These values initialize the private Career Twin; skills remain explicitly self-reported.
- The consented AI assistant uses bounded RLS-scoped summaries across goals, evidence classes, assessments, roadmap learning, project summaries/status, resume metadata and applications. It omits contact information, resume text and chat transcripts.
- Applications include lifecycle status history and student-set follow-up dates. Notifications derive from saved follow-up dates and verified opportunity deadlines; ORVEX does not invent assessment, learning or project dates.
- Outreach drafts are private and tied to verified opportunity records. Gmail compose is a user-controlled handoff; API sending, OAuth and reply tracking are not configured. The opportunity source is not configured, so outreach currently has no source records to draft against.
- Current tests: frontend production build passed; frontend tests 10/10 passed; backend tests 25/25 passed (one deprecation warning); Ruff passed. Public browser smoke checked desktop/tablet/mobile widths without horizontal overflow and confirmed API health. ESCO live search failed due blocked outbound source access, and the interface showed the unavailable state.
- Connected database history is 001–016. Migration 016 added editable profile context and source-linked private outreach drafts. Read-only live queries confirmed owner policies/RLS on private profile and outreach data, RLS across the inspected student tables, and no direct browser CRUD grants on quota tables. No test student was created; two-user ownership isolation was not exercised.
- See [production readiness](PRODUCTION_READINESS.md) for the unactioned hosting, backup, monitoring, OAuth and release gates. No public repository push, screenshot set, or demo video is claimed.
