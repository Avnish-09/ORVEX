-- Persist the link between a curated recommendation, its student project, and its roadmap.
-- Existing rows remain unchanged and continue to be protected by the existing project RLS.
alter table public.orvex_projects
  add column if not exists project_recommendation_id text,
  add column if not exists project_roadmap_id uuid references public.orvex_roadmaps(id) on delete set null;

create index if not exists orvex_projects_user_recommendation_idx
  on public.orvex_projects (user_id, project_recommendation_id, status);
