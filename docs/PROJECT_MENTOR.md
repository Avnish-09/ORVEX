# ORVEX Project Mentor

Project recommendations are produced by `backend/app/intelligence/project_mentor.py` and exposed through the authenticated `GET /api/v1/project-mentor/recommendations` endpoint. It reuses the shared canonical taxonomy and the existing RLS-scoped profile, Evidence Ledger, portfolio and roadmap records.

## Recommendation policy

- The curated catalog is a starting set of seven bounded student projects. It is not a labor-market dataset.
- Only canonical skills with `assessment_verified` or `evidence_backed` provenance count as possessed. Self-reported canonical skills are identified separately. Custom and unresolved labels remain visible as unverified and never satisfy prerequisites.
- Ranking is deterministic: target-role fit, verified required-skill overlap and mapped industry interest add points; prerequisite gaps and project difficulty subtract points. The score is internal ordering only and is not displayed as a probability or hiring measure.
- Prerequisite expansion is explicit. The learning sequence includes tasks for missing canonical skills, implementation, and evidence preparation.
- Existing roadmap items are matched to canonical skill IDs. Planned/in-progress/completed learning activities are reflected in gap status and a capped deterministic ranking tie-breaker; completing a lesson never verifies a skill or removes the evidence requirement.
- Time ranges are bounded-scope estimates in focused hours. When weekly availability exists, the week range uses it. Otherwise, the output says that a temporary 4-hour-per-week planning assumption is being used. The student can replace that assumption by recording weekly availability.
- Completed/demonstrated project recommendations are excluded; currently planned or in-progress recommendations are also suppressed to prevent duplication. Recommendations recalculate on refresh from current persisted records.
- Career explanations describe transferable competencies only. No job, selection, salary, or market-demand claims are made.

## Persistence and adaptive workflow

Saving a recommendation creates an existing `orvex_projects` record, an `orvex_roadmaps` record, and ordered `orvex_roadmap_items`, then links project and roadmap IDs. Existing project milestones remain the completion workflow. Explicit demonstration still uses the existing `demonstrate_orvex_project` RPC to create evidence-backed skills. The Evidence Ledger, Career Twin, readiness, resume, and dashboard consume those existing records. Saving is client-sequenced, so a later insert failure can leave a project or roadmap saved; the UI reports which stage did not finish and the data is not rolled back.

The additive migration `supabase/migrations/202611300021_project_mentor.sql` adds the recommendation and roadmap references. It has **not** been applied to the connected Supabase project as part of this code change. Apply it through the normal reviewed migration process before enabling the new recommendation endpoint in an environment.

## Optional AI guidance

`POST /api/v1/ai/project-mentor` requires explicit `consent_to_ai: true`, uses the selected/automatic existing Gemini, Groq, or OpenRouter orchestration, existing free-model checks, provider selection rules, durable quota claim, response validation and usage recording. Manual provider selection remains strict. AI can add an implementation outline but cannot modify deterministic category, skill mapping, duration, verification, or recommendation ranking. It receives a minimized project and student context; institution, contact data, full resume text, and unrelated records are excluded.

## Scope and limitations

Catalog coverage is intentionally limited. Project-duration ranges and mappings are editorial planning assumptions, not measured completion-time data. Some profile preferences have no standardized field today. The current project save operation is not a database transaction across project, roadmap, and items. The linked roadmap screen and authenticated multi-user/RLS behavior require environment-level verification after migration application.
