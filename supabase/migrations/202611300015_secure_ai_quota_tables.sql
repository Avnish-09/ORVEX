-- AI daily quota state is accessed only by narrowly scoped security-definer RPCs.
-- Keep browser roles from querying or mutating these internal counters directly.
ALTER TABLE public.orvex_ai_user_daily_quota ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orvex_ai_global_daily_quota ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.orvex_ai_user_daily_quota FROM anon, authenticated;
REVOKE ALL ON TABLE public.orvex_ai_global_daily_quota FROM anon, authenticated;
