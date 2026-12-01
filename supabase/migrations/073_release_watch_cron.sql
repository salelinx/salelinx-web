-- release-watch adds the release_notes row once the Chrome Web Store serves a new version.
-- Needs the anon key in vault as anon_key. Guarded like 070; scheduling by the same name again replaces the job.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'release-watch',
      '*/15 * * * *',
      $job$select net.http_post(
        url := 'https://owaxopwpktmffqsxavsz.supabase.co/functions/v1/release-watch',
        headers := jsonb_build_object(
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'anon_key')
        ),
        timeout_milliseconds := 30000
      )$job$
    );
  ELSE
    RAISE NOTICE 'pg_cron not available; schedule release-watch manually';
  END IF;
END;
$$;
