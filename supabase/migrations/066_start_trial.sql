-- start_trial(): a 14-day Starter trial without a card, for the mobile app.
-- Mirrors what Stripe writes for a checkout trial (tier_id starter, status
-- trialing, current_period_end = trial end) with no Stripe ids, so the
-- webhook never touches the row. One per account: any existing row refuses.

CREATE OR REPLACE FUNCTION public.start_trial()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.subscriptions%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  IF EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'trial already used';
  END IF;

  INSERT INTO public.subscriptions (user_id, tier_id, tier_version, status, current_period_end)
  VALUES (
    auth.uid(),
    'starter',
    (SELECT max(t.version) FROM public.tier_limits t WHERE t.tier_id = 'starter'),
    'trialing',
    NOW() + INTERVAL '14 days'
  )
  RETURNING * INTO v_row;

  RETURN to_jsonb(v_row);
END;
$$;

REVOKE ALL ON FUNCTION public.start_trial() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_trial() TO authenticated;
