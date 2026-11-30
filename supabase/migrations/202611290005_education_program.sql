-- Store institution-specific degree names without limiting students to one country's catalog.
alter table public.orvex_profiles add column if not exists degree_program text;
