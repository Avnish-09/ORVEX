-- Extend existing AI usage metadata to every registered zero-cost provider.
-- Preserve user data and the existing RLS policy on the usage table.
alter table public.orvex_ai_usage_events
  drop constraint if exists orvex_ai_usage_events_provider_check;
alter table public.orvex_ai_usage_events
  add constraint orvex_ai_usage_events_provider_check
  check (provider in ('gemini', 'openrouter', 'groq'));

-- Cover the two foreign keys reported by the final Postgres advisor.
create index if not exists orvex_application_events_application_id_idx
  on public.orvex_application_events(application_id);
create index if not exists orvex_resume_versions_user_id_idx
  on public.orvex_resume_versions(user_id);
