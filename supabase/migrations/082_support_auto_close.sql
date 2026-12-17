-- Support "Send and close in 48h": an admin reply can start a 48-hour
-- countdown on its ticket. If the ticket's owner does not reply before it runs
-- out, a pg_cron job closes the ticket. A reply from the owner (website or
-- extension) stops the countdown, and the ticket stays open. See
-- docs/SUPPORT.md "Auto-close countdown".
--
--   1. support_ticket_replies.auto_close: set by the admin console on the reply
--      that starts the countdown. A CHECK keeps it to admin replies.
--   2. support_tickets.auto_close_at: when the countdown runs out, NULL when
--      none is running. Triggers set and clear it, so a reply and its
--      countdown are one INSERT, and the reply email send-support-email sends
--      can say the ticket will close.
--   3. support_ticket_replies_touch_parent(): 003's body plus the countdown.
--      An admin reply with auto_close starts it (48 hours from now, restarting
--      one already running), an owner's reply stops it, and a plain admin
--      reply leaves it as it is.
--   4. support_tickets_touch_updated_at(): 003's body plus stopping the
--      countdown whenever the ticket ends up closed (the admin's Close, or the
--      job below), so a closed ticket never carries one.
--   5. close_expired_support_tickets(): closes open tickets whose countdown
--      has run out. Every 10 minutes through pg_cron, so a ticket closes at
--      most 10 minutes late.
--
-- The 48 hours is AUTO_CLOSE_HOURS in lib/support/auto-close.ts as well;
-- tests/support-auto-close.test.ts checks the two agree.
--
-- An admin stops a countdown by setting auto_close_at to NULL (the existing
-- "Admins can update tickets" policy). Owners have no UPDATE policy on
-- support_tickets, so they cannot set or move it except by replying.
--
-- One transaction plus a guarded pg_cron schedule. Re-runnable.

BEGIN;

-- =============================================================================
-- 1 + 2. Columns
-- =============================================================================

ALTER TABLE public.support_ticket_replies
  ADD COLUMN IF NOT EXISTS auto_close BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.support_ticket_replies
  DROP CONSTRAINT IF EXISTS support_ticket_replies_auto_close_admin;
ALTER TABLE public.support_ticket_replies
  ADD CONSTRAINT support_ticket_replies_auto_close_admin
    CHECK (NOT auto_close OR is_admin);

ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS auto_close_at TIMESTAMPTZ;

-- The job's lookup. Few rows ever carry a countdown, so partial.
CREATE INDEX IF NOT EXISTS idx_support_tickets_auto_close_at
  ON public.support_tickets(auto_close_at)
  WHERE auto_close_at IS NOT NULL;

-- =============================================================================
-- 3. Reply trigger: start, stop or keep the countdown
-- =============================================================================
-- 003's body (reopen on a non-admin reply, admin replies never reopen) plus
-- the auto_close_at CASE. NOW(), not NEW.created_at: the client can supply
-- created_at on INSERT, the clock here cannot be moved.

CREATE OR REPLACE FUNCTION public.support_ticket_replies_touch_parent()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.support_tickets
    SET updated_at = NOW(),
        status = CASE
          WHEN NEW.is_admin = FALSE AND status = 'closed' THEN 'open'
          ELSE status
        END,
        auto_close_at = CASE
          WHEN NEW.is_admin = FALSE THEN NULL
          WHEN NEW.auto_close THEN NOW() + INTERVAL '48 hours'
          ELSE auto_close_at
        END
    WHERE id = NEW.ticket_id;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.support_ticket_replies_touch_parent()
  FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 4. Ticket trigger: a closed ticket carries no countdown
-- =============================================================================
-- Runs on every UPDATE of support_tickets, including the one the reply trigger
-- above makes: an admin reply with auto_close on a closed ticket therefore
-- starts nothing.

CREATE OR REPLACE FUNCTION public.support_tickets_touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  IF NEW.status = 'closed' THEN
    NEW.auto_close_at = NULL;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.support_tickets_touch_updated_at()
  FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 5. The job
-- =============================================================================
-- An owner's reply racing the job is safe either way: if the reply's UPDATE
-- holds the row first, the job re-checks the WHERE after the lock and finds no
-- countdown; if the job closes first, the reply then reopens the ticket (the
-- trigger above). No GRANT: only the cron job or the service role runs it.

CREATE OR REPLACE FUNCTION public.close_expired_support_tickets()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  closed_count INTEGER;
BEGIN
  UPDATE public.support_tickets
    SET status = 'closed'
    WHERE status = 'open'
      AND auto_close_at IS NOT NULL
      AND auto_close_at <= NOW();
  GET DIAGNOSTICS closed_count = ROW_COUNT;
  RETURN closed_count;
END;
$$;

REVOKE ALL ON FUNCTION public.close_expired_support_tickets()
  FROM PUBLIC, anon, authenticated;

COMMIT;

-- Guarded, same pattern as 070: an unguarded cron.schedule fails the whole
-- migration on a database without pg_cron. Scheduling by the same name again
-- replaces the job, so re-running is safe.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'close-expired-support-tickets',
      '*/10 * * * *',
      'SELECT public.close_expired_support_tickets()'
    );
  ELSE
    RAISE NOTICE 'pg_cron not available; schedule close_expired_support_tickets() every 10 minutes (see docs/SUPPORT.md)';
  END IF;
END;
$$;
