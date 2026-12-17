# Support tickets

End-to-end picture of how a user files a support ticket (from the website or the Chrome extension), how it lands in `support@salelinx.com`'s Gmail, how staff manage and reply to it, and how the user is kept in the loop by email.

## Pieces

| Piece                            | Repo                       | Role                                                                                       |
| -------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------ |
| Contact form `/help/support`     | `salelinx-web`           | User-facing, login-gated: the "send us a message" new-ticket form. Reachable from the public `/help` hub. |
| Ticket history `/account/tickets`| `salelinx-web`           | User-facing: the user's own tickets + threads + reply box (track-only; no new-ticket form). |
| Admin console `/admin/support`   | `salelinx-web`           | Staff management surface (ticket table, detail/thread, reply, "Send and close in 48h", close/reopen/delete). Lives in the dedicated `/admin` console, NOT under `/account`. See `docs/ADMIN.md`. |
| Extension Support tab            | `salelinx-app`| New-ticket form (with diagnostics) + read-only "my tickets" list + a deep-link to the web hub |
| `support_tickets` table          | shared Supabase            | One row per ticket. Columns: type, message, platform, status, diagnostics (app_version, tier_id, source, user_agent, locale), `notification_message_id`, `auto_close_at` |
| `support_ticket_replies` table   | shared Supabase            | One row per reply (user or admin), `is_admin` flag stamped server-side, `auto_close` on the admin reply that started a countdown |
| `close-expired-support-tickets`  | shared Supabase (pg_cron)  | Every 10 minutes: closes open tickets whose auto-close countdown ran out (migration `082_support_auto_close.sql`) |
| `admin_users` table + `is_admin()` | shared Supabase          | Admin membership + the RLS helper that gates the admin panel and admin writes              |
| Database Webhook x2              | Supabase dashboard         | Fire on INSERT into each of the two tables                                                 |
| `send-support-email`             | `salelinx-web`           | Edge Function. Sends staff notifications, the user auto-ack, and admin-reply-to-user emails via Resend; persists Message-ID |
| Resend + Google Workspace        | external                   | Resend sends From `support@salelinx.com`; Gmail receives at the same address               |

## Who does what

- **Users** file from the login-gated contact form at `/help/support` (reached from the public `/help` hub), and track + reply to their tickets at `/account/tickets`. They can also file from the extension Support tab, which is read-only for existing threads and deep-links to the website to reply.
- **Staff** triage in two places: the `support@salelinx.com` Gmail inbox (notifications land there) and the admin console at `/admin/support` (the dedicated, internal `/admin` area, gated to `admin_users` members), where they reply, reply and start a 48-hour auto-close countdown, close/reopen, and delete tickets. Every admin action records an `admin_audit_log` entry; deletes require step-up re-auth. See `docs/ADMIN.md`.
- The website is the canonical management surface; the extension's old admin panel was removed from the shipped bundle.

## End-to-end flow

```
User files a ticket (web form OR extension Support tab)
  ▼
INSERT INTO support_tickets (user_id, type, message, platform, source, ...)
  - web sets source='web' + locale + user_agent
  - extension sets source='extension' + app_version + tier_id + locale
  ▼
Database Webhook "support-ticket-created" fires
  ▼
POST {project-ref}.supabase.co/functions/v1/send-support-email
  x-support-webhook-secret: <secret>
  ▼
Edge Function (new ticket):
  1. Verify x-support-webhook-secret
  2. Look up author email via auth.admin.getUserById(record.user_id)  (service role)
  3. Send STAFF notification  -> To: support@salelinx.com, Reply-To: author
  4. Persist Message-ID to support_tickets.notification_message_id
  5. Send AUTO-ACK to author  -> To: author, Reply-To: support@  (best-effort)
  ▼
Staff see the ticket in Gmail AND in the /admin/support console.
The user gets an auto-ack and can track the ticket at /account/tickets.

Staff reply (admin panel inserts a reply row with is_admin = true)
  ▼
Database Webhook "support-ticket-reply-created" fires
  ▼
Edge Function (reply), is_admin = true:
  1. Load the parent ticket (need its user_id - the OWNER)
  2. Look up the OWNER's email (ticket.user_id, NOT the admin's id)
  3. Send the reply -> To: owner, From: support@, Reply-To: support@
     (presented as "SaleLinx Support"; admin identity never shown)
  ▼
The user receives the reply by email and also sees it in their thread.

User replies (web reply box inserts a reply row with is_admin = false)
  ▼
Edge Function (reply), is_admin = false:
  1. Load the parent ticket
  2. Send a STAFF notification -> To: support@, Reply-To: user,
     threaded under notification_message_id
  ▼
Gmail threads the user reply under the original notification.
```

## Email routing summary

