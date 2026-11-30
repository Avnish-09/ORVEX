-- ORVEX schema is additive. The existing public.student_data table is intentionally untouched.
create table if not exists public.orvex_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  country_code text not null default 'IN' check (char_length(country_code) = 2),
  currency_code text not null default 'INR' check (char_length(currency_code) = 3),
  education_system text,
  education_level text,
  institution text,
  academic_year text,
  location jsonb not null default '{}'::jsonb,
  career_goals jsonb not null default '[]'::jsonb,
  ai_consent jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orvex_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_code text not null,
  evidence_type text not null check (evidence_type in ('self_reported','assessment_verified','evidence_backed')),
  source_kind text,
  source_id uuid,
  confidence numeric check (confidence is null or confidence between 0 and 1),
  description text,
  occurred_at date,
  created_at timestamptz not null default now()
);

create table if not exists public.orvex_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  summary text,
  url text,
  skills text[] not null default '{}',
  status text not null default 'in_progress' check (status in ('planned','in_progress','complete')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orvex_opportunities (
  id uuid primary key default gen_random_uuid(),
  source_id text not null,
  source_url text not null,
  source_name text not null,
  title text not null,
  organization text,
  opportunity_type text not null,
  country_code text,
  currency_code text,
  location jsonb not null default '{}'::jsonb,
  remote_accessible_countries text[] not null default '{}',
  eligibility jsonb not null default '{}'::jsonb,
  compensation jsonb,
  verified_at timestamptz,
  closes_at timestamptz,
  created_at timestamptz not null default now(),
  unique (source_id, source_url)
);

create table if not exists public.orvex_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.orvex_opportunities(id) on delete restrict,
  status text not null default 'saved' check (status in ('saved','preparing','applied','interviewing','offered','rejected','withdrawn')),
  applied_at timestamptz,
  next_follow_up_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, opportunity_id)
);

create table if not exists public.orvex_learning_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  provider text,
  url text,
  skill_codes text[] not null default '{}',
  status text not null default 'planned' check (status in ('planned','in_progress','complete')),
  starts_at date,
  completed_at date,
  created_at timestamptz not null default now()
);

create index if not exists orvex_evidence_user_skill_idx on public.orvex_evidence(user_id, skill_code);
create index if not exists orvex_apps_user_status_idx on public.orvex_applications(user_id, status, updated_at desc);
create index if not exists orvex_opportunities_country_type_idx on public.orvex_opportunities(country_code, opportunity_type, closes_at);
create index if not exists orvex_learning_user_status_idx on public.orvex_learning_items(user_id, status, starts_at);

alter table public.orvex_profiles enable row level security;
alter table public.orvex_evidence enable row level security;
alter table public.orvex_projects enable row level security;
alter table public.orvex_opportunities enable row level security;
alter table public.orvex_applications enable row level security;
alter table public.orvex_learning_items enable row level security;

create policy "Students manage their own profile" on public.orvex_profiles for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Students manage their own evidence" on public.orvex_evidence for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Students manage their own projects" on public.orvex_projects for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Verified opportunities are readable" on public.orvex_opportunities for select to authenticated using (verified_at is not null);
create policy "Students manage their applications" on public.orvex_applications for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Students manage their learning items" on public.orvex_learning_items for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.orvex_profiles, public.orvex_evidence, public.orvex_projects, public.orvex_applications, public.orvex_learning_items to authenticated;
grant select on public.orvex_opportunities to authenticated;
