-- release-watch adds the release_notes row once the Chrome Web Store serves a new version.
-- Guarded like 070; scheduling by the same name again replaces the job.
--
-- Reads the project's own address and anon key from vault (project_url, e.g.
-- https://<ref>.supabase.co, and anon_key), so the same file serves live and dev
-- and dev never calls live. Live ran an earlier version of this file with live's
-- address written in; its job is unchanged. A project without both secrets
-- skips the job with a NOTICE.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    RAISE NOTICE 'pg_cron not available; schedule release-watch manually';
  ELSIF to_regclass('vault.secrets') IS NULL
     OR (SELECT count(DISTINCT name) FROM vault.secrets WHERE name IN ('project_url', 'anon_key')) < 2 THEN
    RAISE NOTICE 'vault secrets project_url and anon_key are not both set; release-watch not scheduled';
  ELSE
    PERFORM cron.schedule(
      'release-watch',
      '*/15 * * * *',
      $job$select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/release-watch',
        headers := jsonb_build_object(
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'anon_key')
        ),
        timeout_milliseconds := 30000
      )$job$
    );
  END IF;
END;
$$;
