-- Preserve application status history as student-entered events; never reinterpret it as a prediction.
alter table public.orvex_applications drop constraint if exists orvex_applications_status_check;
alter table public.orvex_applications add constraint orvex_applications_status_check
  check (status in ('saved','preparing','assessment','applied','interviewing','offered','rejected','withdrawn','pending'));

create table if not exists public.orvex_application_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid not null references public.orvex_applications(id) on delete cascade,
  status text not null check (status in ('saved','preparing','assessment','applied','interviewing','offered','rejected','withdrawn','pending')),
  occurred_at timestamptz not null default now()
);
create index if not exists orvex_application_events_owner_idx on public.orvex_application_events(user_id, application_id, occurred_at desc);
alter table public.orvex_application_events enable row level security;
create policy "Students read their application history" on public.orvex_application_events for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.orvex_application_events to authenticated;

create or replace function public.record_orvex_application_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.orvex_application_events(user_id, application_id, status)
      values (new.user_id, new.id, new.status);
  end if;
  return new;
end;
$$;
revoke all on function public.record_orvex_application_event() from public;
create trigger orvex_application_status_history
  after insert or update of status on public.orvex_applications
  for each row execute function public.record_orvex_application_event();
