-- App Store and Google Play payments, written by apple-subscription and google-subscription and read by the admin console.

CREATE TABLE IF NOT EXISTS public.store_payments (
  -- Apple's transaction id or Google's order id.
  transaction_id TEXT PRIMARY KEY,
  store TEXT NOT NULL CHECK (store IN ('apple', 'google')),
  -- SET NULL: an accounting record outlives the account (docs/GDPR.md).
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tier_id TEXT NOT NULL,
  reason TEXT,
  -- Hundredths of the currency the customer paid in, tax included.
  amount INTEGER NOT NULL,
  refunded INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL
);

ALTER TABLE public.store_payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.store_payments FROM PUBLIC, anon, authenticated;
