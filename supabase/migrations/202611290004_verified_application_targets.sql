-- Applications must reference records from a verified opportunity source.
drop policy if exists "Students manage their applications" on public.orvex_applications;
create policy "Students read their applications" on public.orvex_applications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students create applications for verified opportunities" on public.orvex_applications
  for insert to authenticated with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.orvex_opportunities opportunity
      where opportunity.id = opportunity_id and opportunity.verified_at is not null
    )
  );
create policy "Students update applications for verified opportunities" on public.orvex_applications
  for update to authenticated using ((select auth.uid()) = user_id) with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.orvex_opportunities opportunity
      where opportunity.id = opportunity_id and opportunity.verified_at is not null
    )
  );
create policy "Students delete their applications" on public.orvex_applications
  for delete to authenticated using ((select auth.uid()) = user_id);