| Trigger                         | To                  | From                 | Reply-To             | Threaded?                  |
| ------------------------------- | ------------------- | -------------------- | -------------------- | -------------------------- |
| New ticket (staff notif)        | `SUPPORT_NOTIFY_TO` | `SUPPORT_NOTIFY_FROM`| ticket author        | owns `notification_message_id` |
| New ticket (auto-ack)           | ticket author       | `SUPPORT_NOTIFY_FROM`| `SUPPORT_NOTIFY_NOREPLY` | no (standalone)        |
| User reply (staff notif)        | `SUPPORT_NOTIFY_TO` | `SUPPORT_NOTIFY_FROM`| user                 | under `notification_message_id` |
| Admin reply (to user)           | ticket **owner**    | `SUPPORT_NOTIFY_FROM`| `SUPPORT_NOTIFY_NOREPLY` | no (owner never saw the staff thread) |

**User-facing mail is Reply-To no-reply on purpose.** There is no inbound email
handler, so an emailed reply never becomes a `support_ticket_replies` row - it
would land in a mailbox and be invisible in the extension, on the website, and
in the admin console. Both user-facing templates therefore say replies aren't
monitored and link to `salelinx.com/account/tickets` (and mention the extension's
Support tab) instead. `SUPPORT_NOTIFY_NOREPLY` falls back to `SUPPORT_NOTIFY_FROM`
when unset, so a missing secret can't silently route users back into the trap.

Staff notifications keep `Reply-To: <user>` so the team can still mail a customer
directly - note that doing so bypasses the ticket, and the customer's answer
won't be recorded either.

The admin-reply recipient is the **ticket owner** (`ticket.user_id`), never the admin who authored the reply (`record.user_id`). This is the single most important correctness detail in the function.

## Threading details

We use RFC 5322 `Message-ID` / `In-Reply-To` / `References` headers, not subject-based threading. Resend doesn't return the raw SMTP Message-ID, but generates IDs in a stable format: `<{resend_email_id}@{sending_domain}>`. We reconstruct that from the `id` in the response + the domain of `SUPPORT_NOTIFY_FROM`, then persist it on the ticket as `notification_message_id`. The staff-side thread (new-ticket notif + user replies) threads under that id. Admin-reply-to-user emails are intentionally NOT threaded under it (the user never received the staff message); subject reuse keeps them loosely grouped in the user's inbox.

## Subject format

`[<Type>] <first 50 chars of the message>` for the staff notification and admin reply. `<Type>` is `Bug` / `Feature` / `Feedback`. The auto-ack uses a friendlier subject (`We received your support request [<Type>]`). Platform is not in the subject; it shows up in the staff notification body as a `Platform:` row.

## Retention and personal data

- Closed tickets (and their replies, via cascade) are purged 24 months after
  their last update by `purge_old_support_tickets()` (migration
  `003_support.sql`, scheduled nightly via pg_cron). This matches the
  retention period stated in the privacy policy.
- `support_tickets.user_id` cascades on user deletion (003_support.sql), so
  the account deletion runbook in `docs/GDPR.md` removes tickets automatically.
- The ticket-delete audit entry deliberately records only `type`, `created_at`,
  and `reauthenticated` - never the message body or user_id, so audit rows do
  not outlive an erasure request.
- The Edge Function logs user UUIDs but never email addresses or message
  content (see the development rules in `docs/GDPR.md`).
- The purge only reaches the database: notification copies in the
  `support@salelinx.com` inbox are cleaned up manually.

## Where things live

| Concern                                      | File                                                            |
| -------------------------------------------- | --------------------------------------------------------------- |
| Edge Function (single file: handler + email rendering) | `supabase/functions/send-support-email/index.ts`      |
| Function gateway config                      | `supabase/config.toml` (`[functions.send-support-email]`)       |
| Diagnostics + source columns                 | `support_tickets` (migration `003_support.sql`)                 |
| Auto-close countdown (columns, triggers, job) | migration `082_support_auto_close.sql`; console helpers in `lib/admin/auto-close.ts` |
| Threading column                             | `support_tickets.notification_message_id` (migration `003_support.sql`) |
| Tickets + replies schema + admin RLS         | migration `003_support.sql`                                     |
| User contact form (create)                   | `app/[locale]/help/support/page.tsx` + `components/support/NewTicketForm.tsx` |
| User ticket history (track)                  | `app/[locale]/account/tickets/page.tsx` + `components/support/TicketList.tsx` |
| Public help hub + FAQ                         | `app/[locale]/help/page.tsx` + `app/[locale]/help/faq/page.tsx` (`/faq` redirects to `/help/faq`) |
| Admin console support module                 | `app/admin/support/page.tsx` + `components/admin/support/*`     |
| Admin detection helper                       | `lib/supabase/admin.ts` (`isAdmin`)                             |
| Admin audit + identity RPCs                  | migration `009_admin_console.sql` (`log_admin_action`, `admin_user_emails`, `admin_audit_log`) |
| Extension Support tab                        | `../salelinx-app/src/panel/tabs/support.ts`        |
| Database Webhook config                      | Supabase dashboard (Database -> Webhooks)                       |

