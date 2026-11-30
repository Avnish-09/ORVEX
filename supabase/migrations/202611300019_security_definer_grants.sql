-- Narrow Data API execution of privileged functions to their intended callers.
-- The trigger function is invoked by PostgreSQL's trigger mechanism and is not
-- an RPC; it needs no direct EXECUTE grant to browser roles.
revoke execute on function public.claim_orvex_ai_request(integer, integer)
  from public, anon;
grant execute on function public.claim_orvex_ai_request(integer, integer)
  to authenticated;

revoke execute on function public.demonstrate_orvex_project(uuid)
  from public, anon;
grant execute on function public.demonstrate_orvex_project(uuid)
  to authenticated;

revoke execute on function public.record_orvex_ai_usage(text, text, integer, integer, integer, boolean)
  from public, anon;
grant execute on function public.record_orvex_ai_usage(text, text, integer, integer, integer, boolean)
  to authenticated;

revoke execute on function public.submit_orvex_assessment(text, jsonb)
  from public, anon;
grant execute on function public.submit_orvex_assessment(text, jsonb)
  to authenticated;

revoke execute on function public.record_orvex_application_event()
  from public, anon, authenticated;
