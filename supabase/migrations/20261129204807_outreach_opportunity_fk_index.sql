-- Covers the outreach opportunity foreign key for relationship lookups/deletes.
create index if not exists orvex_outreach_drafts_opportunity_idx
  on public.orvex_outreach_drafts (opportunity_id);
