-- iOS App Store payments, written by apple-subscription from Apple's notifications and read by the admin console.

CREATE TABLE IF NOT EXISTS public.apple_payments (
  transaction_id TEXT PRIMARY KEY,
  -- SET NULL: an accounting record outlives the account (docs/GDPR.md).
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tier_id TEXT NOT NULL,
  reason TEXT,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL,
  refunded_at TIMESTAMPTZ
);

ALTER TABLE public.apple_payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.apple_payments FROM PUBLIC, anon, authenticated;
