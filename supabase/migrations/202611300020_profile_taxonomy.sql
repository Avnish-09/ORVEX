-- Add canonical profile identifiers without rewriting or deleting legacy values.
alter table public.orvex_profiles
  add column if not exists career_interest_ids text[] not null default '{}',
  add column if not exists target_role_id text,
  add column if not exists degree_id text,
  add column if not exists branch_id text,
  add column if not exists branch_other text,
  add column if not exists study_year_id text,
  add column if not exists experience_level text,
  add column if not exists preferred_industries text[] not null default '{}',
  add column if not exists preferred_industry_ids text[] not null default '{}';

alter table public.orvex_evidence
  add column if not exists skill_taxonomy_id text,
  add column if not exists custom_unverified boolean not null default false;

alter table public.orvex_projects
  add column if not exists skill_taxonomy_ids text[] not null default '{}';

-- Backfill only values with an unambiguous exact canonical match. All source text remains intact.
update public.orvex_evidence set skill_taxonomy_id = case lower(trim(skill_code))
  when 'python' then 'python' when 'python-fundamentals' then 'python'
  when 'machine-learning' then 'machine-learning' when 'ml' then 'machine-learning'
  when 'sql' then 'sql' when 'sql-fundamentals' then 'sql'
  when 'data-analysis' then 'data-analysis' when 'javascript' then 'javascript'
  when 'typescript' then 'typescript' when 'react' then 'react' when 'communication' then 'communication'
  when 'research-methods' then 'research-methods' when 'excel' then 'excel' when 'pandas' then 'pandas'
  when 'statistics' then 'statistics' else null end
where skill_taxonomy_id is null;

-- Existing unknown records are retained and explicitly identified as not taxonomy-verified.
update public.orvex_evidence set custom_unverified = true
where skill_taxonomy_id is null and evidence_type = 'self_reported';

update public.orvex_profiles
set career_interest_ids = array_remove(array(
  select case lower(trim(value))
    when 'software engineering' then 'software-engineering' when 'software development' then 'software-engineering'
    when 'data science' then 'data-science' when 'research' then 'research'
    when 'product design' then 'product-design' when 'ux design' then 'product-design'
    when 'finance' then 'finance' when 'fintech' then 'finance'
    when 'climate technology' then 'climate-tech' when 'climate tech' then 'climate-tech' else null end
  from unnest(career_interests) value
), null) where cardinality(career_interest_ids) = 0 and cardinality(career_interests) > 0;

update public.orvex_profiles set degree_id = case lower(trim(degree_program))
  when 'b.tech' then 'btech' when 'btech' then 'btech' when 'bachelor of technology' then 'btech'
  when 'b.e.' then 'be' when 'be' then 'be' when 'bachelor of engineering' then 'be'
  when 'b.sc.' then 'bsc' when 'bsc' then 'bsc' when 'bachelor of science' then 'bsc'
  when 'b.a.' then 'ba' when 'ba' then 'ba' when 'b.com.' then 'bcom' when 'bcom' then 'bcom'
  when 'm.tech' then 'mtech' when 'mtech' then 'mtech' when 'm.sc.' then 'msc' when 'msc' then 'msc'
  when 'mba' then 'mba' when 'ph.d.' then 'phd' when 'phd' then 'phd' else null end
where degree_id is null and degree_program is not null;

update public.orvex_profiles as profile
set target_role_id = (
  select case lower(trim(goal->>'title'))
    when 'software developer' then 'software-developer' when 'software engineer' then 'software-developer'
    when 'data analyst' then 'data-analyst' when 'research assistant' then 'research-assistant'
    when 'product designer' then 'product-designer' when 'product manager' then 'product-manager' else null end
  from jsonb_array_elements(case when jsonb_typeof(profile.career_goals) = 'array' then profile.career_goals else '[]'::jsonb end) as goals(goal)
  where goal->>'status' = 'active'
  order by lower(trim(goal->>'title'))
  limit 1
)
where profile.target_role_id is null
  and exists (
    select 1 from jsonb_array_elements(case when jsonb_typeof(profile.career_goals) = 'array' then profile.career_goals else '[]'::jsonb end) as goals(goal)
    where goal->>'status' = 'active'
  );

create index if not exists orvex_evidence_user_taxonomy_idx
  on public.orvex_evidence(user_id, skill_taxonomy_id) where skill_taxonomy_id is not null;

-- Future project evidence uses taxonomy identifiers when available. Legacy/custom labels remain
-- visible as evidence records but are marked unverified so matching engines will not assume them.
create or replace function public.demonstrate_orvex_project(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.orvex_projects%rowtype;
  v_skill text;
  v_skill_code text;
  v_added integer := 0;
begin
  if auth.uid() is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  select * into v_project from public.orvex_projects
    where id = p_project_id and user_id = auth.uid() for update;
  if not found then raise exception 'Project not found.' using errcode = 'P0002'; end if;
  if v_project.status not in ('complete','demonstrated') then
    raise exception 'Complete the project milestones before demonstrating it.' using errcode = '22023';
  end if;
  update public.orvex_projects set status = 'demonstrated', demonstrated_at = coalesce(demonstrated_at, now()), updated_at = now()
    where id = p_project_id;
  if cardinality(coalesce(v_project.skill_taxonomy_ids, '{}')) > 0 then
    foreach v_skill in array v_project.skill_taxonomy_ids loop
      if not exists (select 1 from public.orvex_evidence e where e.user_id = auth.uid()
        and e.source_kind = 'project' and e.source_id = p_project_id and e.skill_taxonomy_id = v_skill
        and e.evidence_type = 'evidence_backed') then
        insert into public.orvex_evidence(user_id, skill_code, skill_taxonomy_id, custom_unverified, evidence_type, source_kind, source_id, description)
          values (auth.uid(), v_skill, v_skill, false, 'evidence_backed', 'project', p_project_id,
            'Student-demonstrated project: ' || v_project.title);
        v_added := v_added + 1;
      end if;
    end loop;
  else
    foreach v_skill in array coalesce(v_project.skills, '{}') loop
      v_skill_code := lower(regexp_replace(trim(v_skill), '\s+', '-', 'g'));
      if length(trim(v_skill)) > 0 and not exists (
        select 1 from public.orvex_evidence e where e.user_id = auth.uid() and e.source_kind = 'project'
          and e.source_id = p_project_id and e.skill_code = v_skill_code and e.evidence_type = 'evidence_backed'
      ) then
        insert into public.orvex_evidence(user_id, skill_code, custom_unverified, evidence_type, source_kind, source_id, description)
          values (auth.uid(), v_skill_code, true, 'evidence_backed', 'project', p_project_id,
            'Student-demonstrated project: ' || v_project.title);
        v_added := v_added + 1;
      end if;
    end loop;
  end if;
  return jsonb_build_object('project_id', p_project_id, 'status', 'demonstrated', 'evidence_records_added', v_added);
end;
$$;
revoke all on function public.demonstrate_orvex_project(uuid) from public;
grant execute on function public.demonstrate_orvex_project(uuid) to authenticated;
