-- M4: persisted assessments, adaptive roadmap items, project demonstration, and reviewed resumes.
create table if not exists public.orvex_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_code text not null,
  assessment_version text not null,
  correct_answers smallint not null check (correct_answers between 0 and 3),
  question_count smallint not null default 3 check (question_count = 3),
  score_percent smallint not null check (score_percent between 0 and 100),
  passed boolean not null,
  answers jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists orvex_assessments_user_skill_idx on public.orvex_assessments(user_id, skill_code, created_at desc);
alter table public.orvex_assessments enable row level security;
create policy "Students read their own assessments" on public.orvex_assessments for select to authenticated using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.orvex_assessments from authenticated;
grant select on public.orvex_assessments to authenticated;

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
  v_answer_count integer;
begin
  if v_user_id is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  if jsonb_typeof(p_answers) <> 'object' or p_skill_code not in ('python-fundamentals','sql-fundamentals','data-analysis','communication') then
    raise exception 'Unsupported assessment.' using errcode = '22023';
  end if;
  select count(*) into v_answer_count from jsonb_object_keys(p_answers);
  if v_answer_count <> 3 then raise exception 'Answer all assessment questions.' using errcode = '22023'; end if;

  if p_skill_code = 'python-fundamentals' then
    v_correct := (case when lower(trim(p_answers->>'q1')) = 'list' then 1 else 0 end)
      + (case when lower(trim(p_answers->>'q2')) = 'len' then 1 else 0 end)
      + (case when lower(trim(p_answers->>'q3')) = 'dict' then 1 else 0 end);
  elsif p_skill_code = 'sql-fundamentals' then
    v_correct := (case when lower(trim(p_answers->>'q1')) = 'where' then 1 else 0 end)
      + (case when lower(trim(p_answers->>'q2')) = 'count' then 1 else 0 end)
      + (case when lower(trim(p_answers->>'q3')) = 'join' then 1 else 0 end);
  elsif p_skill_code = 'data-analysis' then
    v_correct := (case when lower(trim(p_answers->>'q1')) = 'median' then 1 else 0 end)
      + (case when lower(trim(p_answers->>'q2')) = 'missing' then 1 else 0 end)
      + (case when lower(trim(p_answers->>'q3')) = 'visualize' then 1 else 0 end);
  else
    v_correct := (case when lower(trim(p_answers->>'q1')) = 'audience' then 1 else 0 end)
      + (case when lower(trim(p_answers->>'q2')) = 'clarify' then 1 else 0 end)
      + (case when lower(trim(p_answers->>'q3')) = 'evidence' then 1 else 0 end);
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

create table if not exists public.orvex_roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_role text not null,
  available_weekly_hours numeric not null default 5 check (available_weekly_hours between 1 and 80),
  learning_preferences jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active','paused','complete')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.orvex_roadmap_items (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.orvex_roadmaps(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  phase text not null,
  title text not null,
  description text,
  skill_code text,
  resource_url text,
  resource_source text,
  effort_minutes integer check (effort_minutes is null or effort_minutes between 1 and 100000),
  prerequisites text[] not null default '{}',
  sort_order integer not null default 0,
  status text not null default 'planned' check (status in ('planned','in_progress','complete')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(roadmap_id, sort_order)
);
create index if not exists orvex_roadmaps_user_status_idx on public.orvex_roadmaps(user_id, status, updated_at desc);
create index if not exists orvex_roadmap_items_owner_idx on public.orvex_roadmap_items(user_id, roadmap_id, sort_order);
alter table public.orvex_roadmaps enable row level security;
alter table public.orvex_roadmap_items enable row level security;
create policy "Students manage their roadmaps" on public.orvex_roadmaps for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Students manage their roadmap items" on public.orvex_roadmap_items for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.orvex_roadmaps, public.orvex_roadmap_items to authenticated;

alter table public.orvex_projects drop constraint if exists orvex_projects_status_check;
alter table public.orvex_projects add constraint orvex_projects_status_check check (status in ('planned','in_progress','complete','demonstrated'));
alter table public.orvex_projects add column if not exists milestones jsonb not null default '[]'::jsonb;
alter table public.orvex_projects add column if not exists demonstrated_at timestamptz;

create table if not exists public.orvex_resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_role text,
  title text not null,
  resume_content jsonb not null,
  source_refs jsonb not null default '[]'::jsonb,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orvex_resume_versions enable row level security;
create policy "Students manage their resume versions" on public.orvex_resume_versions for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.orvex_resume_versions to authenticated;