The function is deployed via the Supabase Dashboard's single-file upload, so the email templates live inline in `index.ts` rather than in a sibling `templates.ts`.

## Admin access

Admin is membership in the `admin_users` table (grant via the Supabase dashboard; there are no write RLS policies on it). Staff manage tickets in the dedicated `/admin` console, not under `/account`. The full admin security model (the middleware + layout gate, RLS as the real boundary, the audit log, step-up re-auth, and the deferred MFA work) is documented in `docs/ADMIN.md`. As before: every admin write (reply with `is_admin=true`, status update, delete) is independently gated by RLS via `public.is_admin()`, so the app-level gate is defense in depth, not the boundary.

## Secrets

Set via `supabase secrets set` (NOT `.env.local`):

| Secret                       | Example                                       | Notes                                                          |
| ---------------------------- | --------------------------------------------- | -------------------------------------------------------------- |
| `RESEND_API_KEY`             | `re_...`                                      | Shared with `send-auth-email`                                  |
| `SUPPORT_NOTIFY_FROM`        | `SaleLinx Support <support@salelinx.com>`     | Must be on a Resend-verified domain                            |
| `SUPPORT_NOTIFY_TO`          | `support@salelinx.com`                        | Where staff notifications land                                 |
| `SUPPORT_NOTIFY_HOOK_SECRET` | `<random string, ~32+ chars>`                 | Sent as `x-support-webhook-secret` from the Database Webhooks  |

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are auto-injected by Supabase.

## Failure modes

| Symptom                                                              | Likely cause                                                                                                    |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Tickets create but no email arrives                                  | Database Webhook not configured, or `x-support-webhook-secret` mismatch -> function returns 401                  |
| Staff notif arrives but the user gets no auto-ack                    | Auto-ack is best-effort; check function logs for `auto-ack failed`. The staff path still succeeds                |
| Admin reply emails the admin instead of the user                    | The recipient must be `ticket.user_id` (owner), not `record.user_id` (admin). Check the logged `owner=` value   |
| User-reply threading broken (each is a new thread)                  | `notification_message_id` is null on the ticket (pre-dates the function, or the UPDATE failed)                   |
| Function returns 500 "function misconfigured"                        | A required env var is unset. `supabase secrets list` to confirm                                                 |
| Function returns 502 "delivery failed"                              | Resend rejected the send (From domain not verified, or no matching `auth.users` row)                            |
| Countdown runs out but the ticket stays open                         | The `close-expired-support-tickets` pg_cron job is missing: 082 skips it with a NOTICE when pg_cron is off. Enable pg_cron and re-run 082 (it is re-runnable). `select * from cron.job where jobname = 'close-expired-support-tickets'` to check |
| Admin clicks Send and close in 48h and gets "Could not send the reply" | Migration 082 is not applied on that project yet (no `auto_close` column). Send reply still works |

## Future work

- **Inbound parsing.** Wire staff replies sent directly from Gmail (not via the admin panel) back into `support_ticket_replies`. Most likely path: Resend inbound webhook -> new Edge Function -> match thread by `In-Reply-To` against `notification_message_id`.
- **Status updates from email.** Allow `close` / `reopen` commands in email replies to flip `support_tickets.status`.
- **Localized emails.** The ack/admin-reply emails are English; the ticket now carries a `locale` column, so they could be rendered in the user's language (as `send-auth-email` already does).

## Related docs

- `docs/EDGE-FUNCTIONS.md` - the Edge Function table, Deno specifics, deploy steps
- `docs/ARCHITECTURE.md` - the broader two-repo / one-Supabase picture
- `../salelinx-app/docs/` - the extension side (Support tab, write paths into the two tables)

## Closing and reopening

Closing is not final for the user. A **non-admin reply on a closed ticket
reopens it**: the `support_ticket_replies_touch_parent()` trigger flips
`status` back to `'open'` in the same UPDATE that touches `updated_at`.
Admin replies deliberately do NOT reopen, so staff can add a closing note
without resurrecting the thread in their own queue; they reopen explicitly
from the admin console.

This exists because every user-facing support email is `Reply-To` no-reply
and tells the reader to answer on their ticket. Without reopen that
instruction dead-ended on a closed ticket: the reply box was hidden, closed
tickets were collapsed out of the list, and the email itself bounced.
Accordingly:

