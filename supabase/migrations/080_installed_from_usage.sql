-- A device row alone misses quick first visits and rows pruned after 30 idle days.

CREATE OR REPLACE FUNCTION public.extension_installed(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.device_sessions d WHERE d.user_id = p_user_id)
    OR EXISTS (
      SELECT 1 FROM public.usage_counters c
      WHERE c.user_id = p_user_id
        -- WEB_COUNTERS in lib/admin/usage-sources.ts: written by the website, not the extension.
        AND c.feature NOT IN (
          'checkout_sessions', 'portal_sessions', 'delete_account_requests',
          'install_link_emails', 'shipping_label_emails', 'email_change_requests'
        )
    );
$$;

REVOKE ALL ON FUNCTION public.extension_installed(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trial_nudge_due()
RETURNS TABLE (user_id UUID, email TEXT, step SMALLINT, installed BOOLEAN)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.id, u.email::TEXT, COALESCE(n.step, 0)::SMALLINT, i.installed
  FROM auth.users u
  LEFT JOIN public.trial_nudges n ON n.user_id = u.id
  CROSS JOIN LATERAL (SELECT public.extension_installed(u.id) AS installed) i
  WHERE u.email IS NOT NULL
    AND u.email_confirmed_at IS NOT NULL
    AND (
      (u.raw_user_meta_data->>'marketing_opt_out') = 'false'
      -- 7 days keeps the first run off the 60-day backlog.
      OR (NOT i.installed AND u.created_at > NOW() - INTERVAL '7 days')
    )
    AND u.created_at > NOW() - INTERVAL '60 days'
    AND n.unsubscribed_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = u.id)
    AND NOT EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = u.id)
    -- Checkout would refuse these a trial, and the email offers one.
    AND NOT EXISTS (
      SELECT 1 FROM public.link_history l
      JOIN public.trial_history t USING (platform_account_hash)
      WHERE l.user_id = u.id
    )
    AND (
      (COALESCE(n.step, 0) = 0 AND u.created_at < NOW() - INTERVAL '1 day')
      OR (n.step = 1 AND u.created_at < NOW() - INTERVAL '4 days'
          AND n.last_sent_at < NOW() - INTERVAL '2 days')
    )
  ORDER BY u.created_at
  LIMIT 50;
$$;

REVOKE ALL ON FUNCTION public.trial_nudge_due() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trial_nudge_due() TO service_role;

CREATE OR REPLACE FUNCTION public.admin_funnel_accounts()
RETURNS TABLE (
  user_id uuid,
  signed_up_at timestamptz,
  confirmed boolean,
  source text,
  campaign text,
  device text,
  installed boolean,
  linked boolean,
  features text[],
  subscribed_at timestamptz,
  first_paid_at timestamptz,
  in_trial_now boolean,
  paying_now boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    u.id,
    u.created_at,
    u.email_confirmed_at IS NOT NULL,
    u.raw_user_meta_data -> 'signup_source' ->> 'source',
    u.raw_user_meta_data -> 'signup_source' ->> 'campaign',
    u.raw_user_meta_data -> 'signup_source' ->> 'device',
    public.extension_installed(u.id),
    EXISTS (SELECT 1 FROM public.linked_accounts l WHERE l.user_id = u.id)
      OR EXISTS (SELECT 1 FROM public.link_history h WHERE h.user_id = u.id),
    COALESCE(
      (SELECT array_agg(DISTINCT c.feature)
         FROM public.usage_counters c
        WHERE c.user_id = u.id AND c.count > 0),
      ARRAY[]::text[]
    ),
    s.subscribed_at,
    s.first_paid_at,
    COALESCE(s.in_trial_now, false),
    COALESCE(s.paying_now, false)
  FROM auth.users u
  LEFT JOIN LATERAL (
    SELECT
      min(sub.created_at) AS subscribed_at,
      min(sub.first_paid_at) AS first_paid_at,
      bool_or(
        sub.status = 'trialing'
        AND (sub.current_period_end IS NULL OR sub.current_period_end > now())
      ) AS in_trial_now,
      bool_or(sub.status = 'active' AND sub.first_paid_at IS NOT NULL) AS paying_now
    FROM public.subscriptions sub
    WHERE sub.user_id = u.id
      AND sub.stripe_subscription_id IS NOT NULL
  ) s ON TRUE
  WHERE public.is_admin()
    AND NOT EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = u.id)
  ORDER BY u.created_at;
$$;

REVOKE ALL ON FUNCTION public.admin_funnel_accounts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_funnel_accounts() TO authenticated;

-- Kept outside claim_device_session's 10-minute window so it never gates a real device.
INSERT INTO public.device_sessions (user_id, device_id, created_at, last_seen_at)
SELECT c.user_id, 'backfill', min(c.updated_at), LEAST(max(c.updated_at), now() - INTERVAL '11 minutes')
FROM public.usage_counters c
WHERE NOT EXISTS (SELECT 1 FROM public.device_sessions d WHERE d.user_id = c.user_id)
  AND public.extension_installed(c.user_id)
GROUP BY c.user_id;
