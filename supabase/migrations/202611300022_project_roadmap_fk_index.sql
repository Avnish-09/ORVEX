-- Cover the project-to-roadmap foreign key for deletes and referenced-row checks.
create index if not exists orvex_projects_project_roadmap_idx
  on public.orvex_projects (project_roadmap_id);
