-- Brings the chain in line with live. Found 2 Dec 2026 by comparing dev (built
-- from these files) with live, object by object. Every statement is a no-op on
-- a database that already matches, so the file runs on both.

-- 1. listings: six engagement columns from 001 that live dropped by hand and
--    nothing in either repo reads or writes.
ALTER TABLE public.listings
  DROP COLUMN IF EXISTS views,
  DROP COLUMN IF EXISTS likes,
  DROP COLUMN IF EXISTS earnings,
  DROP COLUMN IF EXISTS messages,
  DROP COLUMN IF EXISTS offers,
  DROP COLUMN IF EXISTS promotion;

-- 2. usage_counters: an index made by hand on live. It repeats the first two
--    columns of the primary key (user_id, feature, period_key), which already
--    serves those lookups.
DROP INDEX IF EXISTS public.usage_counters_user_feature_idx;

-- 3. Live's copy of the referral display-name trigger function predates 007's
--    search_path and REVOKE; restate both.
ALTER FUNCTION public.referral_codes_display_name_guard() SET search_path = public;
REVOKE EXECUTE ON FUNCTION public.referral_codes_display_name_guard()
  FROM PUBLIC, anon, authenticated;

-- 4. The telemetry prune jobs that 010, 014 and 051 left to be scheduled by
--    hand. Live already has them with exactly these schedules and commands, and
--    scheduling by the same name replaces the job, so this changes nothing there.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('prune-endpoint-health', '23 3 * * *', 'SELECT public.prune_endpoint_health()');
    PERFORM cron.schedule('prune-crash-health', '29 3 * * *', 'SELECT public.prune_crash_health()');
    PERFORM cron.schedule('prune-action-health', '31 3 * * *', 'SELECT public.prune_action_health()');
  ELSE
    RAISE NOTICE 'pg_cron not available; schedule the prune jobs by hand (README, Post-apply steps)';
  END IF;
END;
$$;
