-- Shared, atomic AI request limits and metadata-only usage events.
create table if not exists public.orvex_ai_user_daily_quota (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_day date not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key(user_id, usage_day)
);
create table if not exists public.orvex_ai_global_daily_quota (
  usage_day date primary key,
  request_count integer not null default 0 check (request_count >= 0)
);
revoke all on public.orvex_ai_user_daily_quota, public.orvex_ai_global_daily_quota from anon, authenticated;

create or replace function public.claim_orvex_ai_request(p_user_limit integer, p_global_limit integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_day date := (now() at time zone 'UTC')::date;
  v_count integer;
begin
  if v_user_id is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  insert into public.orvex_ai_user_daily_quota(user_id, usage_day, request_count)
    values (v_user_id, v_day, 1)
    on conflict (user_id, usage_day) do update
      set request_count = public.orvex_ai_user_daily_quota.request_count + 1
      where public.orvex_ai_user_daily_quota.request_count < p_user_limit
    returning request_count into v_count;
  if v_count is null then return jsonb_build_object('allowed', false, 'scope', 'user'); end if;

  insert into public.orvex_ai_global_daily_quota(usage_day, request_count)
    values (v_day, 1)
    on conflict (usage_day) do update
      set request_count = public.orvex_ai_global_daily_quota.request_count + 1
      where public.orvex_ai_global_daily_quota.request_count < p_global_limit
    returning request_count into v_count;
  if v_count is null then
    update public.orvex_ai_user_daily_quota set request_count = greatest(0, request_count - 1)
      where user_id = v_user_id and usage_day = v_day;
    return jsonb_build_object('allowed', false, 'scope', 'global');
  end if;
  return jsonb_build_object('allowed', true, 'user_requests_today', (select request_count from public.orvex_ai_user_daily_quota where user_id = v_user_id and usage_day = v_day));
end;
$$;
revoke all on function public.claim_orvex_ai_request(integer, integer) from public;
grant execute on function public.claim_orvex_ai_request(integer, integer) to authenticated;

create table if not exists public.orvex_ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('gemini','openrouter')),
  model text not null check (length(model) <= 120),
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  latency_ms integer not null check (latency_ms >= 0),
  cached boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists orvex_ai_usage_owner_idx on public.orvex_ai_usage_events(user_id, created_at desc);
alter table public.orvex_ai_usage_events enable row level security;
create policy "Students read their AI usage metadata" on public.orvex_ai_usage_events for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.orvex_ai_usage_events to authenticated;

create or replace function public.record_orvex_ai_usage(p_provider text, p_model text, p_input_tokens integer, p_output_tokens integer, p_latency_ms integer, p_cached boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  if p_provider not in ('gemini','openrouter') or length(p_model) > 120 or p_latency_ms < 0 then
    raise exception 'Invalid usage metadata.' using errcode = '22023';
  end if;
  insert into public.orvex_ai_usage_events(user_id, provider, model, input_tokens, output_tokens, latency_ms, cached)
    values (auth.uid(), p_provider, p_model, p_input_tokens, p_output_tokens, p_latency_ms, p_cached);
  return jsonb_build_object('recorded', true);
end;
$$;
revoke all on function public.record_orvex_ai_usage(text, text, integer, integer, integer, boolean) from public;
grant execute on function public.record_orvex_ai_usage(text, text, integer, integer, integer, boolean) to authenticated;
