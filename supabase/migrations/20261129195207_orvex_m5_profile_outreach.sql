-- M5 profile context and reviewable, source-linked outreach drafts.
ALTER TABLE public.orvex_profiles
  ADD COLUMN IF NOT EXISTS career_interests text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS learning_preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS weekly_study_hours smallint NOT NULL DEFAULT 5
    CHECK (weekly_study_hours BETWEEN 1 AND 80),
  ADD COLUMN IF NOT EXISTS experience_summary text
    CHECK (experience_summary IS NULL OR char_length(experience_summary) <= 2000);

CREATE TABLE IF NOT EXISTS public.orvex_outreach_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id uuid NOT NULL REFERENCES public.orvex_opportunities(id) ON DELETE RESTRICT,
  recipient_name text CHECK (recipient_name IS NULL OR char_length(recipient_name) <= 160),
  recipient_email text CHECK (recipient_email IS NULL OR (char_length(recipient_email) <= 254 AND recipient_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 180),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 6000),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','sent')),
  approved_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orvex_outreach_owner_updated_idx
  ON public.orvex_outreach_drafts(user_id, updated_at DESC);

ALTER TABLE public.orvex_outreach_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage their own outreach drafts"
  ON public.orvex_outreach_drafts FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orvex_outreach_drafts TO authenticated;

COMMENT ON TABLE public.orvex_outreach_drafts IS
  'User-authored outreach drafts tied to verified opportunity records; ORVEX never sends without explicit approval.';
