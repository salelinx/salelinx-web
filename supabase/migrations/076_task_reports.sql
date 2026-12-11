-- Task failure reports: the extension's Report button on a failed task's card
-- saves the failure here, and /admin/reports groups them by error.
--
-- Personal data: the user id with the task's error and its items'
-- marketplaces and errors, never listing titles. See docs/GDPR.md.

BEGIN;

CREATE TABLE IF NOT EXISTS public.task_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  feature TEXT NOT NULL CHECK (char_length(feature) <= 100),
  reason TEXT NOT NULL CHECK (char_length(reason) <= 2000),
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(details) <= 16384),
  app_version TEXT CHECK (char_length(app_version) <= 40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS task_reports_created_idx ON public.task_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS task_reports_user_idx ON public.task_reports (user_id);

ALTER TABLE public.task_reports ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.task_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.task_reports TO authenticated;

DROP POLICY IF EXISTS "task_reports own insert" ON public.task_reports;
CREATE POLICY "task_reports own insert"
  ON public.task_reports FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "task_reports admin read" ON public.task_reports;
CREATE POLICY "task_reports admin read"
  ON public.task_reports FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.enforce_task_report_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (
    SELECT count(*) FROM task_reports
    WHERE user_id = NEW.user_id AND created_at > now() - interval '24 hours'
  ) >= 30 THEN
    RAISE EXCEPTION 'task_report_daily_limit';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_task_report_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_task_report_limit ON public.task_reports;
CREATE TRIGGER trg_enforce_task_report_limit
  BEFORE INSERT ON public.task_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_task_report_limit();

CREATE OR REPLACE FUNCTION public.prune_task_reports()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM public.task_reports WHERE created_at < NOW() - INTERVAL '90 days';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.prune_task_reports() FROM PUBLIC, anon, authenticated;

COMMIT;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('prune-task-reports', '37 3 * * *', 'SELECT public.prune_task_reports()');
  ELSE
    RAISE NOTICE 'pg_cron not available; schedule prune_task_reports() manually (see docs/GDPR.md)';
  END IF;
END;
$$;
