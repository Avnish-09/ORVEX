# Database Schema

Supabase PostgreSQL stores private records under `auth.uid()` ownership. Additive schema changes are versioned with Alembic; every exposed table enables RLS and has owner predicates for each permitted operation. Country and currency use ISO codes. The current Supabase project contains a separate, empty legacy `student_data` table; ORVEX leaves it untouched.

## Core entities

- `student_profiles`: one row per Auth user; India/INR defaults and configurable education/location fields.
- `career_goals`, `skills`, `user_skills`, `skill_assessments`, `skill_evidence`.
- `roadmaps`, `roadmap_tasks`, `learning_resources`.
- `projects`, `project_milestones`, `certifications`.
- `resumes`, `resume_versions`.
- `opportunities`, `opportunity_matches`, `applications`, `outreach_drafts`, `follow_ups`.
- `ai_usage`, `notifications`, `career_activity`.
- `countries`, `currencies`, `education_systems`, `education_levels`, `academic_year_options`, and `opportunity_sources` configuration.

## Implemented additive tables

The applied migrations currently create `orvex_profiles`, `orvex_evidence`, `orvex_projects`, `orvex_opportunities`, `orvex_applications`, and `orvex_learning_items`. Every one has RLS enabled. Student-owned tables use `auth.uid()` ownership policies; opportunities are readable by authenticated students only when `verified_at` is present and are not student-writable. Students can write only `self_reported` skill evidence. Assessment-verified and evidence-backed records require a trusted assessment/review workflow, which is not implemented yet.

Owner and lookup indexes cover current list access and the opportunity/application foreign keys. The broader entity list above is the intended schema; assessments, career catalogs, roadmaps/tasks, resumes, AI usage and configuration catalogs remain to be migrated. No live opportunity row may be inserted without a source and original URL.
