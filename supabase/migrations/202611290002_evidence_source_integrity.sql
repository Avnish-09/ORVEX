-- Keep self-reported claims user-editable. Verified evidence must come from a trusted assessment or review flow.
drop policy if exists "Students manage their own evidence" on public.orvex_evidence;
create policy "Students read their own evidence" on public.orvex_evidence
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students add self-reported evidence" on public.orvex_evidence
  for insert to authenticated with check ((select auth.uid()) = user_id and evidence_type = 'self_reported');
create policy "Students update self-reported evidence" on public.orvex_evidence
  for update to authenticated using ((select auth.uid()) = user_id and evidence_type = 'self_reported')
  with check ((select auth.uid()) = user_id and evidence_type = 'self_reported');
create policy "Students delete self-reported evidence" on public.orvex_evidence
  for delete to authenticated using ((select auth.uid()) = user_id and evidence_type = 'self_reported');
