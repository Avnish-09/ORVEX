-- Harden direct RPC calls so only public assessment answer shapes are accepted.
create or replace function public.submit_orvex_assessment(p_skill_code text, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_correct smallint := 0;
  v_score smallint;
  v_passed boolean;
  v_assessment_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  if p_skill_code is null or p_answers is null or p_skill_code not in ('python-fundamentals','sql-fundamentals','data-analysis','communication')
     or jsonb_typeof(p_answers) <> 'object'
     or p_answers ?| array['__proto__','constructor']
     or (select count(*) from jsonb_object_keys(p_answers)) <> 3
     or not (p_answers ?& array['q1','q2','q3'])
     or octet_length(p_answers::text) > 512 then
    raise exception 'Unsupported assessment answer shape.' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_each(p_answers) answer where jsonb_typeof(answer.value) <> 'string' or length(answer.value #>> '{}') > 40) then
    raise exception 'Assessment answers must be short strings.' using errcode = '22023';
  end if;
  if p_skill_code = 'python-fundamentals' then
    if p_answers->>'q1' not in ('list','tuple','str') or p_answers->>'q2' not in ('len','size','count') or p_answers->>'q3' not in ('dict','set','float') then raise exception 'Invalid assessment choice.' using errcode = '22023'; end if;
    v_correct := (case when p_answers->>'q1' = 'list' then 1 else 0 end) + (case when p_answers->>'q2' = 'len' then 1 else 0 end) + (case when p_answers->>'q3' = 'dict' then 1 else 0 end);
  elsif p_skill_code = 'sql-fundamentals' then
    if p_answers->>'q1' not in ('where','order','limit') or p_answers->>'q2' not in ('count','sum','avg') or p_answers->>'q3' not in ('join','union','index') then raise exception 'Invalid assessment choice.' using errcode = '22023'; end if;
    v_correct := (case when p_answers->>'q1' = 'where' then 1 else 0 end) + (case when p_answers->>'q2' = 'count' then 1 else 0 end) + (case when p_answers->>'q3' = 'join' then 1 else 0 end);
  elsif p_skill_code = 'data-analysis' then
    if p_answers->>'q1' not in ('median','mean','range') or p_answers->>'q2' not in ('missing','colors','labels') or p_answers->>'q3' not in ('visualize','discard','average') then raise exception 'Invalid assessment choice.' using errcode = '22023'; end if;
    v_correct := (case when p_answers->>'q1' = 'median' then 1 else 0 end) + (case when p_answers->>'q2' = 'missing' then 1 else 0 end) + (case when p_answers->>'q3' = 'visualize' then 1 else 0 end);
  else
    if p_answers->>'q1' not in ('audience','length','jargon') or p_answers->>'q2' not in ('clarify','guess','delay') or p_answers->>'q3' not in ('evidence','adjective','promise') then raise exception 'Invalid assessment choice.' using errcode = '22023'; end if;
    v_correct := (case when p_answers->>'q1' = 'audience' then 1 else 0 end) + (case when p_answers->>'q2' = 'clarify' then 1 else 0 end) + (case when p_answers->>'q3' = 'evidence' then 1 else 0 end);
  end if;
  v_score := round((v_correct::numeric / 3) * 100)::smallint;
  v_passed := v_correct >= 2;
  insert into public.orvex_assessments(user_id, skill_code, assessment_version, correct_answers, score_percent, passed, answers)
    values (v_user_id, p_skill_code, 'm4-v1', v_correct, v_score, v_passed, p_answers)
    returning id into v_assessment_id;
  if v_passed then
    insert into public.orvex_evidence(user_id, skill_code, evidence_type, source_kind, source_id, proficiency_level, description)
      values (v_user_id, p_skill_code, 'assessment_verified', 'assessment', v_assessment_id, 1, 'Passed ORVEX M4 foundational assessment (2 of 3 or more).');
  end if;
  return jsonb_build_object('assessment_id', v_assessment_id, 'skill_code', p_skill_code, 'correct_answers', v_correct,
    'question_count', 3, 'score_percent', v_score, 'passed', v_passed,
    'verification_policy', 'At least 2 of 3 correct awards foundational assessment-verified evidence (level 1).');
end;
$$;
revoke all on function public.submit_orvex_assessment(text, jsonb) from public;
grant execute on function public.submit_orvex_assessment(text, jsonb) to authenticated;
