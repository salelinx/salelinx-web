-- Replaces 051: its top_code subquery rescanned the window for every row returned.
CREATE OR REPLACE FUNCTION public.admin_action_health(p_window_hours integer DEFAULT 168)
RETURNS TABLE(
  action text,
  platform text,
  extension_version text,
  ok bigint,
  failed bigint,
  empty bigint,
  top_code text,
  last_seen timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  p_window_hours := LEAST(GREATEST(COALESCE(p_window_hours, 168), 1), 2160);

  RETURN QUERY
  WITH by_code AS (
    SELECT h.action, h.platform, h.extension_version, h.outcome, h.code,
      SUM(h.count) AS n, MAX(h.bucket_hour) AS newest
    FROM public.action_health h
    WHERE h.bucket_hour >= NOW() - (p_window_hours * INTERVAL '1 hour')
    GROUP BY h.action, h.platform, h.extension_version, h.outcome, h.code
  )
  SELECT
    b.action,
    b.platform,
    b.extension_version,
    COALESCE(SUM(b.n) FILTER (WHERE b.outcome = 'ok'), 0)::bigint,
    COALESCE(SUM(b.n) FILTER (WHERE b.outcome = 'failed'), 0)::bigint,
    COALESCE(SUM(b.n) FILTER (WHERE b.outcome = 'empty'), 0)::bigint,
    (ARRAY_AGG(b.code ORDER BY b.n DESC) FILTER (WHERE b.outcome = 'failed'))[1],
    MAX(b.newest)
  FROM by_code b
  GROUP BY b.action, b.platform, b.extension_version
  ORDER BY b.action, b.platform, b.extension_version DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_action_health(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_action_health(integer) TO authenticated;
