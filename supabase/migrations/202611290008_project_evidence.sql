-- A student may link work as evidence only after saving it as complete and explicitly demonstrating it.
create or replace function public.demonstrate_orvex_project(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.orvex_projects%rowtype;
  v_skill text;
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
  foreach v_skill in array coalesce(v_project.skills, '{}') loop
    if length(trim(v_skill)) > 0 and not exists (
      select 1 from public.orvex_evidence e where e.user_id = auth.uid() and e.source_kind = 'project'
        and e.source_id = p_project_id and e.skill_code = lower(regexp_replace(trim(v_skill), '\s+', '-', 'g'))
        and e.evidence_type = 'evidence_backed'
    ) then
      insert into public.orvex_evidence(user_id, skill_code, evidence_type, source_kind, source_id, description)
        values (auth.uid(), lower(regexp_replace(trim(v_skill), '\s+', '-', 'g')), 'evidence_backed', 'project', p_project_id,
          'Student-demonstrated project: ' || v_project.title);
      v_added := v_added + 1;
    end if;
  end loop;
  return jsonb_build_object('project_id', p_project_id, 'status', 'demonstrated', 'evidence_records_added', v_added);
end;
$$;
revoke all on function public.demonstrate_orvex_project(uuid) from public;
grant execute on function public.demonstrate_orvex_project(uuid) to authenticated;
