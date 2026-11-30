-- Cover user and opportunity foreign-key lookups flagged by the Supabase performance advisor.
create index if not exists orvex_projects_user_id_idx on public.orvex_projects(user_id);
create index if not exists orvex_applications_opportunity_id_idx on public.orvex_applications(opportunity_id);
