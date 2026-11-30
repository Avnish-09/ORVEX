-- A caller must not be able to raise their own daily quotas through the RPC.
create or replace function public.claim_orvex_ai_request(p_user_limit integer, p_global_limit integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_day date := (now() at time zone 'UTC')::date;
  v_count integer;
begin
  if v_user_id is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  if p_user_limit is null or p_user_limit < 1 or p_user_limit > 10
     or p_global_limit is null or p_global_limit < 1 or p_global_limit > 100 then
    raise exception 'Requested AI quotas exceed server policy.' using errcode = '22023';
  end if;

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
  return jsonb_build_object('allowed', true, 'user_requests_today',
    (select request_count from public.orvex_ai_user_daily_quota where user_id = v_user_id and usage_day = v_day));
end;
$$;
revoke all on function public.claim_orvex_ai_request(integer, integer) from public;
grant execute on function public.claim_orvex_ai_request(integer, integer) to authenticated;
