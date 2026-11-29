-- iOS App Store subscriptions; no stripe ids, so the period end is a deadline (_shared/entitlement.ts).
ALTER TABLE public.subscriptions ADD COLUMN apple_original_transaction_id TEXT UNIQUE;
