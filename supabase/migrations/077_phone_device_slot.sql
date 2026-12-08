-- =============================================================================
-- claim_device_session(): the mobile app gets its own slot, so a seller can
-- have one computer and one phone active at once. A phone is a device whose
-- self-reported user agent says iPhone, iPad or Android; the cap now counts
-- only other devices of the same kind.

CREATE OR REPLACE FUNCTION public.claim_device_session(p_device_id text, p_user_agent text DEFAULT NULL::text, p_takeover boolean DEFAULT false, p_extension_version text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id UUID := auth.uid();
  v_tier TEXT;
  v_cap INT;
  v_active_others INT;
  v_window INTERVAL := INTERVAL '10 minutes';
  v_phone BOOLEAN := COALESCE(p_user_agent ~ '(iPhone|iPad|Android)', false);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF p_device_id IS NULL OR length(p_device_id) < 8 OR length(p_device_id) > 64 THEN
    RAISE EXCEPTION 'invalid device id';
  END IF;

  DELETE FROM device_sessions
  WHERE user_id = v_user_id AND last_seen_at < now() - INTERVAL '30 days';

  SELECT s.tier_id INTO v_tier
  FROM subscriptions s
  WHERE s.user_id = v_user_id
    AND s.status IN ('active', 'trialing', 'past_due')
  ORDER BY s.created_at DESC
  LIMIT 1;

  SELECT COALESCE((tl.limits->>'max_active_devices')::int, 1) INTO v_cap
  FROM tier_limits tl
  WHERE tl.tier_id = v_tier AND tl.effective_until IS NULL
  ORDER BY tl.version DESC
  LIMIT 1;
  v_cap := GREATEST(COALESCE(v_cap, 1), 1);

  SELECT count(*) INTO v_active_others
  FROM device_sessions ds
  WHERE ds.user_id = v_user_id
    AND ds.device_id <> p_device_id
    AND ds.last_seen_at > now() - v_window
    AND COALESCE(ds.user_agent ~ '(iPhone|iPad|Android)', false) = v_phone;

  IF v_active_others >= v_cap AND NOT p_takeover THEN
    RETURN jsonb_build_object('ok', false, 'active_devices', v_active_others);
  END IF;

  IF p_takeover AND v_active_others >= v_cap THEN
    DELETE FROM device_sessions ds
    WHERE ds.user_id = v_user_id
      AND ds.device_id IN (
        SELECT device_id FROM device_sessions
        WHERE user_id = v_user_id
          AND device_id <> p_device_id
          AND last_seen_at > now() - v_window
          AND COALESCE(user_agent ~ '(iPhone|iPad|Android)', false) = v_phone
        ORDER BY last_seen_at ASC
        LIMIT (v_active_others - (v_cap - 1))
      );
  END IF;

  INSERT INTO device_sessions (user_id, device_id, user_agent, extension_version, last_seen_at)
  VALUES (v_user_id, p_device_id, left(p_user_agent, 400), left(p_extension_version, 32), now())
  ON CONFLICT (user_id, device_id) DO UPDATE
    SET last_seen_at = now(),
        user_agent = COALESCE(EXCLUDED.user_agent, device_sessions.user_agent),
        extension_version = COALESCE(EXCLUDED.extension_version, device_sessions.extension_version);

  RETURN jsonb_build_object('ok', true);
END;
$function$;

REVOKE ALL ON FUNCTION public.claim_device_session(TEXT, TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_device_session(TEXT, TEXT, BOOLEAN, TEXT) TO authenticated;
