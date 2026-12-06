-- Analytics backup: what a seller types into the extension's Analytics tab
-- (salelinx-app src/features/analytics/cloud-backup.ts, docs/technical/ANALYTICS.md).
--
-- Sales come back from the marketplaces, but costs, expenses and stock costs
-- exist nowhere else, so every plan backs them up. One row per entry:
--   kind 'sale'    a sale's cost, personal flag, source and stockPicked
--   kind 'expense' a whole expense row; a deleted one keeps its deletedAt
--   kind 'stock'   what an item still listed cost and where it was bought
-- edited_at is the extension's edit time in ms: the newer side wins a merge.
--
-- Personal data: user id with amounts and short free text (expense note,
-- source). Cascades on account deletion, only the owner can read it, and the
-- export runbook includes it (docs/GDPR.md).
--
-- ALREADY APPLIED to the live project (2026-11-30, with
-- `supabase db query --linked -f`; verified: RLS on, one owner policy, no anon
-- access).
--
-- Apply by hand (supabase db query --linked -f), never db push. Re-runnable.

BEGIN;

CREATE TABLE IF NOT EXISTS public.analytics_entries (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('sale', 'expense', 'stock')),
  id TEXT NOT NULL CHECK (length(id) BETWEEN 1 AND 128),
  data JSONB NOT NULL CHECK (pg_column_size(data) <= 4096),
  edited_at BIGINT NOT NULL,
  PRIMARY KEY (user_id, kind, id)
);

ALTER TABLE public.analytics_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users access own analytics entries" ON public.analytics_entries;
CREATE POLICY "Users access own analytics entries"
  ON public.analytics_entries FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE ALL ON public.analytics_entries FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.analytics_entries TO authenticated;

COMMIT;
