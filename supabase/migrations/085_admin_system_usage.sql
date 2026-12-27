CREATE OR REPLACE FUNCTION public.admin_system_usage()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_since timestamptz := now() - INTERVAL '30 days';
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  RETURN jsonb_build_object(
    'database_bytes', pg_database_size(current_database()),
    'file_bytes', (SELECT COALESCE(SUM((metadata->>'size')::bigint), 0) FROM storage.objects),
    'connections', (SELECT count(*) FROM pg_stat_activity WHERE backend_type = 'client backend'),
    'max_connections', current_setting('max_connections')::int,
    'active_users', (
      SELECT count(*) FROM auth.users u
      WHERE u.last_sign_in_at > v_since
         OR EXISTS (
           SELECT 1 FROM auth.sessions s
           WHERE s.user_id = u.id AND s.refreshed_at AT TIME ZONE 'UTC' > v_since
         )
    ),
    'failing_jobs', (
      SELECT COALESCE(jsonb_agg(j.jobname ORDER BY j.jobname), '[]'::jsonb)
      FROM cron.job j
      CROSS JOIN LATERAL (
        SELECT d.status FROM cron.job_run_details d
        WHERE d.jobid = j.jobid AND d.status IN ('succeeded', 'failed')
        ORDER BY d.runid DESC
        LIMIT 1
      ) last_run
      WHERE j.active AND last_run.status = 'failed'
    ),
    -- pg_cron counts a queued call as a success; the answer is only here, for 6 hours.
    'calls', (SELECT count(*) FROM net._http_response),
    'failed_calls', (
      SELECT count(*) FROM net._http_response WHERE status_code IS NULL OR status_code >= 400
    )
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_system_usage() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_system_usage() TO authenticated;
