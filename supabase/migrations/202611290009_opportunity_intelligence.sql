-- Additional source-provided fields used for deterministic opportunity matching.
alter table public.orvex_opportunities add column if not exists description text;
alter table public.orvex_opportunities add column if not exists required_skill_codes text[] not null default '{}';
