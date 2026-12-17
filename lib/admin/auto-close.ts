// Support "Send and close in 48h" (migration 082_support_auto_close.sql). The
// database owns the countdown: an admin reply with auto_close sets
// support_tickets.auto_close_at, a reply from the ticket's owner clears it,
// and the close-expired-support-tickets pg_cron job closes the ticket once it
// passes. These helpers only describe it in the admin console.

// Must match the INTERVAL in 082's support_ticket_replies_touch_parent();
// tests/support-auto-close.test.ts checks the two agree.
export const AUTO_CLOSE_HOURS = 48;

const MINUTE = 60_000;

// Whether a countdown is running. A closed ticket never carries one (the
// support_tickets trigger clears it), but the status check keeps a stale row
// in client state from showing a countdown after Close.
export function autoCloseRunning(ticket: {
  status: string;
  auto_close_at?: string | null;
}): boolean {
  return ticket.status !== "closed" && Boolean(ticket.auto_close_at);
}

// "Closes in 47h", "Closes in 12m", or "Closing soon" once the deadline has
// passed and the job (every 10 minutes) has not run yet. `nowMs` is passed in
// rather than read here, for the hydration reason in relative-time.ts.
export function autoCloseLabel(autoCloseAt: string, nowMs: number): string {
  const left = new Date(autoCloseAt).getTime() - nowMs;
  if (Number.isNaN(left) || left <= 0) return "Closing soon";
  const mins = Math.ceil(left / MINUTE);
  if (mins < 60) return `Closes in ${mins}m`;
  return `Closes in ${Math.floor(mins / 60)}h`;
}