- The reply box renders on closed tickets too, with a note that replying
  reopens the request.
- `/account/tickets` expands the closed section by default when the user has
  no open tickets, so a thread linked from an email is never hidden behind a
  toggle.
- The RLS policy `Owners reply on own tickets` has no `status` condition, and
  that is intentional. Do not add `AND t.status = 'open'` - it reinstates the
  dead end.

A reopen is an UPDATE, so it does not count against the 3-open-ticket
BEFORE INSERT cap. Continuing an existing conversation is not the vector that
cap exists for, and the 20-replies-per-24h limit still bounds the path.

## Auto-close countdown

**Send and close in 48h**, next to Send reply in the admin ticket drawer, sends
the reply and starts a 48-hour countdown (migration `082_support_auto_close.sql`).
If the ticket's owner does not reply before it runs out, the ticket closes by
itself. If they reply, from the website or the extension, the countdown stops
and the ticket stays open. It is for "this should fix it, tell us if not"
answers, so a ticket the user never comes back to does not sit open (and count
against their 3-open-ticket cap) forever.

How it works, all in the database:

- The admin reply is inserted with `auto_close = true`. The reply trigger
  (`support_ticket_replies_touch_parent()`) sets `support_tickets.auto_close_at`
  to 48 hours from the server's clock in the same INSERT. A CHECK
  (`support_ticket_replies_auto_close_admin`) refuses `auto_close` on a
  non-admin reply.
- A reply from the owner clears `auto_close_at`. A plain admin reply (Send
  reply) leaves a running countdown alone; Send and close again restarts it
  from 48 hours (the button then reads "Send and restart 48h").
- `close_expired_support_tickets()` runs every 10 minutes through pg_cron
  (`close-expired-support-tickets`, scheduled by 082) and closes open tickets
  past their deadline, so a ticket closes up to 10 minutes late. It is
  SECURITY DEFINER with no client grant.
- Whenever a ticket ends up closed (the admin's Close, or the job),
  `support_tickets_touch_updated_at()` clears `auto_close_at`, so a closed
  ticket never carries a countdown and a reopened one starts without one.
- **Stop countdown** in the drawer sets `auto_close_at` to NULL through the
  existing "Admins can update tickets" policy. Owners have no UPDATE policy on
  `support_tickets`, so they can only stop it by replying.

An auto-closed ticket behaves like any closed one: the owner can still reply,
which reopens it ("Closing and reopening" above), and the 24-month retention
purge counts from the close.

What people see:

| Where | What |
| --- | --- |
| Admin table | An amber "Closes in 47h" badge on the ticket (minutes in the last hour, "Closing soon" once past the deadline and waiting for the job) |
| Admin drawer | The same badge, a notice with the closing time and a Stop countdown button, and "started 48h auto-close" on the reply that started it |
| Reply email to the user | A paragraph under the reply: "If we don't hear back from you within 48 hours, we'll close this ticket...", in hours rather than a clock time because the email cannot know the reader's time zone. Only when this reply started the countdown and the ticket still has it when the webhook runs |
| `/account/tickets` | "We'll close this request on {date} if we don't hear back. Reply here to keep it open." (`Support.autoCloseNote`, all six languages), on the open ticket, rendered after hydration so the time is in the reader's time zone |
| Extension Support tab | Nothing yet: it does not read `auto_close_at`. Replying from there still stops the countdown, since that is the trigger |

The 48 is in three places that must agree: the INTERVAL in 082's reply
trigger, `AUTO_CLOSE_HOURS` in `lib/admin/auto-close.ts` (button labels) and
`AUTO_CLOSE_HOURS` in `send-support-email` (the email). `tests/support-auto-close.test.ts`
fails if they drift. Changing the period means a new migration that replaces
the reply trigger, plus those two constants.

The job writes no `admin_audit_log` row (it is not an admin action). The
admin's side is logged: `ticket.reply` with `{ auto_close_hours: 48 }` in its
metadata, and `ticket.auto_close_stop` for Stop countdown.

## Abuse limits

- A BEFORE INSERT trigger on `support_tickets` caps each user at **3 open tickets** and **5 tickets per rolling 24h** (raises `support_ticket_open_limit` / `support_ticket_daily_limit`; the web form maps these to a distinct "slow down" message).
- A BEFORE INSERT trigger on `support_ticket_replies` caps each user at **20 non-admin replies per rolling 24h** (003_support.sql, raises `support_reply_daily_limit`; the reply box maps it to its own message). Admin replies are exempt so staff are never throttled.
- `send-support-email` skips the **auto-ack** email for authors with zero `subscriptions` rows, so throwaway accounts cannot amplify inserts into outbound Resend sends. Staff notifications still go out (bounded by the trigger caps).
