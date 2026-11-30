-- Store declared proficiency separately from evidence verification status.
-- 0=exploring, 1=foundational, 2=developing, 3=proficient, 4=advanced.
alter table public.orvex_evidence
  add column if not exists proficiency_level smallint;

alter table public.orvex_evidence
  add constraint orvex_evidence_proficiency_level_check
  check (proficiency_level is null or proficiency_level between 0 and 4);
