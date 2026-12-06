-- Unused since trials moved to Stripe Checkout, and it let any signed-in user start a card-free trial.
--
-- start_trial() was created on live by 066_start_trial.sql from the unmerged
-- feat/mobile-app-backend branch, so no migration on main creates it. Guarded so
-- the chain still builds a fresh database (dev, local); on live the function
-- exists and this revokes exactly as before.
DO $$
BEGIN
  IF to_regprocedure('public.start_trial()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.start_trial() FROM PUBLIC, anon, authenticated;
  END IF;
END
$$;
