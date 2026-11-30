-- Fix provider metadata validation and persist student-selected engine deadlines.
create or replace function public.record_orvex_ai_usage(
  p_provider text,
  p_model text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_latency_ms integer,
  p_cached boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_provider is null or p_provider not in ('gemini', 'groq', 'openrouter')
     or p_model is null or length(trim(p_model)) not between 1 and 120
     or (p_input_tokens is not null and p_input_tokens < 0)
     or (p_output_tokens is not null and p_output_tokens < 0)
     or p_latency_ms is null or p_latency_ms < 0
     or p_cached is null then
    raise exception 'Invalid usage metadata.' using errcode = '22023';
  end if;
  insert into public.orvex_ai_usage_events(
    user_id, provider, model, input_tokens, output_tokens, latency_ms, cached
  ) values (
    auth.uid(), p_provider, trim(p_model), p_input_tokens, p_output_tokens, p_latency_ms, p_cached
  );
  return jsonb_build_object('recorded', true);
end;
$$;
revoke all on function public.record_orvex_ai_usage(text, text, integer, integer, integer, boolean) from public, anon;
grant execute on function public.record_orvex_ai_usage(text, text, integer, integer, integer, boolean) to authenticated;

create table public.orvex_assessment_deadlines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_code text not null check (skill_code in ('python-fundamentals','sql-fundamentals','data-analysis','communication')),
  due_at date not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, skill_code)
);
create index orvex_assessment_deadlines_owner_due_idx
  on public.orvex_assessment_deadlines(user_id, due_at)
  where completed_at is null;
alter table public.orvex_assessment_deadlines enable row level security;
create policy "Students manage their own assessment deadlines"
  on public.orvex_assessment_deadlines for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.orvex_assessment_deadlines to authenticated;

alter table public.orvex_roadmap_items add column due_at date;
comment on column public.orvex_roadmap_items.due_at is 'Optional student-selected target date for this roadmap item; never inferred by ORVEX.';
