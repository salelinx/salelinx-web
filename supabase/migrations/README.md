# Supabase migrations

Schema for the shared Supabase project (this repo owns the schema; the
extension repo reads the same database).

## How these files are applied

By the deploy workflow (`.github/workflows/deploy-supabase.yml`): to dev when a
PR merges into `dev`, to the live project when the release PR merges into
`main` and the run is approved. It uses `supabase db push`, which reads each
project's history table (`supabase_migrations.schema_migrations`) and runs the
files not listed there, and it refuses to run a pending file that is not new
since the branch's last deploy. See `docs/ENVIRONMENTS.md`.

Both history tables were rebuilt on 2 Dec 2026 to list exactly the files here
(the live one still held the pre-squash numbers and names plus entries added
from the dashboard; dev had none). **Never apply a migration by hand**
(dashboard SQL editor, `supabase db query`, an MCP `apply_migration`): it
skips the history table, so the next deploy either runs it again or stops. If
it happened anyway, record it with
`supabase migration repair --status applied <version> --remote=<ref>`.

## Former extension-repo migrations

Until October 2026, `salelinx-app/supabase/migrations/` held two dated SQL
files written before this repo took over the schema. Both were deleted from
there (their content is in that repo's git history):

| File (extension repo) | What it did | What became of it |
| --- | --- | --- |
| `20260813_usage_period_key_server_side.sql` | Replaced `increment_usage_counter` with a variant that derives the month/day `period_key` from `now()` at UTC instead of trusting the caller, reading daily vs monthly from `usage_feature_periods` | Dropped, not ported. It was never applied to live, and 016 and 017 have since replaced the function twice, so applying it now would silently remove the hour bucket and the event row (the live body was checked in October 2026 and writes `usage_events`, so 017 is what runs). `usage_feature_periods` is still created by 002 but nothing reads it. If server-derived keys are wanted, write a new migration on top of 017's body |
| `20260813_lock_internal_storage_functions.sql` | Revoked direct EXECUTE on `apply_storage_delta(uuid,bigint)` and `get_user_storage_cap(uuid)` | Ported as `036_lock_storage_cap_from_anon.sql`. 004 already covered `apply_storage_delta`; the missing piece was `anon` on `get_user_storage_cap`. On 14 Oct 2026 `anon` held no EXECUTE on either function on live (the dated file had evidently been run there), so 036 brings the repo in line with live rather than changing it |

The exposure the dropped period-key change addressed is a signed-in user
tampering with their own client to under-report their own usage (the RPC is
already revoked from `anon`). Since the extension is the enforcement point and
runs in the user's browser, server-derived keys would narrow one bypass route
rather than close the class.

## Consolidated baseline (September 2026)

These 14 files are a squash of the previous 40-file chain (the July 2026
6-file baseline plus incrementals 007-040). They were verified to produce a
**byte-identical schema** to the old chain: both sets were applied to fresh
Postgres 16 databases (with a Supabase-environment stub including the
default-privilege grants to anon/authenticated/service_role) and the full
catalog was diffed - tables, columns and their order, defaults, constraints
including NOT VALID states, indexes, RLS policies, function bodies, ACLs and
search_path configs, triggers, publication membership, sequences, column
comments, and seed rows.

The incremental history is preserved in git. The last pre-squash state of
this folder is the parent of the squash commit:

```
git log -- supabase/migrations
```

| File | Contents | Replaces originals |
| --- | --- | --- |
| `001_core_schema.sql` | listings, platform_credentials, user_settings, linked_accounts (+ platform-identity unique index) | July 001, 007 (buyer_info), 014 (unique index), 024 (partly) |
| `002_billing_tiers.sql` | subscriptions, tier_limits (+ seed), usage_counters, increment_usage_counter (final), usage_feature_periods (+ seed), stripe_webhook_events | July 002, 012, 013 (webhook events), 018 (counter parts), 024 (partly), 038, 039 |
| `003_support.sql` | tickets, replies, admin_users, is_admin() with AAL2, rate limits, reopen-on-reply, retention purge | July 003, 007 (cascade + purge), 009, 013 (length caps), 014 (ticket limits), 018 (reply limits), 024 (partly), 027, 028 (replies index) |
| `004_storage_quota.sql` | user_storage gauge + quota triggers on storage.objects | July 004, 019, 024 (partly), 040 (apply_storage_delta) |
| `005_release_notes.sql` | release_notes | July 005, 022 |
| `006_trial_abuse_guards.sql` | trial_history, link_history, platform_account_hash, link/subscription triggers, row caps | 014, 016, 017, 023, 024 (partly) |
| `007_referrals.sql` | referral_codes (+ display_name), referrals, claim/code RPCs, moderation, leaderboard | 010, 020, 021, 029, 040 (guard revoke) |
| `008_device_sessions.sql` | device_sessions, claim RPC, Realtime publication | 015, 026 |
| `009_admin_console.sql` | admin_audit_log, log_admin_action, admin read/write RPCs, subscription editing, usage period index | July 006, 008, 011, 024 (partly), 025, 028 (usage index) |
| `010_endpoint_health.sql` | endpoint_health (+ reports), ingest, admin + public reads, prune | 030, 031, 032 |
| `011_status_overrides.sql` | status_overrides + public/admin RPCs | 033 |
| `012_endpoint_selftest.sql` | selftest runs/results, ingest, admin reads, prune | 034 |
| `013_uninstall_feedback.sql` | uninstall_feedback | 035 |
| `014_crash_health.sql` | crash_health, ingest, admin read, prune | 036, 037 |

## Post-squash migrations

Numbered files after 014 are normal incremental migrations on top of the
baseline, not part of the squash:

| File | Contents | Note |
| --- | --- | --- |
| `015_device_session_version.sql` | device_sessions.extension_version column, claim_device_session 4-arg signature, admin roster/detail version reporting | Applied to live as pre-squash `041`; renumbered only, content unchanged (in-body comments still say 041 to keep function bodies byte-identical to live) |
| `016_usage_hour_buckets.sql` | increment_usage_counter also upserts a server-derived UTC hour bucket (`YYYY-MM-DDTHH`); hour rows purged after 60 days and excluded from the 2000-row cap; partial index for the purge | Replaces `increment_usage_counter` outright, which is why the extension repo's dated period-key file could not be ported (see "Former extension-repo migrations" above): the live body is 002's caller-supplied-key variant plus the hour bucket. Set `HOUR_EPOCH` in `lib/admin/period.ts` to the day it was applied |
| `017_usage_events.sql` | usage_events table (one row per increment_usage_counter call, 7-day retention, hourly purge), increment_usage_counter writes it, admin_list_usage_events(since, until) | Replaces `increment_usage_counter` again (016 body plus the event insert). Set `EVENTS_EPOCH` in `lib/admin/period.ts` to the moment it was applied |
| `022_preset_sync_feature.sql` | Adds the `preset_sync` boolean to `tier_limits.features` (true on trial/starter/pro/business, false on the retired free row) via jsonb concatenation | Data only, no schema change. Applied to live on 20 Sep 2026 (verified: true on business/pro/starter/trial, false on free). Gates the extension's settings-preset cloud copy; apply before shipping an extension build that carries `src/utils/cloud/preset-sync.ts`'s gate, or presets stop syncing for everyone |
| `032_roadmap_items.sql` | `roadmap_items` table (public read of published cards via RLS, admin read of drafts via `is_admin()`), `admin_save_roadmap_item` / `admin_delete_roadmap_item` / `admin_reorder_roadmap_items`, seed of the nine cards that were hardcoded in `lib/roadmap/data.ts` (with eBay moved to Building) | Applied to live on 13 Oct 2026 (verified: 9 cards, eBay in Building). **Apply before deploying the web build that reads it** on any rebuilt project: the homepage roadmap section renders nothing while the table is missing. Re-runnable: the seed is `ON CONFLICT DO NOTHING`, so it never overwrites console edits |
| `033_roadmap_sync_main.sql` | Data only: replays the roadmap PR #200 rewrote in `lib/roadmap/data.ts` + `messages/*.json` (11 cards, eBay and eBay-only sellers in Building for Q4 2026, newer shipped items) into `roadmap_items`, and deletes the two cards it dropped | Touches only cards never saved in `/admin/roadmap` (`updated_at = created_at`), so console edits win and re-running is safe. **Apply before deploying the web build that reads `roadmap_items`**, or the site shows 032's older roadmap |
| `034_marketing_explicit_yes.sql` | Replaces `trial_nudge_due()` and `winback_due()`: only accounts whose `marketing_opt_out` is false (an explicit yes) are picked; unanswered accounts are no longer emailed under the soft opt-in | Function bodies otherwise identical to 028. Apply with `supabase db query --linked -f` (not `db push`, see the top of this file); the next daily trial-nudge run uses it |
| `036_lock_storage_cap_from_anon.sql` | Revokes `anon` EXECUTE on `get_user_storage_cap(uuid)` | Ported from the extension repo's `20260813_lock_internal_storage_functions.sql`; closes the first grant wart below. Idempotent, no client calls the function. Already in effect on live (checked 14 Oct 2026), so applying it there is a no-op |
| `037_sync_live_functions.sql` | Re-creates `admin_set_tier_limit` and `admin_set_tier_feature` (009), `admin_set_user_subscription` (009) and `bump_user_storage_on_delete` (004) with their baseline bodies, verbatim; the two tier RPCs revoke `anon` | A 14 Oct 2026 comparison of live function bodies against this folder found the two tier RPCs missing on live (pre-squash `030_admin_tier_write_rpcs.sql` never ran there) and the other two on older bodies. Signatures match live, so it replaces in place. Closes the second grant wart below. Re-runnable |
| `040_ebay.sql` | eBay as a third platform: the `listings.platform` and `linked_accounts.platform` CHECKs accept `ebay`, and the `ebay_tokens` table (one row per user, `ebay_user_id` UNIQUE, OAuth access and refresh tokens with their expiries, Trading site id) has RLS on with no policies and is revoked from PUBLIC, anon and authenticated, so only the service role (the `ebay` and `ebay-account-deletion` functions) can read it | Applied to live as `032_ebay.sql` (stated in PR #216); renumbered only, content unchanged. It was written on the eBay branch (10 Oct 2026) while `main` took 032 for the roadmap (13 Oct) and then 038 and 039, so it moved to the first number free on both. Re-running it would fail on the existing `ebay_tokens` table, so do not apply it again where 032_ebay already ran |
| `041_roadmap_ebay_marketplace.sql` | Roadmap cards can carry an eBay chip: widens the `roadmap_items.marketplaces` CHECK and `admin_save_roadmap_item`'s allowed list to depop, vinted and ebay | Function body is 032's verbatim apart from that list. Applied to live (verified 24 Nov 2026: the `roadmap_items.marketplaces` CHECK and `admin_save_roadmap_item` both allow `ebay`). Re-runnable |
| `045_admin_list_users_panel_settings.sql` | `admin_list_users` returns `theme`, `animations` and `panel_locale` from `user_settings.preferences.panel` for the roster's Theme, Animations and Language columns | Replaces the function (DROP + CREATE, new return columns). Applied to live (verified 24 Nov 2026: `admin_list_users` returns `panel_locale`). 044 is taken by the `admin/set-usage` branch. Re-runnable |
| `046_roadmap_archive.sql` | Roadmap cards can be archived: `roadmap_items.archived_at`, the public read policy excludes archived rows, new `admin_archive_roadmap_item` (archive or restore, audit logged), and `admin_reorder_roadmap_items` leaves archived rows out of a column | Reorder body is 032's verbatim apart from that filter. Apply with `supabase db query --linked -f`; safe either side of the web deploy, and until it runs the Archive button in `/admin/roadmap` answers with an error and nothing changes. Re-runnable |
| `055_shopify.sql` | Shopify as a platform, the seller's own store: the `listings.platform` and `linked_accounts.platform` CHECKs accept `shopify`, and the `shopify_tokens` table (one row per user, `shop_id` and `shop_domain` UNIQUE, Admin API access and refresh tokens with their expiries, granted scopes, and `refreshing_until`, the refresh lock) has RLS on with no policies and is revoked from PUBLIC, anon and authenticated, so only the service role (the `shopify` and `shopify-public` functions) can read it | Mirrors `040_ebay.sql`, in one transaction. The CHECKs also keep `etsy`, which the open Etsy PR (#286: `048_etsy.sql`, `049_etsy_listings.sql`) already put on live; whichever merges second must list both. Applied to live on 11 Nov 2026 (verified: both CHECKs list depop, vinted, ebay, etsy and shopify; `shopify_tokens` has RLS on, no policies and no anon or authenticated grants), before the `shopify` function was deployed. Not re-runnable (`CREATE TABLE`) Numbered 050 until the branch was rebased past main's 050 to 054 (17 Nov 2026). |
| `058_shopify_billing.sql` | Shopify billing: `subscriptions.shopify_shop_id` (UNIQUE, the store's number) marks a row Shopify App Pricing bills, with a CHECK that such a row carries no Stripe ids, `redeem_creator_code` refuses a code while a live Shopify row is there, as it does for a live Stripe one, and `my_shopify_store_domain()` gives a signed-in user their own store's address for the account page | One transaction. The readers select `*`, so deploy order doesn't matter; apply it before setting the Shopify billing secrets. Applied to live on 17 Nov 2026 with `supabase db query --remote`, after a ROLLBACK dry run (verified: the column, both constraints and `my_shopify_store_domain()` there, authenticated can call it and anon can't, `redeem_creator_code` checks `shopify_shop_id`, the 70 rows untouched; the live `redeem_creator_code` matched 024 beforehand). Run by hand, so not in `schema_migrations`. Not re-runnable (`ADD CONSTRAINT`) Numbered 057 until the branch was rebased past main's 050 to 054 (17 Nov 2026). |
| `063_admin_uninstall_feedback.sql` | Admin read of `uninstall_feedback` (SELECT policy through `is_admin()`, SELECT granted to authenticated) and `admin_redact_uninstall_comment(id)`, which clears one comment and audit-logs the removal without the text | For `/admin/finance/cancellations`. Applied to live on 24 Nov 2026 with `supabase db query --linked -f`, after a ROLLBACK dry run (verified: the admin read policy uses `is_admin()`, the function is SECURITY DEFINER, anon and PUBLIC cannot execute it, anon and a signed-in non-admin still see no rows, and the 20 existing answers were untouched). Run by hand, so not in `schema_migrations`. Re-runnable (`DROP POLICY IF EXISTS`, `CREATE OR REPLACE`). |
| `064_announcements.sql` | Extension announcements: the `announcements` table (look, places, how often, priority, audience incl. language and panel tab, schedule; admin-only RLS read), `announcement_recipients` (specific users, admin-only read, cascades with the announcement and the user), `announcement_signal` (one-row counter, readable by anon and authenticated, in the `supabase_realtime` publication, bumped by statement triggers with transition tables only when rows really changed), the public `announcement-images` bucket (admin writes, 2 MB, PNG / JPEG / WebP / GIF), `announcement_cta_url_ok()` (the button URL allowlist), `announcement_clean_text()`, `announcement_text_list()`, `active_announcements()` (the extension's read, anon and authenticated, without `created_by`, a targeted row only for its users), `admin_announcement_recipients()` and `admin_save_announcement` / `admin_end_announcement` / `admin_delete_announcement` (audit logged, recipients as counts only) | One transaction. Applied to live on 24 Nov 2026 with `supabase db query --linked -f`, after a ROLLBACK dry run, under its first number `063_announcements.sql` (renumbered when `063_admin_uninstall_feedback.sql` took 063). Run by hand, so not in `schema_migrations`. Re-runnable |
| `065_announcement_login_place.sql` | Adds `login` (the extension's login screen, which only people signed out of SaleLinx see) to an announcement's places: re-creates the `announcements_placements_check` CHECK and replaces `admin_save_announcement()`, whose body is 064's apart from `c_placements` (`tests/announcements.test.ts` checks that) | One transaction, re-runnable. Tested on a scratch Postgres 15 after 064 (login alone and with the banner saved, login with a panel tab refused as `invalid_tabs`, an unknown place refused by the RPC and the table). Applied to live on 25 Nov 2026 with `supabase db query --linked -f`, after a ROLLBACK dry run (verified: the CHECK lists `login`, `admin_save_announcement` accepts it and is still SECURITY DEFINER, anon cannot execute it, authenticated can, and the 9 existing announcements were untouched). Run by hand, so not in `schema_migrations`. |
| `069_admin_funnel.sql` | `admin_funnel_accounts()`: one row per non-admin account (signup time, email confirmed, first-touch source / campaign / device, and whether it ever installed the extension, linked a shop, used each counter, started a Stripe subscription, first paid, is in a running trial or pays now), no email, `is_admin()` in the `WHERE`, EXECUTE revoked from PUBLIC and anon | For `/admin/analytics/funnel`. Applied to live on 25 Nov 2026 with `supabase db query --linked -f`, after a dry run that ended in a deliberate exception (verified: SECURITY DEFINER owned by postgres, anon and PUBLIC cannot execute it, an admin at AAL2 gets every non-admin account and the same admin at AAL1 gets zero rows), under its first number `065_admin_funnel.sql` (renumbered when `065_announcement_login_place.sql` took 065). Run by hand, so not in `schema_migrations`. Read-only and re-runnable (`CREATE OR REPLACE`). |
| `070_review_requests.sql` | Rating requests for `/admin/reviews`: `announcements.kind` (`message` or `rating`, fixed at creation) with the `announcements_rating_shape` CHECK, `review_responses` (one answer per user per request: stars 1 to 5, optional comment up to 500 characters, version, language; cascades with the request and the user; admin-only read), `active_announcements(p_kinds)` (returns `kind`; rating requests only when asked for, so older extensions get messages only; leaves out a request the caller answered), `admin_save_announcement()` with kind (065's body plus the rating rules: recipients required, banner or popup only, never `always`, no buttons or image), `submit_review()` (authenticated only) and `prune_review_responses()` (24 months, nightly through pg_cron when available) | One transaction plus a guarded pg_cron schedule, re-runnable. Tested on a scratch Postgres 15 after 064 and 065, run twice (saves refused in each wrong shape, the old and new reads, answers from the recipient only and once, comment cleaning, non-admin reads, anon EXECUTE, the cascade on user deletion). Applied to live on 30 Nov 2026 with `supabase db query --linked -f`, after a ROLLBACK dry run (the 11 existing announcements read as `message`, and nothing stayed). Verified after: every object it creates is there, `submit_review` is executable by authenticated but not anon, `active_announcements()` with no arguments still answers anon, and the `prune-review-responses` job is scheduled. Run by hand, so not in `schema_migrations`. |
| `071_custom_dashboards_feature.sql` | Adds the `custom_dashboards` boolean to `tier_limits.features` (true on pro/business, false everywhere else) via jsonb concatenation. Gates the extension's Analytics custom pages, panel side only | Data only, no schema change, one transaction, re-runnable. Applied to live on 26 Nov 2026 with `supabase db query --linked -f`, under its first number `066_custom_dashboards_feature.sql` (renumbered when `066_trial_matches_starter.sql` took 066), after a ROLLBACK dry run (verified: true on business/pro, false on free/starter/trial, every row went from 14 to 15 keys). Run by hand, so not in `schema_migrations` |
| `074_affiliates.sql` | Affiliate program (`docs/AFFILIATES.md`): `affiliates` (partner, code, Stripe promotion code id, rate in basis points, active), `affiliate_link_claims` (an account that followed a `/p/CODE` link; cascades), `affiliate_customers` (Stripe customer to affiliate, first code wins; cascades), `affiliate_commissions` (one line per paid invoice from the balance transaction; `user_id` SET NULL as an accounting record), `affiliate_payouts` and `affiliate_payout_lines`. All RLS on with no policies. `affiliate_hold()` (30 days), `claim_affiliate()` and `my_affiliate_offer()` (authenticated), and the `is_admin()`-gated `admin_list_affiliates()`, `admin_affiliate_detail()`, `admin_record_affiliate_payout()`, `admin_delete_affiliate_payout()`, `admin_update_affiliate()` | One transaction, re-runnable. Apply before the web deploy (`proxy.ts` calls `claim_affiliate`) and the `stripe-webhook`, `create-checkout-session` and `admin-affiliates` deploys. Tested on a scratch Postgres 15 with stubs for `auth`, `subscriptions`, `referrals`, `is_admin()` and `log_admin_action()`, run twice (claims and the 30-day window, last click wins over a referral, refused for a paying account, non-admin reads, payouts with a stale amount, a bad date, twice, a chargeback after payout netting off, deleting a payout, editing, the cascade and SET NULL on user deletion, grants). Applied to dev (`salelinx-dev`) on 2 Dec 2026 with `supabase db query --remote=rkplmagftiiwzmbujyja -f`, then checked: 6 tables, 8 functions, `claim_affiliate` executable by authenticated but not anon, `affiliates` not readable by authenticated. Applied to live (`owaxopwpktmffqsxavsz`) on 2 Dec 2026 the same way and checked the same; not applied to live before then |
| `075_match_live.sql` | Brings the chain in line with live (dev vs live comparison, 2 Dec 2026): drops the six unused `listings` engagement columns live had already dropped, drops live's hand-made `usage_counters_user_feature_idx` (a prefix of the primary key), restates `search_path` and the REVOKE on `referral_codes_display_name_guard()`, and schedules the `prune-endpoint-health`, `prune-crash-health` and `prune-action-health` jobs when pg_cron is on. No-op on live. |
| `077_phone_device_slot.sql` | `claim_device_session()` gives the mobile app its own slot: one computer and one phone active at once, by the self-reported user agent | Applied to live on 28 Nov 2026 as `phone_device_slot`, under its first numbers `031` and `067`. |
| `078_apple_subscriptions.sql` | `subscriptions.apple_original_transaction_id` (unique), the key the `apple-subscription` function upserts iOS App Store subscriptions on | Not applied to live yet. |
| `079_function_search_path.sql` | Empty `search_path` on `referral_display_name_problem()` and `affiliate_hold()`, the two functions the security advisor flagged as "Function Search Path Mutable". Both use only `pg_catalog` built-ins, so their results do not change | Tested on the Supabase Postgres 17.12 image: same answers before and after for every display-name rule and the 30-day hold. Not applied to live yet. |
| `080_installed_from_usage.sql` | `extension_installed()`: a `device_sessions` row or any extension usage counter. `trial_nudge_due()` and `admin_funnel_accounts()` use it, and accounts with extension counters but no device row get a `backfill` device row | Not applied to live yet. Its backfill insert was run on live by hand on 10 Dec 2026 (2 rows), so on deploy it adds none. |
| `081_google_subscriptions.sql` | `subscriptions.google_purchase_token` (unique), the key the `google-subscription` function upserts the Android app's Google Play subscriptions on | Not applied to live yet. |
| `082_support_auto_close.sql` | Support's "Send and close in 48h": `support_ticket_replies.auto_close` (CHECK: admin replies only), `support_tickets.auto_close_at` (partial index), `support_ticket_replies_touch_parent()` (003's body plus starting, stopping or keeping the countdown) and `support_tickets_touch_updated_at()` (003's body plus clearing it on a closed ticket) replaced in place, and `close_expired_support_tickets()` (no client grant), run every 10 minutes by the `close-expired-support-tickets` pg_cron job | One transaction plus the guarded schedule, re-runnable. Tested on a scratch Postgres 15 after 003, run twice (start, keep on a plain admin reply, stop on an owner reply, refused on an owner's row, owner cannot move it, the job before and after the deadline, nothing on a closed ticket, reopen after an auto-close, Stop countdown, Close clears it, anon and authenticated cannot run the job). Apply before the web deploy and the `send-support-email` deploy (the workflow does both in that order). See `docs/SUPPORT.md` "Auto-close countdown". Not applied to live yet. |
| `083_action_health_single_scan.sql` | `admin_action_health()` (051) replaced in place: one scan of the window instead of one per row returned. Same columns, results and grants | Not applied to live yet. |
| `084_marketing_policies_check_admin_once.sql` | The admin read policies on `marketing_videos`, `marketing_video_stats`, `marketing_account_stats` (042), `marketing_video_hourly`, `social_posts` and `social_post_targets` (052) call `is_admin()` once per query instead of once per row. Who can read what is unchanged | Not applied to live yet. |
| `085_admin_system_usage.sql` | `admin_system_usage()`: totals for `/admin/system` (database and file bytes, connections, active users, jobs whose last run failed, failed `pg_net` calls). Admins only (`is_admin()`), read-only | Not applied to live yet. |
| `086_index_requests.sql` | `index_requests` (page URL, when it was requested): the pages an admin has asked Google to index, marked on `/admin/search`. Admins only (`is_admin()`), no user data | Not applied to live yet. |
| `087_roadmap_dec_2026.sql` | Roadmap cards brought up to date: eBay shipping labels and analytics shipped, Create listing and Relist on eBay archived, Etsy moved to Q2 2027, and new cards for Shopify (building, Q1 2027) and the iPhone and Android apps (shipped). Each update only touches a card whose status or quarter is unchanged since 27 Dec 2026 | Not applied to live yet. |
| `088_store_payments.sql` | `store_payments`: one row per real App Store or Google Play payment (transaction or order id, account, plan, price, refunded amount, currency, paid time), written by `apple-subscription` and `google-subscription` and read by the admin console. RLS on, no policies | Not applied to live yet. |
| `089_starter_support_4_days.sql` | `support_response_days` to 4 on the Starter and trial rows of `tier_limits` | Not applied to live yet. |

## Known grant warts (preserved, not fixed)

The squash reproduces the live chain's final state exactly, including three
hygiene gaps the old chain never closed. Fix them in a NEW numbered migration
(and apply the same statements to the live project), never by editing the
baseline files:

- `get_user_storage_cap(uuid)` still grants EXECUTE to `anon` (via Supabase's
  default privileges; 019 revoked only `authenticated`). An anonymous caller
  can probe another user's storage cap, which discloses their coarse tier.
  Fixed by `036_lock_storage_cap_from_anon.sql`. Live no longer has the gap
  (checked 14 Oct 2026); the extension repo's dated lock file had evidently
  been run there.
- `admin_set_tier_limit` / `admin_set_tier_feature` still grant EXECUTE to
  `anon` (024 missed them). Harmless - both gate on `is_admin()` internally -
  but it is the advisor-warning class 024 exists to close. Fixed by
  `037_sync_live_functions.sql`. Both functions were missing from live
  entirely until 037, so live never had this wart.
- `referral_display_name_problem(text)` has no pinned `search_path` (029 and
  040 both skipped it). IMMUTABLE plpgsql with no table references, so inert.

## Rebuilding from scratch

Run the files in numeric order, from 001 to the highest number, against a fresh
Supabase project. Caveats:

- `tier_limits` is runtime-editable via the admin console, so the seed in
  `002_billing_tiers.sql` reflects the values as of the squash, not
  necessarily the current live rows. Check the live table (or the
  `admin_audit_log` history) before treating the seed as current.
- The storage backfill at the end of `004_storage_quota.sql` recomputes
  per-user byte totals from whatever is in the `listing-images` bucket at
  run time; on an empty project it is a no-op.
- `is_admin()` requires AAL2 (MFA). On a fresh project, enroll every admin
  (Account > Security) before expecting the console to work.
- pg_cron scheduling is guarded: files that schedule a purge job print a
  NOTICE when pg_cron is off. Enable the extension (Database > Extensions)
  and see "Post-apply steps" below.
- `068_revoke_start_trial.sql` only acts when `start_trial()` exists. Live has
  it from `066_start_trial.sql` on the unmerged `feat/mobile-app-backend`
  branch; nothing on `main` creates it, so a fresh build skips the revoke.
- `073_release_watch_cron.sql` reads the project's address and anon key from
  vault (`project_url`, `anon_key`) and skips the job with a NOTICE until
  both are set. Add them (Project Settings > Vault, or
  `select vault.create_secret('<value>', '<name>')`) and re-run 073 to
  schedule release-watch on that project.
- Checked 1 Dec 2026 against a fresh local Supabase stack: 001 to 071 apply in
  order (with 068 guarded as above). What live has that the chain does not
  create, so a new project needs it set up another way: the `listing-images`
  bucket and its `storage.objects` policies, the pg_cron and pg_net
  extensions (so the guarded prune jobs are not scheduled either), the
  dashboard Cron jobs, the Database Webhooks for support email, and the Auth
  Send Email hook.

## Conventions

- New migrations continue the numbering (`016_...`) and state their intent in
  a header comment. **Claim the number when you open the PR, not when you
  merge.** Two branches numbering off the same main both pick the same next
  number, and the CLI keys the ledger on the version alone - so the second
  one applied silently OVERWRITES the first's row in
  `supabase_migrations.schema_migrations`. This happened once pre-squash (the
  old 029 collision); the recovery is to renumber the unmerged one and
  `supabase migration repair --status applied <n>` so the already-applied
  objects are recorded rather than re-run.
- Every `CREATE [OR REPLACE] FUNCTION` must be paired with an explicit
  `REVOKE` (see the CLAUDE.md gotcha); `tests/migration-grant-hygiene.test.ts`
  enforces this across the whole folder.
- Never overwrite whole `tier_limits` jsonb columns; use `jsonb_set` /
  `||` merges (see CLAUDE.md gotchas).
- Cross-user admin reads/writes are SECURITY DEFINER functions that re-check
  `public.is_admin()` themselves; RLS is the real security boundary, the
  app-level admin gate is defense in depth. See `docs/ADMIN.md`.

## Post-apply steps

Some migrations add a prune function but cannot schedule it themselves when
pg_cron is not enabled on the project (Database > Extensions). With pg_cron
on, 002 and 003 schedule their own jobs (usage counters, support tickets), 012
the selftest prune, 043 and 070 theirs, 082 the support auto-close job, and 075 the three telemetry prunes that
010, 014 and 051 used to leave to be scheduled by hand. Without pg_cron, re-run
those files once it is on. The telemetry prunes matter most: without them
`endpoint_health`, `crash_health` and `action_health` grow without bound (90-day
retention, see `docs/GDPR.md`).
