# GDPR compliance

Internal reference: what personal data SaleLinx processes, where it lives, how
long we keep it, and the runbooks for deletion, export, and breaches. The
user-facing version of this is the privacy policy
(`app/[locale]/legal/privacy/page.tsx`); keep the two consistent. If you change
a data flow, update this file, the policy, and the record below in the same PR.

## Record of processing activities (Article 30)

| Activity | Data | Data subjects | Legal basis | Where stored | Retention |
| --- | --- | --- | --- | --- | --- |
| Accounts and auth | Email, hashed password, locale, sign-in timestamps | Users | Contract | Supabase `auth.users` | Life of account |
| Subscriptions | Stripe customer/subscription IDs, tier, status, period end, latest card decline code | Users | Contract | Supabase `subscriptions`, Stripe | Life of account; invoices kept by Stripe for tax law |
| Usage metering and feature activity | Per-feature integer counts per period. Originally tier-metered counters only; 002_billing_tiers.sql registers ~28 additional non-metered activity counters (offers, chat replies, labels, photo edits, cloud sync actions, ...) for the admin usage console, currently inert until the extension sends them | Users | Contract (plan limits); legitimate interest (product analytics, support debugging) for the non-metered counters | Supabase `usage_counters` | Rows untouched for 14 months purged nightly (002_billing_tiers.sql); the server-derived hour-bucket rows (016_usage_hour_buckets.sql) purged after 60 days; rest, life of account |
| Usage events | One row per usage increment: feature, the call's delta, server timestamp (017_usage_events.sql), for the admin console's trailing-window views (last 5 minutes to 72 hours) | Users | Legitimate interest (product analytics, support debugging) | Supabase `usage_events` (no client policies; SECURITY DEFINER functions only) | 7 days, purged hourly; cascades on account deletion |
| Cloud sync (opt-in) | Listing content: titles, descriptions, prices, attributes, photos, enriched marketplace payloads | Users | Contract | Supabase `listings` + `listing-images` bucket | Until user disables sync or deletes account |
| Analytics entries | What the user types into the extension's Analytics tab: item costs, where items were bought, personal flags, expenses (amount, date, category, a short note, mileage). No buyer data | Users | Contract (backup of the user's own records across devices) | Supabase `analytics_entries` (072_analytics_entries.sql) | Life of account (FK cascades) |
| Linked accounts | Marketplace user ID, username and the shop's public follower count | Users | Contract | Supabase `linked_accounts` | Life of account |
| eBay connection | eBay user ID, site, OAuth access and refresh tokens | Users | Contract | Supabase `ebay_tokens` (no client policies; `ebay` edge function only) | Until unlinked, eBay account deletion notice, or account deletion (FK cascades) |
| Shopify store (in progress, no sellers yet) | The store's ID and name in `linked_accounts`, and its products in `listings` when cloud sync is on, as for a marketplace. The extension works in the seller's own Shopify admin tab, so no Shopify password, cookie or token reaches us. The old Shopify app (removed 2026-12-10) kept each store's tokens in `shopify_tokens`; that table holds at most the test store's row until a later migration drops it | Users | Contract | Supabase `linked_accounts`, `listings` | As linked accounts and cloud sync |
| Platform credentials | Client-side encrypted marketplace session blobs (we cannot read them) | Users | Contract | Supabase `platform_credentials` | Life of account |
| Extension settings | Bot timing preferences, marketplace preference, and user-named settings presets (numeric caps, delays, toggles and the names the user gives them; `user_settings.preferences`, no schema change; presets are only uploaded on plans with the `preset_sync` feature, 022_preset_sync_feature.sql), and the eBay crosslist postage set-up (`preferences.ebayPostage`, which includes the postcode items are sent from). Contains no buyer, listing or message content | Users | Contract (settings that follow the account across devices) | Supabase `user_settings` | Life of account (FK cascades) |
| Support | Ticket message, replies, app version, user agent, locale; email resolved from auth at send time | Users | Contract / legitimate interest | Supabase `support_tickets`, `support_ticket_replies`; copies in the support inbox | 24 months after ticket closed (automated purge); inbox purged manually |
| Referrals | Share code; referrer-referee account linkage, status, reward amounts; leaderboard display name and successful-referral count shown to other participants. The display name is self-chosen user content (`referral_codes.display_name`, 007_referrals.sql), falling back to the linked shop username, then a neutral placeholder. Self-chosen names are unique, publicly visible to participants, and moderated: admins can clear one via `admin_clear_referral_display_name()` | Users | Legitimate interest (growth program users opt into by sharing) | Supabase `referral_codes` (display name), `referrals`, `linked_accounts` (username fallback); leaderboard is a read-only RPC aggregate | Life of account (both FKs cascade) |
| Affiliate attribution | Which affiliate partner a customer's account and Stripe customer came through (`affiliate_customers`), an unclaimed link (`affiliate_link_claims`, 30-day window), and per paid invoice: Stripe customer, invoice and charge ids, plan, amount paid, tax, what Stripe settled and its fee, the commission and anything reversed (`affiliate_commissions`, 074_affiliates.sql). The partner never sees who the customer is: the console's statement numbers customers | Users who subscribe with a partner's code or link | Legitimate interest (paying partners what they are owed) and legal obligation (accounting records) | Supabase `affiliate_customers`, `affiliate_link_claims`, `affiliate_commissions` | Attribution and claims: life of account (CASCADE). Commission lines: kept as accounting records, `user_id` set to NULL when the account is deleted (see Development rules) |
| Affiliate partners | Partner name, contact email, admin notes, their code and rate, commission owed and payouts made with the date and the bank or payout reference (`affiliates`, `affiliate_payouts`, `affiliate_payout_lines`, 074_affiliates.sql); bank details are NOT stored here (they live in the bank or Stripe Global Payouts) | Affiliate partners (not necessarily users) | Contract (the affiliate terms) and legal obligation (accounting records) | Supabase `affiliates`, `affiliate_payouts`, `affiliate_payout_lines` (RLS on, no policies; admin RPCs only); Stripe promotion code (code and `metadata.affiliate_id` only) | While they are a partner, then 6 years for the payment records; name, email and notes can be anonymised on request (deletion runbook) |
| Signup source | First-touch source of the visit that led to signup: utm source/medium/campaign or ad click id type, referring host, landing path, time, device type (phone, tablet or computer) (`signup_source` in auth user metadata; `lib/signup-source.ts`, held in `localStorage` key `slx_src` across visits with consent, or read at signup without consent outside the UK/EEA/CH) | Users who signed up on the site | Consent in the UK/EEA/CH, legitimate interest elsewhere; see "Signup source" below | Supabase auth user metadata, shown in `/admin/users` and as counts per source in `/admin/analytics/funnel` | Life of account |
| Account country | Two-letter country code of the most recent signed-in site visit, from Vercel's `x-vercel-ip-country` (`country` in auth app metadata, set by `set_my_country()` from `proxy.ts`; 031_user_country.sql). Accounts created before 10 Oct 2026 were backfilled once from their stored Supabase Auth session IP, looked up offline. The IP itself is never stored by us | Users | Legitimate interest (knowing which markets customers are in) | Supabase auth app metadata, shown in `/admin/users` | Life of account; overwritten on each change |
| Transactional email | Recipient address, message content | Users | Contract | Resend (delivery logs) | Per Resend retention |
| Trial reminder and win-back email | Which reminders were sent and when, win-back send time, unsubscribe timestamp (025_trial_nudges.sql, 026_winback_email.sql), the user's yes/no answer and when they gave it (`marketing_opt_out`, `marketing_choice_at` in auth user metadata; 028_marketing_opt_out.sql, 034_marketing_explicit_yes.sql, `lib/marketing-choice.ts`); address read from auth at send time | Users who signed up but never started a trial, and users whose plan or trial ended, in both cases only if they answered yes | Consent (PECR reg 22). Every account is asked yes or no with neither preselected: on the signup form, or by `MarketingChoicePrompt` on the first signed-in visit for accounts that never saw the form. Only a yes is emailed. A no is never emailed, and an account that has not answered yet is not emailed either until it answers (034; before that, unanswered accounts were emailed under the soft opt-in). Changeable on `/account` (Email preferences); unsubscribe link and List-Unsubscribe header on every message. Exception: day-1 "install SaleLinx" and day-4 "how to install" emails to accounts that have not installed the extension within 7 days of signup, sent regardless of the answer as a service message about the account they created (contract), with no offer in it; an unsubscribe still stops it (049) | Supabase `trial_nudges` (no client policies), Resend | Life of account (FK cascades) |
| Uninstall feedback | Reason chip, optional free-text comment, extension version, panel locale. Anonymous by design: no user id, email, or IP (013_uninstall_feedback.sql; /uninstall page, which tells the user it is anonymous and asks them not to include personal details) | Former users, unidentifiable | Legitimate interest | Supabase `uninstall_feedback` (anon insert-only; admins read it through `is_admin()`, migration 063) | Indefinite. Because rows carry no identifier, a specific person's row cannot be located, so erasure-on-request is not possible; instead, review free-text comments periodically and redact any volunteered personal details with Remove comment on `/admin/finance/cancellations` > Feedback (migration 063: clears the comment and audit-logs the removal without the text) |
| Cancellation feedback | The reason picked and the optional comment written when cancelling in the Stripe Customer Portal (`cancellation_details` on the subscription) | Customers who cancel | Legitimate interest (understanding why customers leave) | Stripe only (processor). Read in transit by the `admin-cancellation-stats` Edge Function for `/admin/finance/cancellations`; never stored or logged by us | Stripe's retention. Account deletion deletes the Stripe customer, but Stripe keeps the subscription object, so the function drops the comment of any deleted customer and the console never shows it |
| Label emails | Merged label PDF containing buyer name and delivery details, recipient address | Users and their buyers | Processor acting on the user's instruction | Transits Edge Function + Resend only; not stored by us | Not stored |
| eBay messages | Conversation text, photo links, photos the seller attaches to a reply, and eBay usernames of the seller and the members they talk to (the buyer's email address eBay sends is dropped) | Users, and other eBay members (the seller is controller) | Contract | Transits the `ebay` Edge Function on each read and send, in memory only; shown in the extension | Not stored |
| Category resolution | Listing title and description (truncated to 2000 chars), category IDs | Users | Contract | Transits the `resolve-category` Edge Function on every crosslist (the extension has no local fallback); matched in memory, never logged or stored. For a crosslist into eBay, up to 100 characters of the wording go on to eBay's Taxonomy API under SaleLinx's application token (`ebay-category.ts`), for a listing the user is creating on eBay anyway. Disclosed in the privacy policy under "Category matching for crosslisting" | Not stored |
| Device sessions | Random per-install device ID, user agent, extension version (015_device_session_version.sql), last-seen timestamps | Users | Legitimate interest (enforcing the per-plan concurrent-device cap; knowing which build a support report came from) | Supabase `device_sessions` | Rows idle 30+ days pruned on next claim; cascades on account deletion |
| Terms acceptance | Terms version and acceptance timestamp | Users | Legal obligation / legitimate interest (record of consent to contract) | Supabase `auth.users` user metadata | Life of account |
| Deleted-account tombstones | User UUID, SHA-256 of the lowercased email (`deleted_email_hash()`, prefix `slx-deleted:`), signup and deletion time, last plan and status, country, signup source (043_deleted_accounts.sql). Written by a BEFORE DELETE trigger on `auth.users`, so every deletion path records one | Former users | Legitimate interest (record of closed accounts in `/admin/users`; spotting delete-and-resignup abuse) | Supabase `deleted_accounts` (no client policies; read via `admin_list_deleted_accounts()`) | 24 months, pruned nightly by `prune_deleted_accounts()` |
| Admin audit log | Admin ID, action, target IDs | Admins | Legitimate interest | Supabase `admin_audit_log` | Indefinite (contains no ticket content or user IDs by design) |
| Status overrides | Admin ID (`set_by`), public status note, timestamps (011_status_overrides.sql) | Admins | Legitimate interest (public incident communication) | Supabase `status_overrides` | Life of the override. `set_by` is `ON DELETE SET NULL`, not CASCADE, so deleting an admin anonymises the row without silently clearing a live incident notice |
| Extension announcements | Admin ID of the author (`created_by`), the message copy, image, audience and schedule (064_announcements.sql) | Admins | Legitimate interest (telling users about outages, updates and the product) | Supabase `announcements` (admin-only read; the extension's read, `active_announcements()`, leaves `created_by` out), images in the public `announcement-images` bucket | Until an admin deletes the row (its image goes with it when no other message uses it). `created_by` is `ON DELETE SET NULL`, like `set_by` above, so deleting an admin anonymises the row without taking down a live notice |
| Announcement recipients | User ID of each user a targeted announcement is sent to (`announcement_recipients`, 064_announcements.sql) | Users an admin picked by email | Legitimate interest (telling a specific user or group about something that concerns them) | Supabase `announcement_recipients` (admin-only read; the extension's read only tells a user that a message is meant for them, never who else it is for). Audit entries record how many recipients a message had, never who | Until the announcement is deleted; cascades on account deletion |
| Rating requests and answers | Stars from 1 to 5, an optional free-text comment, the extension version and display language, the time, and which rating request it answers, against the user ID (`review_responses`, 070_review_requests.sql); who each request was sent to is in `announcement_recipients` | Users an admin picked by email who choose to answer | Legitimate interest (understanding how satisfied users are and what to improve; answering is optional and the request can be closed with Not now) | Supabase `review_responses`, read by admins only in `/admin/reviews` and the user drawer; never published | 24 months, then pruned nightly by `prune_review_responses()`; deleted with the account or with the request |
| Failed task reports | The task, its error, its items' marketplaces and errors (never listing titles), the extension version and the time, against the user ID (`task_reports`, 076_task_reports.sql) | Users who press Report on a failed task's card in the extension | Legitimate interest (finding and fixing failures early; reporting is optional) | Supabase `task_reports`, read by admins only in `/admin/reports` | 90 days, then pruned nightly by `prune_task_reports()`; deleted with the account |
| Endpoint self-test runs | Admin ID (`run_by`), extension version, marketplace, per-endpoint outcomes (012_endpoint_selftest.sql; see the dedicated section below) | Admins | Legitimate interest (operating and debugging the service) | Supabase `endpoint_selftest_runs` / `endpoint_selftest_results` | 180 days via `prune_endpoint_selftest()`; cascades on account deletion |

Anti-abuse tombstones: `trial_history` and `link_history` store a SHA-256 hash
of a marketplace account identity (`platform_account_hash()`, 006), and
`link_history` also the SaleLinx user ID it was linked to, so trial eligibility
survives account deletion. The hash has no username or email in it, but its
prefix (`slx-trial:`) is a fixed string in this public repo, not a secret, so
anyone who knows a marketplace user ID can compute it: like `deleted_accounts`,
this is pseudonymous personal data, not anonymous. They deliberately have no FK
to `auth.users`; deleting a user does not remove them, by design. They are kept
with no time limit (legitimate interest: one free trial per marketplace account)
and the privacy policy's retention section says so. Noted here so the deletion
runbook does not add them. `deleted_accounts` is the same kind of exception: an
email hash can be matched by anyone who knows the address, so it is
pseudonymous personal data with a 24-month limit and a privacy-policy line.

Not processed at all: browsing history, marketplace passwords or session tokens
in readable form, card details (Stripe-hosted checkout), buyer conversation
content on our servers. (First-party per-feature usage counts ARE recorded - see the usage
metering row - and Google Analytics and the Google Ads conversion tag run
client-side on the website only after explicit per-category cookie consent,
while Vercel Web Analytics counts page views without cookies (see below);
none of that contradicts this line, but do not shorten it back to a bare
"no analytics". The Ads tag exists because we advertise SaleLinx on Google,
never to show ads on the site, and it is configured for conversion
measurement only: ad_personalization stays denied even with ads consent, so
no remarketing audiences are built. Turning Google remarketing on would need a
new consent category, a privacy-policy update, and a fresh look at this
section.)

### Meta Pixel

Runs on the website only, after consent to its own `meta` category, because
unlike the Google tag Meta may use what it receives to choose the ads a person
sees. The banner and the privacy policy both say so; keep them that way. We and
Meta are joint controllers for collecting the data and sending it to Meta, and
Meta is the sole controller after that, so it is not one of our processors.

`lib/meta-pixel.ts` sends `PageView`, `CompleteRegistration` (email form
submitted, or first Google sign-in) and `StartTrial` (Checkout success), with no
name, email or user id. The pixel reports the full page address and referrer, so
it never loads or sends on, or straight after, a link that carries a token (`hasLinkToken()` in
`lib/consent.ts`): a new emailed link with a secret in it must use `token` or
`token_hash`, or be added there. Its automatic page views and button and
metadata collection are switched off in code. Automatic advanced matching, which
reads emails out of forms, is a setting in Meta's Events Manager and must stay
off: turning it on needs the privacy policy changed first.

### Referral attribution cookie (slx_ref) - PECR position

The `/r/CODE` route sets `slx_ref` (HttpOnly, 30 days, referral code only)
with no consent interaction. Our position on why the strictly-necessary
exemption covers it, recorded here in case it is ever challenged: the cookie
is set only when the visitor deliberately clicks a referral share link, which
IS the explicit request - crediting the referrer is the advertised purpose of
the link they chose to follow. It is first-party, never used for advertising
or cross-site tracking, unreadable by scripts, matched against a strict
8-character pattern, and destroyed on the first claim attempt
(`proxy.ts`). If the program ever adds retargeting, broader attribution, or a
longer window, this reasoning stops holding and the cookie must move behind
the consent banner instead. The privacy policy's Cookies section discloses
it, including the 30-day lifetime.

### Affiliate link cookie (slx_aff) - PECR position

The `/p/CODE` route sets `slx_aff` (HttpOnly, 30 days, the partner's code
only) with no consent interaction, on the same reasoning as `slx_ref` above:
it is set only when the visitor deliberately follows a partner's link, whose
advertised purpose is to apply that partner's discount and credit them; it is
first-party, never used for advertising or cross-site tracking, unreadable by
scripts, shape-checked, and destroyed on the first signed-in request
(`proxy.ts`, `claim_affiliate()`). Each of the two links deletes the other's
cookie, so neither lingers. The same caveat applies: retargeting, broader
attribution or a longer window would need the consent banner instead. The
privacy policy's Cookies section discloses it.

### Site stats (Vercel Web Analytics) - PECR position

`components/SiteStats.tsx` reports page views to Vercel Web Analytics for
every visitor, without asking. Our position: PECR's statistical purposes
exception (added by the Data (Use and Access) Act 2025, in force 5 Feb 2026;
ICO storage and access guidance, 29 Apr 2026) covers it. It sets no cookies
and stores nothing on the device; Vercel identifies a visit from a request
hash discarded after 24 hours, acts as our processor (existing Vercel DPA)
and gives us aggregate counts only. The exception needs a free, simple
objection: the Site stats switch in Cookie settings writes `slx_stats_optout`
to localStorage, and `beforeSend` then sends nothing. `statsUrl()` in
`lib/consent.ts` never reports `/auth/*` (token links) or `/admin/*` and
strips every query param except `utm_*`. This only holds while the data is
used to improve the site: never send custom events tied to a user, link it to
ads, or switch to a tool that uses the data for its own purposes without
moving it behind the consent banner.

### Signup source - PECR position

Reading the referrer or user agent is gaining access under PECR reg 6(2)(b)
(in force 5 Feb 2026), and the statistical purposes exception excludes
automatically emitted information (Schedule A1 para 5(2)) and covers only
improving the site, not marketing attribution. So UK, EEA and Swiss visitors
(`needsConsent()` in `lib/signup-source.ts`, unknown country included) get it
only through the consented `slx_src` path. Elsewhere `readSignupSource()`
asks `/api/geo` for the `x-vercel-ip-country` decision at signup and only then
reads the referrer and user agent; until then only our own landing URL is kept
in memory. Google signups carry it through `/auth/callback?src=`. The Site
stats switch (`slx_stats_optout`) stops it everywhere.

Buyer data stance: for buyer personal data handled via order features, the
seller is the controller and SaleLinx is a processor. It is processed in the
extension locally; the only server-side touchpoint is the `send-shipping-labels`
Edge Function passing a label PDF to Resend. One transit to know about: the `ebay`
function's My Listings poll receives eBay's sold transactions, which eBay returns
with the buyer attached. `listingsFromResponse` (`ebay/trading.ts`) keeps only item
fields (id, title, price, photo, URL) and drops the rest in memory, so nothing about
the buyer is returned, logged or stored. Keep it that way. A second transit: Messages
with eBay. `ebay/messages.ts` carries conversations (message text, eBay usernames and
photo links) between eBay's Trading API and the extension on every read and send, and a photo
attached to a reply goes up to eBay through the same function, in memory
only. Unlike the sold transactions these do reach the extension, since showing them is the
feature, but nothing is logged or stored and the function's error paths log only codes. eBay
also sends the buyer's email address, which is dropped in memory and never returned.
These transits are disclosed
in the privacy policy (Summary, and Order and buyer information), the terms (Buyer
data) and the DPA (subject matter, nature, types of data, data subjects); change all
four if it changes. A second transit: the `offers` action returns each Best Offer's
buyer eBay user ID to the extension, which shows it in the Offers tab
as it does Depop and Vinted buyers. It passes through in memory and is never logged
or stored server-side. Never add code that
persists buyer data server-side without revisiting the policy and terms first.

## Processors and DPAs

| Processor | Purpose | DPA |
| --- | --- | --- |
| Supabase | Auth, database, storage, Edge Functions | Accept in dashboard (Organization > Legal Documents) |
| Stripe | Payments | Part of Stripe Services Agreement; confirm DPA at stripe.com/legal/dpa |
| Resend | Email delivery | Sign at resend.com/legal/dpa |
| Vercel | Website hosting | Accept in dashboard (Team Settings > Legal) |

Keep this table current. If a new processor is added, add it to the privacy
policy's "Service providers" section in the same change.

Customer-facing DPA: because sellers are controllers of their buyers' data and
SaleLinx is their processor, we publish an Article 28 Data Processing Addendum at
`/legal/dpa` (`app/[locale]/legal/dpa/page.tsx`). Its subprocessor list (Resend,
Supabase, Vercel) is the buyer-data subset of the table above; if a subprocessor
that touches buyer data changes, update that page before the change takes effect
so sellers can object. Stripe is not on that list (it processes billing data as a
separate controller, not buyer data on our behalf).

## Retention schedule

- Account and cloud data: deleted with the account (see deletion runbook).
- Support tickets: closed tickets are purged 24 months after their last update
  by `purge_old_support_tickets()` (migration `003_support.sql`),
  scheduled nightly via pg_cron. If pg_cron is not enabled on the project, the
  migration raises a NOTICE; enable it (Database > Extensions) and run
  `SELECT cron.schedule('purge-old-support-tickets', '17 3 * * *', 'SELECT public.purge_old_support_tickets()');`
- Support inbox (`support@salelinx.com`): purge threads for deleted users
  manually; the DB purge does not reach the mailbox.
- Edge Function logs: must not contain email addresses or message content.
  User IDs are acceptable. This is enforced by convention; check any new
  `console.log` in `supabase/functions/`.
- Endpoint health telemetry (`endpoint_health`, migration
  `010_endpoint_health.sql`): 90 days, via `prune_endpoint_health()` (which
  also purges the `endpoint_health_reports` delivery log on
  the same 90-day window). Schedule it alongside the ticket purge:
  `SELECT cron.schedule('prune-endpoint-health', '23 3 * * *', 'SELECT public.prune_endpoint_health()');`
- Endpoint self-test runs (`endpoint_selftest_runs` /
  `endpoint_selftest_results`, migration `012_endpoint_selftest.sql`): 180 days,
  via `prune_endpoint_selftest()`. Scheduled by the migration when pg_cron is
  available; otherwise
  `SELECT cron.schedule('prune-endpoint-selftest', '30 3 * * *', 'SELECT public.prune_endpoint_selftest()');`

- Affiliate commission lines and payouts (`affiliate_commissions`,
  `affiliate_payouts`, `affiliate_payout_lines`, migration `074_affiliates.sql`):
  no automatic prune. They are records of money owed and paid, kept for 6
  years after the end of the financial year (Companies Act 2006 s.388, HMRC).
  A customer's account deletion sets their `user_id` to NULL; the partner's
  name and email can be anonymised once they stop being a partner (deletion
  runbook).
- Failed task reports (`task_reports`, migration `076_task_reports.sql`): 90
  days from the report, via `prune_task_reports()`. Scheduled by the migration
  when pg_cron is available; otherwise
  `SELECT cron.schedule('prune-task-reports', '37 3 * * *', 'SELECT public.prune_task_reports()');`
- Rating answers (`review_responses`, migration `070_review_requests.sql`):
  24 months from the answer, via `prune_review_responses()`. Scheduled by the
  migration when pg_cron is available; otherwise
  `SELECT cron.schedule('prune-review-responses', '35 3 * * *', 'SELECT public.prune_review_responses()');`
  Deleting a request in `/admin/reviews` deletes its answers straight away.

The same reasoning covers `crash_health` (014_crash_health.sql): context, kind and
error CONSTRUCTOR NAME only - never the message or stack, since either can
embed whatever user data was being interpolated when the code threw. Prune
alongside: `SELECT cron.schedule('prune-crash-health', '29 3 * * *', 'SELECT
public.prune_crash_health()');`

`action_health` (051_action_health.sql) is the same again: a handler or job name,
platform, outcome (ok, failed, empty), an error code from a closed vocabulary and
a count per version and day, so the dashboard can show a feature failing for users
after a release. Never a message, id or title. Prune alongside:
`SELECT cron.schedule('prune-action-health', '31 3 * * *', 'SELECT
public.prune_action_health()');`

### Endpoint health telemetry is not personal data

`endpoint_health` deliberately has **no `user_id` column**. It stores counters
only: a normalized endpoint key (`vinted:POST /api/v2/item_upload/drafts`), an
outcome bucket, an HTTP status, a count, an extension version, and an hour
bucket. No URLs with identifiers, no request bodies, no listing or buyer data,
nothing that singles out a person.

That is why it needs no consent gate and appears in no deletion or export
runbook - there is nothing in it to erase or export. This is a deliberate design
choice, not an oversight: a consent gate would put holes in exactly the dataset
that has to be complete to detect a marketplace outage.

**Do not add a `user_id`, install id, or any other identifier to this table.**
Doing so converts it into personal data and drags it into the ROPA, the
retention schedule, the deletion runbook, and arguably a consent requirement. If
per-user endpoint debugging is ever needed, build it as a separate, consented
table rather than widening this one.

### Endpoint self-test results ARE personal data

`endpoint_selftest_runs` (migration `012_endpoint_selftest.sql`) is the separate
table that section calls for. It records an **admin-triggered** diagnostic run:
who ran it (`run_by`), when, against which marketplace, and what each endpoint
returned.

It is in scope where `endpoint_health` is not, and that is deliberate rather
than an oversight - a run history with no runner attached is not an audit trail.
Concretely:

- **Lawful basis:** legitimate interest (operating and debugging the service).
  Data subjects are SaleLinx admins, not customers.
- **Contents:** admin user id, extension version, marketplace, timestamps, and
  per-endpoint outcome / HTTP status / duration. The `note` column is capped at
  200 characters and must only ever carry a skip reason. **Never put a response
  body in it** - these endpoints return buyer names, addresses and message
  content.
- **Deletion:** `run_by` is `REFERENCES auth.users(id) ON DELETE CASCADE`, and
  results cascade from runs, so account deletion clears both tables with no
  extra runbook step.
- **Access:** RLS deny-all. Reads go through `admin_selftest_runs()` /
  `admin_selftest_results()`, which require `is_admin()` and therefore AAL2.

Self-test traffic is also excluded from `endpoint_health` at source (the
extension suppresses counting for the duration of a run), so the anonymous
dataset stays a record of real user traffic only.

The `report-telemetry` Edge Function does validate the caller's JWT, but purely
as an anti-spam gate - the identity is discarded and never stored. Anonymous
data over authenticated transport.

## Deletion runbook (right to erasure)

Self-serve first: users can delete their own account from `/account` (Danger
zone). The flow is deliberately high-friction: password re-entry (skipped for
Google-only accounts, which have no password; the emailed link is their
step-up), then a confirmation link emailed to the account address (60-minute
expiry), then a final confirm on `/account/delete-confirm`. It runs the `delete-account` Edge
Function, which performs the same steps as the staff paths below (storage,
Stripe customer, Google Play renewal, auth user) with no staff involvement. Because staff are not
notified, sweep the `support@salelinx.com` inbox periodically for threads
whose senders no longer have accounts (the manual follow-up in step 3 below
has no trigger for self-serve deletions).

The staff runbook below remains for email requests (some users will still
email instead) and for admin accounts, which the self-serve path refuses.

Trigger: user emails a deletion request from their account email address
(promised turnaround in the policy: 30 days).

1. Verify the request came from the account email (reply-to check; if in doubt
   ask them to confirm from that address).
2. Delete via either path (both run the same steps: storage objects, the
   Stripe customer - cancels any subscription; Stripe keeps invoices for tax
   law, which the policy discloses - then any Google Play subscription, which
   stops renewing, then the auth user, which cascades all
   user-owned rows including tickets, rating answers (`review_responses`),
   failed task reports (`task_reports`) and
   `ebay_tokens`; the grant on eBay's side is useless without the tokens, and
   the user can revoke it in their eBay account):
   - **Admin console:** `/admin/users` > open the user > Danger zone >
     Delete account (step-up reauth; backed by the `admin-delete-user` Edge
     Function, see `docs/ADMIN.md`). No dry run; the drawer shows what the
     account holds first.
   - **Script:** dry run `node scripts/delete-user-account.mjs user@example.com`,
     then re-run with `--execute`. Requires `SUPABASE_SERVICE_ROLE_KEY` in the
     environment or `.env.local` (dashboard > Settings > API; never commit it).
     Refuses an account with a Google Play subscription, which only the admin
     console can cancel.
   Affiliate data goes with it: `affiliate_customers` and
   `affiliate_link_claims` cascade, and `affiliate_commissions` keeps its
   amounts with `user_id` set to NULL (accounting records; the remaining
   Stripe ids point at records Stripe keeps for tax law, as for invoices).
3. Manual follow-ups neither path can do:
   - An Apple subscription (`subscriptions.apple_original_transaction_id`)
     cannot be cancelled by us. Check before deleting, and tell the user to
     cancel it in their iPhone's Settings or Apple keeps charging them.
   - Delete the user's threads from the `support@salelinx.com` inbox.
   - If they emailed other addresses, purge those too.
   - An affiliate PARTNER asking for erasure is not an account deletion (a
     partner need not have an account). Their payout records must stay, so
     anonymise instead: `UPDATE public.affiliates SET name = 'Former partner',
     contact_email = NULL, notes = NULL, active = false WHERE id = '...';`
     after switching them off in `/admin/finance/affiliates` (which also
     deactivates their Stripe promotion code).
4. Confirm completion to the user by email.

Supabase database backups age out on the platform's schedule; deleted data
disappears from backups automatically within the backup retention window.

## Export runbook (access / portability)

On request from the account email:

1. Auth profile: dashboard > Authentication > user (email, created, last sign-in).
2. Rows for their `user_id` from: `listings`, `linked_accounts`, `user_settings`, `analytics_entries`,
   `subscriptions`, `usage_counters`, `usage_events`, `user_storage`, `support_tickets`,
   `support_ticket_replies`, `device_sessions`, `trial_nudges` (marketing
   emails sent and any unsubscribe; their yes/no answer is in the auth
   profile's user metadata), `referral_codes` (including
   their self-chosen `display_name`), and `referrals` (where they are
   referrer or referee; redact the OTHER party's UUID before sending - it is
   someone else's personal data) (SQL editor, export as CSV or JSON).
   For an ADMIN data subject, also include their `endpoint_selftest_runs`
   (and cascaded results) keyed by `run_by`, any `status_overrides` rows
   keyed by `set_by`, and any `announcements` rows keyed by `created_by`.
   For any data subject, also include the `announcement_recipients` rows for
   their `user_id`, with each announcement's copy (what was sent to them),
   and their `review_responses` rows (the stars, comment, version, language
   and time of each rating they gave), each with the question it answered,
   and their `task_reports` rows.
   If they came through an affiliate partner, their `affiliate_customers`
   and `affiliate_link_claims` rows and the `affiliate_commissions` rows for
   their `user_id`; name the partner by code only (the partner's name and
   email are someone else's personal data).
   For an affiliate PARTNER data subject: their `affiliates` row, their
   `affiliate_payouts`, and their `affiliate_commissions` with
   `stripe_customer_id`, `user_id`, invoice and charge ids removed (the
   console's Statement CSV is already in that form).
3. Storage: download `listing-images/{userId}/` if they want the images.
4. Do not export `platform_credentials` content (it is encrypted client-side
   and useless outside their device); note its existence instead. The same
   goes for the access and refresh tokens in `ebay_tokens`, which are live
   credentials for their eBay account: export its `ebay_user_id`, `site_id`
   and timestamps, never the tokens.
5. Send within a month, in a machine-readable format (JSON or CSV).

## Breach response

If personal data may have been exposed (leaked service key, RLS bypass,
compromised admin account, processor breach):

1. Contain: rotate the affected secret (Supabase service key, Resend or Stripe
   keys), revoke sessions, disable the affected function or route.
2. Assess: what data, which users, over what window. Check Supabase logs and
   `admin_audit_log`.
3. Notify: if the breach is a risk to individuals, report to the ICO within 72
   hours of becoming aware (ico.org.uk, "report a breach"). If high risk to
   individuals, also notify the affected users directly without undue delay.
4. Record: write up cause, scope, and fixes in an internal note even if no
   notification was required (Article 33(5) requires keeping a record).

## Data protection complaints (DUAA s.164A, in force 19 June 2026)

The Data (Use and Access) Act 2025 added a duty to facilitate data protection
complaints and acknowledge them within 30 days. The privacy policy tells users
to email `support@salelinx.com` with the subject "Data protection complaint".
Handling:

1. Acknowledge receipt within 30 days (sooner is better; a one-line reply
   counts).
2. Investigate and reply with the outcome. Keep the thread in the support
   inbox as the record.
3. The reply must mention the user's right to complain to the ICO regardless
   of our outcome.

## Development rules

- No PII (email addresses, message bodies, buyer data) in `console.log` inside
  Edge Functions. User UUIDs are acceptable. This covers listing titles and
  descriptions, which `resolve-category` receives: match them, never log them.
- Every new user-owned table must reference `auth.users(id) ON DELETE CASCADE`
  so the deletion runbook keeps working. One deliberate exception is allowed:
  an admin-attribution column on operational state may use `ON DELETE SET
  NULL` where cascading would destroy something that must outlive the admin
  (precedent: `status_overrides.set_by`, 011_status_overrides.sql - deleting the admin
  anonymises the row instead of silently clearing a live incident notice).
  The column must hold nothing but the UUID, so SET NULL fully anonymises it.
  A second exception, for accounting records of money: a customer's
  `user_id` on a record that must outlive the account for tax law may be SET
  NULL (precedents: `creator_codes.redeemed_by`, 021_creator_codes.sql;
  `affiliate_commissions.user_id`, 074_affiliates.sql). The row must not hold
  the person's name, email or anything else that identifies them once the id
  is gone.
- `admin_audit_log.metadata` must never contain ticket content or user IDs.
- New features that touch buyer (not seller) personal data need a privacy
  policy and terms update before shipping.
