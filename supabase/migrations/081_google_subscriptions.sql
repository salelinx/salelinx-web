-- Android app Google Play subscriptions; like Apple's, no stripe ids, so the period end is a deadline (_shared/entitlement.ts).
ALTER TABLE public.subscriptions ADD COLUMN google_purchase_token TEXT UNIQUE;
