# Edge Functions

Twelve Supabase Edge Functions live in `supabase/functions/`. They run on Supabase's Deno runtime, **not** Next.js / Vercel / Node.

## Why Edge Functions, not Next.js route handlers?

- **`stripe-webhook`** - lives next to Supabase so it has direct service-role access to the DB without exposing it to Vercel env. Also simpler to lock down (`verify_jwt = false`).
- **`create-checkout-session` / `create-portal-session`** - could live in Next.js, but keeping all Stripe-adjacent code in one place is easier to reason about. Single deploy target, single set of secrets.
- **`send-auth-email`** - must be reachable from Supabase Auth's Send Email Hook; an Edge Function URL is the natural fit.
- **`send-support-email`** - target of two Supabase Database Webhooks (insert on `support_tickets`, insert on `support_ticket_replies`). Needs service-role read on `auth.users` and write back to `support_tickets.notification_message_id`, so Supabase is the natural home.
- **`send-shipping-labels`** - called by the Chrome extension to email a merged shipping-label PDF via Resend. Lives here (not in the extension) because Edge Function deploys are co-located with everything else Supabase-adjacent, and the extension only needs the function URL. The tier gate (`features.shipping_label_email`) exempts `admin_users` members: the extension forces every feature on for admins with no tier preview set, so without the exemption the button showed unlocked and the send came back 403. The daily cap still applies to admins.
- **`admin-change-plan`** - the admin console's real Stripe plan change (swap the price on a customer's live subscription). Needs `STRIPE_SECRET_KEY` and the service role (admin gate + audit write), so it lives with the other Stripe-adjacent functions.
- **`admin-delete-user`** - the admin console's account deletion (the GDPR erasure runbook: storage, Stripe customer, auth user). Needs the service role and `STRIPE_SECRET_KEY`; same home as the script it mirrors (`scripts/delete-user-account.mjs`).
- **`admin-list-payments`** - the "Latest payments" card on the admin overview. Read-only: lists Stripe's paid invoices (skipping zero-value trial openings, re-sorted by when they were paid, refunds read from the expanded charge) and maps each Stripe customer to our account through `subscriptions.stripe_customer_id`. It reads Stripe because the database keeps only each customer's first payment (`first_paid_at`). Needs `STRIPE_SECRET_KEY` and the service role (admin gate + customer lookup).
- **`admin-finance-stats`** - the numbers on `/admin/finance`. Read-only: reads Stripe's balance transactions (settled money in GBP, fees and refunds), active, trialing, past-due and cancelled subscriptions (active ones with their last invoice's settled amount expanded), plus `first_paid_at` and comp rows from the database. Needs `STRIPE_SECRET_KEY` and the service role (admin gate). See `docs/ADMIN.md` "Finance".
- **`admin-cancellation-stats`** - the lists on `/admin/finance/cancellations`. Read-only: reads every Stripe subscription (customer expanded) and paid invoices (charge balance transaction expanded), and returns those that ended or are set to cancel with their `cancellation_details` reason and comment, plus finished trials; owners come from `subscriptions.stripe_customer_id`. Never logs a comment, and drops it for a deleted customer. Needs `STRIPE_SECRET_KEY` and the service role (admin gate). See `docs/ADMIN.md` "Cancellations".
- **`admin-affiliates`** - the two writes on `/admin/finance/affiliates` that need Stripe: `create` adds an affiliate (the row, then a Stripe promotion code for their code on the shared `affiliate-20-first-month` coupon, which it creates on first use; undoes the row if Stripe refuses) and `setActive` switches the promotion code and the row on or off. Logs ids only, never a partner's name or email. Needs `STRIPE_SECRET_KEY` and the service role (admin gate + audit write). Everything else on that page is `admin_*` RPCs from migration 074. See `docs/AFFILIATES.md`.
- **`marketing-sync`** - daily snapshot of every video's views, likes, comments and shares (plus reach, saves, watch time and subscribers gained where the platform gives them), its length and caption, each account's followers, and an hourly row for every video under 8 days old, on SaleLinx's YouTube, Instagram, TikTok and Facebook. Deploy it only after `054_social_tags.sql` has run: it writes that migration's `duration_seconds` and `caption` columns. Called by an hourly dashboard Cron job with `x-marketing-cron-secret`, or by an admin's Sync now. Needs `YOUTUBE_API_KEY`, the TikTok and YouTube client credentials (token refresh), `MARKETING_SECRET` and the service role. See `docs/ADMIN.md` "Marketing" and `docs/SOCIAL.md`.
- **`marketing-oauth`** - connects our YouTube, Instagram, TikTok or Facebook Page, with the scopes to post: an admin POST returns the login page with a signed state; the platform's redirect back here stores the login and what it was granted, then returns the browser to the admin page it started from (signed into the state; only our site or localhost, under `/admin/marketing`). A YouTube login for any channel but ours is refused, and so is a TikTok posting login for any account but ours. Its URL is the redirect address in the Meta app, both TikTok apps and the Google OAuth client. Instagram goes through the same Facebook login as the Page. TikTok's posting login (`tiktok_business`, TikTok API for Business, migration 060) is a second TikTok row; connecting it also proves the public `social-public` bucket to TikTok so it can fetch videos from there (`_shared/tiktok-business.ts`). Needs the YouTube, Meta (`FACEBOOK_*`), TikTok (`TIKTOK_CLIENT_*`) and TikTok for Business (`TIKTOK_BUSINESS_APP_ID`, `TIKTOK_BUSINESS_SECRET`) app credentials, `MARKETING_SECRET`, `SITE_URL` and the service role.
- **`marketing-publish`** - posts the planner's scheduled videos: YouTube by resumable upload with its own publish time, Instagram as a Reel (optionally a Trial Reel), TikTok publicly through TikTok API for Business (from a public copy in `social-public` that TikTok fetches, deleted once it has it), or to the app's inbox while that login is not connected, Facebook as a Reel on our Page. A 5-minute dashboard Cron job POSTs with `x-marketing-cron-secret`, or an admin's Post now. Only ever does what `social_claim_targets()` hands it, locked so two runs never post the same thing. Needs the service role, `MARKETING_SECRET`, the same client credentials as `marketing-sync` and `TIKTOK_BUSINESS_APP_ID` / `TIKTOK_BUSINESS_SECRET`. See `docs/SOCIAL.md`.
- **`delete-account`** - self-serve account deletion from `/account` (Danger zone). Two stages: `request` emails the account address a confirmation link (Resend, HMAC-signed token, 60-minute expiry, signed with `DELETE_ACCOUNT_TOKEN_SECRET`); `confirm` (from `/account/delete-confirm`) verifies the token was minted for the caller and then runs the same erasure steps as `admin-delete-user`. Refuses admins (their audit-log FKs would break) and writes no audit entry (the actor would not survive their own deletion).
- **`send-install-link`** - emails the caller's own address the Chrome Web Store link. `/get-started` calls it once per browser session on a touch device (phones cannot install extensions), and again from its Send it again button. A service email, so not gated on the marketing choice. Rate limited to 3/day per caller.
- **`resolve-category`** - resolves categories between Depop, Vinted and eBay for the extension's crosslister (`toEbay` asks eBay's Taxonomy API for suggestions for the listing wording; `fromEbay` reads an eBay category path as a Depop type and Vinted catalog). **Wired up and live**: the extension calls it from `src/features/crosslist/category-resolve-client.ts` with no local fallback, so the entitlement half of the intent is realized: this is now the crosslist check a user cannot patch around. The anti-scraping half is not: the extension still *ships* its copies in `src/data/category-maps-*.ts`, they just have no runtime caller. See "Wiring up resolve-category" below for what's left.
- **`change-plan`** - the self-serve counterpart to `admin-change-plan`. A trialing user is already a live Stripe subscription, so `create-checkout-session` refuses them with 409 and the trial cap had no release valve: someone who burned their 50 crosslists on day 3 sat at 50 until day 14 or churned. This ends the trial (`trial_end: "now"`) and optionally swaps the price, in one Stripe call. **It charges the card immediately** - the caller must confirm with the user first, and ending a trial needs `waiver: true` (see `docs/STRIPE.md` "Refund waiver"). Deliberately up-only: downgrades and cancellations stay in the Customer Portal, where Stripe owns the proration and refund wording. Sends `payment_behavior: "error_if_incomplete"`, so a declined card returns 402 `stripe_update_failed` and Stripe applies nothing; without it Stripe would apply the change and leave the subscription `past_due`, handing out the tier unpaid. Never writes `tier_id`/`status`; `stripe-webhook` syncs the row. Rate limited to 10/day per caller.
- **`process-referral-rewards`** - grants referral rewards (Stripe balance credits) on a daily schedule. Needs `STRIPE_SECRET_KEY` and the service role; invoked by a dashboard Cron job, never by browsers. See `docs/REFERRALS.md`.
- **`ebay`** - the extension's only route to eBay. It has to be server-side: every token exchange and refresh needs the app's client secret, which cannot ship in a .crx, and each user's refresh token is a long-lived credential for their eBay account. Holds both. See "eBay" below.
- **`ebay-account-deletion`** - eBay will not let a production keyset make calls until it has a public Marketplace Account Deletion endpoint to notify. See "eBay" below.
- **`ebay-web`** - the `ebay` function's code under its own name (`ebay-web/index.ts` only imports `../ebay/index.ts`), for the website's eBay page. Deploying it reaches no one using the extension, which calls `ebay`. The deploy workflow deploys it together with `ebay` whenever ebay's code changes, since it imports it. See "eBay" below.
- **`shopify`** - the extension's only route to Shopify, server-side for the same reason as `ebay`: the token exchange and every refresh need the app's client secret. See "Shopify" below.
- **`shopify-public`** - what the Shopify app's page in a store's admin calls (`/app`, with App Bridge's ID token), its Connect address (`/connect`) and the webhooks, none with a SaleLinx session. See "Shopify" below.

## The nineteen functions

| Function                  | `verify_jwt` | Purpose                                                                                                  |
| ------------------------- | ------------ | -------------------------------------------------------------------------------------------------------- |
| `stripe-webhook`          | false        | Stripe POSTs here; we verify with `STRIPE_WEBHOOK_SECRET` instead                                        |
| `create-checkout-session` | false*       | Authed user requests a Stripe Checkout URL. Auth enforced by `getUser()`.                                |
| `create-portal-session`   | false*       | Authed user requests a Stripe Customer Portal URL. Same pattern.                                         |
| `send-auth-email`         | false        | Supabase Auth POSTs here for every auth email; signed, delivered via Resend                              |
| `send-support-email`      | false        | Database Webhooks POST here on new ticket / new reply; emails staff, the auto-ack, and admin-reply-to-user via Resend |
| `send-shipping-labels`    | false*       | Extension POSTs a base64 PDF + recipient; auth by `getUser(jwt)` + tier gate (admins exempt) + daily cap; via Resend |
| `admin-change-plan`       | false*       | Admin console swaps a customer's paid plan in Stripe; auth by `getUser()` + `admin_users` membership     |
| `admin-delete-user`       | false*       | Admin console runs the GDPR account deletion; auth by `getUser()` + `admin_users` membership             |
| `admin-list-payments`     | false*       | Admin overview reads the latest successful payments from Stripe; auth by `getUser()` + AAL2 + `admin_users` membership |
| `admin-finance-stats`     | false*       | Admin finance page reads revenue, MRR and customer counts from Stripe; auth by `getUser()` + AAL2 + `admin_users` membership |
| `admin-cancellation-stats` | false*       | Admin cancellations page reads ended and set-to-cancel subscriptions, with their reasons and comments, from Stripe; auth by `getUser()` + AAL2 + `admin_users` membership |
| `admin-affiliates`        | false*       | Admin affiliates page adds an affiliate (with its Stripe promotion code) or switches one on or off; auth by `getUser()` + AAL2 + `admin_users` membership |
| `marketing-sync`          | false        | Hourly Cron job POSTs with `x-marketing-cron-secret`, or an admin's Sync now (`getUser()` + AAL2 + `admin_users`) |
| `marketing-publish`       | false        | 5-minute Cron job POSTs with `x-marketing-cron-secret`, or an admin's Post now (`getUser()` + AAL2 + `admin_users`) |
| `marketing-oauth`         | false        | Admin POST (`getUser()` + AAL2 + `admin_users`) starts a login; the platform's GET redirect back is checked by the signed state |
| `delete-account`          | false*       | User deletes their own account: emails a signed confirm link and erases on confirm; auth by `getUser()`  |
| `send-install-link`       | false*       | Phone signup on `/get-started` emails themselves the install link; auth by `getUser()`, own address only |
| `change-plan`             | false*       | Trialing user ends their trial early and/or moves up a tier; auth by `getUser()`, own subscription only |
| `resolve-category`        | false*       | Extension POSTs category lookups on every crosslist, eBay directions included; auth by `getUser(jwt)` + crosslist tier gate + monthly cap |
| `get-referral-discount`   | false        | Public on purpose: returns the referee coupon's terms (percent/amount, duration), never the coupon id     |
| `process-referral-rewards` | false       | Daily Cron job POSTs here; gated by the `x-referral-cron-secret` shared-secret header                   |
| `trial-nudge`             | false        | Daily Cron job POSTs here (`x-trial-nudge-secret`) to email signups with no trial (day 1 and day 4; install help instead when `extension_installed()` is false, sent regardless of the marketing answer, 049 and 079) and send one win-back email after a plan or trial ends, with a per-customer one-use 50% first-month promo code; also serves the HMAC-signed unsubscribe link, which sets `trial_nudges.unsubscribed_at` and `marketing_opt_out` in the user's metadata so `/account` shows the emails as off |
| `report-telemetry`        | false*       | Extension POSTs anonymous endpoint, crash and action counters once a day; `getUser(jwt)` is a spam gate only, the identity is discarded |
| `report-selftest`         | false*       | Extension POSTs one admin endpoint self-test run; `getUser(jwt)` identifies the caller, then `admin_users` is re-checked with the service role |
| `ebay`                    | false*       | Extension's only route to eBay: OAuth link, My Listings poll, item read, revise / end / relist, photo upload, crosslist `add` (with a verify-only fee check; a real add runs the crosslist paywall), postage and policies, seller registration (`privileges`), categories, conditions, item specifics, view counts, buyers' Best Offers and the seller's answer (`offers`, `respondOffer`), Send Offers to watchers through the Negotiation API (`offerEligible`, `sendOffer`, which checks the plan's `auto_offer`), orders waiting to be posted, with eBay's final value fee on each (`IncludeFinalValueFee`, for the extension's Analytics), and marking one posted (`orders`, `markShipped`), messages (`conversations`, `sendMessage`, `uploadMessagePhoto`). Tokens live in `ebay_tokens` (service role only); auth by `getUser(jwt)` |
| `ebay-account-deletion`   | false        | eBay Marketplace Account Deletion endpoint: GET answers the challenge, signed POSTs delete that eBay account's tokens, link and listings |
| `ebay-web`                | false*       | The `ebay` function's code for the website: its eBay page (`/ebay/connect`), which links eBay with `client: 'web'` (auth by `getUser(jwt)`), and the Shopify app's page, which lists a store's product on eBay (`shopifyItem`, `shopifyListing`; auth by App Bridge's ID token, see "eBay from Shopify") |
| `shopify`                 | false*       | Extension's only route to Shopify (in progress): consent page, link, unlink, store details, products and their variants, the editor, status changes, delete, linked sales, crosslists into the store. Tokens live in `shopify_tokens` (service role only); auth by `getUser(jwt)` |
| `shopify-public`          | false        | The Shopify app's page calls (`/app`, an App Bridge ID token: the session with the account's plan, and the store's products with each variant's eBay listing), its Connect address (`/connect`, redirects to the site), the hourly plan sweep (`/sync`, an hourly Cron job with `x-shopify-sync-secret`) and webhooks (signed POSTs: uninstall, and the three compliance topics) |

\*`verify_jwt` is false because the Supabase gateway's built-in JWT check only supports HS256, and our project issues ES256 tokens. Each authed function calls `supabase.auth.getUser()` in the handler and returns 401 if null - Supabase's user endpoint validates ES256 correctly, so auth is still enforced. The three `admin-*` functions additionally require the (already-validated) JWT's `aal` claim to be `aal2` (MFA verified this session, mirroring `is_admin()` in 003_support.sql) and `admin_users` membership via the service role.

`stripe-webhook`, `create-checkout-session`, and `create-portal-session` import Stripe + Supabase clients from `esm.sh`. `send-auth-email` imports `standardwebhooks` from `esm.sh` and uses plain `fetch` for the Resend API. `send-support-email` imports `@supabase/supabase-js` from `esm.sh` and uses plain `fetch` for Resend. `send-shipping-labels`, `resolve-category`, `ebay` and `ebay-account-deletion` import `@supabase/supabase-js` from `jsr:` (`ebay-account-deletion` also uses `node:crypto` for eBay's signature check). Deno needs explicit `.ts` extensions on relative imports, which is why `resolve-category/_generated/` is written with them. Deno uses URL imports, not `node_modules`.

## Deno specifics (don't copy Node patterns)

| Node                  | Deno                                    |
| --------------------- | --------------------------------------- |
| `process.env.X`       | `Deno.env.get("X")`                     |
| `import x from 'pkg'` | `import x from "https://esm.sh/pkg@17"` |
| `require()`           | Not supported                           |
| `module.exports`      | `export` only                           |
| `http.createServer`   | `Deno.serve((req) => ...)`              |

Deno has `fetch`, `crypto`, `URL`, `Response`, `Request` built-in. Imports that don't start with `https://` or `jsr:` will fail.

## Local development

```bash
supabase start              # spin up local Supabase stack (Postgres + GoTrue + Storage + Functions)
supabase functions serve    # watch + reload on file change
```

Hit the local function: `http://localhost:54321/functions/v1/<name>`.

Pair with Stripe CLI for local webhook testing:

```bash
stripe listen --forward-to http://localhost:54321/functions/v1/stripe-webhook
```

## Deploy

The deploy workflow deploys changed functions to `salelinx-dev` on a merge into `dev`, and to the live project after a release is merged into `main` and approved (`docs/ENVIRONMENTS.md`). Never deploy a function to live by hand or from an unmerged branch. The commands below are for a one-off deploy to dev (`--remote=<dev ref>`).

```bash
supabase link --project-ref <your-project-ref>   # one-time per clone
supabase functions deploy stripe-webhook
supabase functions deploy create-checkout-session
supabase functions deploy create-portal-session
supabase functions deploy send-auth-email
supabase functions deploy send-support-email
supabase functions deploy send-shipping-labels --no-verify-jwt
supabase functions deploy admin-change-plan --no-verify-jwt
supabase functions deploy admin-delete-user --no-verify-jwt
supabase functions deploy admin-list-payments --no-verify-jwt
supabase functions deploy admin-finance-stats --no-verify-jwt
supabase functions deploy admin-cancellation-stats --no-verify-jwt
supabase functions deploy admin-affiliates --no-verify-jwt
supabase functions deploy marketing-sync --no-verify-jwt
supabase functions deploy marketing-oauth --no-verify-jwt
supabase functions deploy marketing-publish --no-verify-jwt
supabase functions deploy delete-account --no-verify-jwt
supabase functions deploy send-install-link --no-verify-jwt
supabase functions deploy resolve-category --no-verify-jwt
supabase functions deploy process-referral-rewards --no-verify-jwt
supabase functions deploy ebay --no-verify-jwt
supabase functions deploy ebay-account-deletion --no-verify-jwt
supabase functions deploy ebay-web --no-verify-jwt
supabase functions deploy shopify --no-verify-jwt
supabase functions deploy shopify-public --no-verify-jwt
```

## Secrets

Edge Functions don't read `.env.local`. Set secrets explicitly:

```bash
supabase secrets set STRIPE_SECRET_KEY=sk_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
supabase secrets set RESEND_API_KEY=re_...
supabase secrets set RESEND_FROM='SaleLinx <no-reply@yourdomain.com>'
supabase secrets set SEND_EMAIL_HOOK_SECRET='v1,whsec_...'
# Public site origin. Auth email links point here (/auth/confirm), not at
# Supabase's /auth/v1/verify - see docs/AUTH.md. Falls back to the hook
# payload's site_url if unset.
supabase secrets set SITE_URL='https://www.salelinx.com'
supabase secrets set SUPPORT_NOTIFY_FROM='SaleLinx Support <support@salelinx.com>'
supabase secrets set SUPPORT_NOTIFY_TO='support@salelinx.com'
# Reply-To on USER-facing support mail. Emailed replies are not ingested
# anywhere, so they point at an unmonitored address rather than the staffed
# inbox; the templates tell users to answer on their ticket. Falls back to
# SUPPORT_NOTIFY_FROM if unset.
supabase secrets set SUPPORT_NOTIFY_NOREPLY='SaleLinx (no reply) <no-reply@salelinx.com>'
supabase secrets set SUPPORT_NOTIFY_HOOK_SECRET='<random-string>'
# DEV PROJECT ONLY. Puts "[DEV]" in front of the subject of every email any
# function sends through Resend (_shared/email-subject.ts), so a test email is
# never mistaken for a real one. Never set it on prod: unset, subjects go out
# unchanged.
supabase secrets set SALELINX_ENV=dev
# send-shipping-labels reuses RESEND_API_KEY and RESEND_FROM - no extra secrets.
# resolve-category reads SUPABASE_URL / SUPABASE_ANON_KEY, which the runtime
# injects, plus the EBAY_CLIENT_ID / EBAY_CLIENT_SECRET / EBAY_ENV set below for
# its toEbay Taxonomy lookups (an app token, not the seller's).
# Optional CORS pinning for all browser-called functions: unset = wildcard
# (unchanged behavior); set to the site origin to stop other sites' frontends
# reading responses. The extension is unaffected (host permissions bypass CORS).
supabase secrets set ALLOWED_ORIGIN='https://www.salelinx.com'
# eBay (developer.ebay.com keyset). Each RuName's accept URL is one extension's
# https://<extension-id>.chromiumapp.org/ebay: EBAY_RUNAME_STORE for the Chrome Web
# Store id (oichfmfogobecihmhlgkfcfbdceomenj), EBAY_RUNAME for any other (the
# unpacked dev build). Further dev copies (each unpacked folder has its own id) go in
# EBAY_RUNAMES as JSON, checked first: '{"<extension-id>":"<RuName>"}'.
# EBAY_RUNAME_WEB is the website's eBay page: accept URL https://salelinx.com/ebay/connect,
# declined URL https://salelinx.com/ebay/connect?declined=1 (a branch preview's address
# while testing before the page is live). salelinx.com, not www: the page keeps its state in
# the tab's sessionStorage, and www only redirects there.
# EBAY_ENV=sandbox switches both eBay functions to the sandbox hosts.
supabase secrets set EBAY_CLIENT_ID=... EBAY_CLIENT_SECRET=... EBAY_RUNAME=... EBAY_RUNAME_STORE=... EBAY_RUNAME_WEB=...
# Entered in the portal's Marketplace Account Deletion settings as well.
supabase secrets set EBAY_DELETION_VERIFICATION_TOKEN=<32-80 chars>
supabase secrets set EBAY_DELETION_ENDPOINT='https://<project>.supabase.co/functions/v1/ebay-account-deletion'
# Shopify (Dev Dashboard > the SaleLinx app > Settings). The secret also signs
# Shopify's redirects and webhooks, so both functions read it.
supabase secrets set SHOPIFY_CLIENT_ID=... SHOPIFY_CLIENT_SECRET=...
# Shopify billing ("Shopify billing" below): the number in the Partner
# Dashboard's address, a Partner API client's token (Dev Dashboard >
# Organization settings > Users > Security, with Manage apps and View
# financials) and the app's number in the Partner Dashboard. The app's page
# leaves billing out until all three are set.
supabase secrets set SHOPIFY_PARTNER_ID=... SHOPIFY_PARTNER_TOKEN=... SHOPIFY_APP_ID=...
# The hourly dashboard Cron job's x-shopify-sync-secret header, for
# shopify-public/sync ("Shopify billing" below).
supabase secrets set SHOPIFY_SYNC_SECRET='<random-string, 32+ bytes>'
# Referrals (docs/REFERRALS.md): the referee first-month-discount coupons
# (created by hand in the Stripe dashboard, test + live) and the shared secret
# the daily Cron job sends in x-referral-cron-secret.
#
# One coupon PER TIER, because the offer is a first-month price per plan and
# not a single percentage (see the price table in docs/STRIPE.md).
supabase secrets set REFERRAL_COUPON_STARTER='<coupon id>'
supabase secrets set REFERRAL_COUPON_PRO='<coupon id>'
supabase secrets set REFERRAL_COUPON_BUSINESS='<coupon id>'
# Fallback for any tier whose secret above is not set. Lets the three roll out
# one at a time; unset once all three are live.
supabase secrets set REFERRAL_COUPON_ID='<coupon id>'
supabase secrets set REFERRAL_CRON_SECRET='<random-string, 32+ bytes>'
# trial-nudge: the daily Cron job's x-trial-nudge-secret header, and the HMAC
# key for its unsubscribe links. Rotating it breaks links in sent emails.
supabase secrets set TRIAL_NUDGE_SECRET='<random-string, 32+ bytes>'
# delete-account: HMAC key for the emailed deletion-confirmation tokens.
# Internal only (never leaves the function); rotating it just invalidates
# any confirmation links already in flight.
supabase secrets set DELETE_ACCOUNT_TOKEN_SECRET='<random-string, 32+ bytes>'
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are **auto-injected** by the runtime - don't set them manually.

`SITE_URL` is where `create-checkout-session` and `create-portal-session` send the
customer afterwards (`/account?checkout=success`, `/pricing`, `/account`). These
used to come from the request body, which let a caller redirect a paying customer
to any site. It defaults to `https://salelinx.com` if unset, so set it on any
non-production project or checkout will bounce users to the live site.

## Auth inside a function

The `authed` functions use the caller's JWT:

```ts
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_ANON_KEY")!,
  { global: { headers: { Authorization: req.headers.get("Authorization")! } } },
);
const {
  data: { user },
} = await supabase.auth.getUser();
```

RLS policies apply as if the user was hitting Postgres directly - no need to re-check permissions in app code.

## Webhook signature verification

### Stripe

Stripe webhooks use HMAC signatures. Deno requires the async variant:

```ts
const cryptoProvider = Stripe.createSubtleCryptoProvider();
const event = await stripe.webhooks.constructEventAsync(
  body,
  signature,
  secret,
  undefined,
  cryptoProvider,
);
```

Using the sync `constructEvent` will throw in Deno - always use `constructEventAsync`.

### Supabase Auth Send Email Hook (Standard Webhooks)

The hook is signed with the [Standard Webhooks](https://www.standardwebhooks.com/) scheme (svix-compatible). Headers: `webhook-id`, `webhook-timestamp`, `webhook-signature`. Read the raw body first, then verify:

```ts
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const secret = Deno.env.get("SEND_EMAIL_HOOK_SECRET")!.replace(/^v1,whsec_/, "");
const wh = new Webhook(secret);
const rawBody = await req.text();
const payload = wh.verify(rawBody, Object.fromEntries(req.headers));
```

The signing secret is shown in the Supabase dashboard (Auth → Hooks → Send email hook) as `v1,whsec_<base64>`. Strip the `v1,whsec_` prefix before passing to `new Webhook()`.

## Send email hook + Resend

`send-auth-email` is how Supabase Auth delivers signup confirmation, password reset, magic link, invite, and email-change messages. Flow:

```
User action (signup / forgot password / change email)
  ▼
Supabase Auth prepares the email
  ▼
POST https://<project-ref>.supabase.co/functions/v1/send-auth-email
  signed with webhook-id / webhook-timestamp / webhook-signature
  body: { user, email_data: { token, token_hash, redirect_to, email_action_type, ... } }
  ▼
Edge Function: verify signature -> render HTML template -> POST to Resend API
  ▼
User receives branded email; link goes to {SUPABASE_URL}/auth/v1/verify?...
  ▼
Supabase verifies the token and redirects to redirect_to (our /auth/callback)
```

The function handles all `email_action_type` values: `signup`, `recovery`, `magiclink`, `invite`, `email_change`, `email_change_current`, `email_change_new`, `reauthentication`. Templates live in `supabase/functions/send-auth-email/templates.ts`.

### Localized emails

Templates are translated to `en` / `fr` / `es` / `de`. The function resolves the recipient's locale from `user.user_metadata.preferred_locale` and falls back to `en` when absent or unknown.

The web app writes `preferred_locale` into metadata at:

- signup (`app/[locale]/auth/signup/page.tsx` - `signUp({ options.data.preferred_locale })`)
- password-reset click in `AccountSecurityCard` (via `updateUser` before `resetPasswordForEmail`)
- email-change in `AccountSecurityCard` (passed alongside the new email on `updateUser`)
- confirmation resend in `VerifyEmailBanner` (`updateUser` before `resend`)

Unauthenticated flows (forgot-password on `/<locale>/auth/forgot-password`) cannot update the user's metadata before calling `resetPasswordForEmail`, so the email locale reflects whatever was last stored on the user; fallback is `en`.

Once the hook is registered in the Supabase dashboard, Supabase stops sending via SMTP entirely - the hook owns 100% of auth emails. A non-200 response causes the underlying auth action (signup, reset, etc.) to fail visibly to the user, so the function must stay healthy.

## Send support email

`send-support-email` is the target of two Supabase **Database Webhooks** (set up in the dashboard under Database -> Webhooks):

| Webhook                       | Table                     | Event  |
| ----------------------------- | ------------------------- | ------ |
| `support-ticket-created`      | `support_tickets`         | INSERT |
| `support-ticket-reply-created`| `support_ticket_replies`  | INSERT |

Both webhooks send a custom header `x-support-webhook-secret: <SUPPORT_NOTIFY_HOOK_SECRET>` that the function verifies before doing anything else. `verify_jwt = false` for the same ES256 reason as the other functions.

Payload shape (standard Supabase Database Webhook):

```json
{
  "type": "INSERT",
  "table": "support_tickets",
  "schema": "public",
  "record": { "id": "...", "user_id": "...", "type": "bug", "message": "...", "platform": "depop", ... },
  "old_record": null
}
```

Flow per webhook:

```
support_tickets INSERT
  ▼
Database Webhook POSTs to send-support-email with x-support-webhook-secret
  ▼
Function: verify header -> auth.admin.getUserById(record.user_id) -> render templates
  ▼
1. STAFF notif -> Resend (From: SUPPORT_NOTIFY_FROM, To: SUPPORT_NOTIFY_TO, Reply-To: author)
  ▼
   Synthesize Message-ID <{id}@{from-domain}> and
   UPDATE support_tickets SET notification_message_id = <message-id>
  ▼
2. AUTO-ACK -> Resend (To: author, Reply-To: SUPPORT_NOTIFY_NOREPLY)  [best-effort;
   a failure is logged but does not fail the webhook]
```

```
support_ticket_replies INSERT
  ▼
Database Webhook POSTs to send-support-email
  ▼
Function: verify header
  ▼
SELECT id, type, message, user_id, notification_message_id FROM support_tickets WHERE id = ticket_id
  ▼
if record.is_admin = true  (admin reply):
   look up the OWNER's email (ticket.user_id, NOT record.user_id)
   POST to Resend (To: owner, From: SUPPORT_NOTIFY_FROM, Reply-To: SUPPORT_NOTIFY_NOREPLY)
   presented as "SaleLinx Support"; NOT threaded (owner never saw the staff thread)
else  (user reply):
   POST staff notif (To: SUPPORT_NOTIFY_TO, Reply-To: user)
   In-Reply-To + References = parent notification_message_id -> Gmail threads it
```

The admin-reply recipient is the **ticket owner**, never the admin who authored it. Staff-side threading is best-effort: if the ticket's notification predates this function, `notification_message_id` is null and the user-reply notification arrives as a fresh thread.

See `docs/SUPPORT.md` for the end-to-end ticket flow.

## Send shipping labels

`send-shipping-labels` is called by the Chrome extension when the user emails a merged shipping-label PDF to themselves or a co-worker. Flow:

```
User clicks "Email labels" in the extension
  ▼
Extension POSTs to https://<project-ref>.supabase.co/functions/v1/send-shipping-labels
  Authorization: Bearer <user JWT>
  body: { to, pdfBase64, filename, count }
  ▼
Function: validate JWT via supabase.auth.getUser(jwt) -> 401 if invalid
  ▼
Entitlement gate: caller's active/trialing subscription tier must have
features.shipping_label_email = true (read via user-scoped client, RLS
"own read") -> 403 upgrade_required otherwise
  ▼
Rate limit: increment_usage_counter('shipping_label_emails', YYYY-MM-DD)
-> 429 rate_limited past 50 sends/day
  ▼
Validate payload: filename shape, count 1..500, attachment starts with
%PDF magic bytes, <= 25MB
  ▼
POST to Resend with the base64 PDF as an attachment
  ▼
Recipient receives the labels in their inbox
```

The function lives in this repo (not the extension) because all Edge Functions deploy from a single workspace; the extension just calls the URL. It deploys with `--no-verify-jwt` for the same ES256 reason as the authed Stripe functions.

Abuse posture: this function sends from our verified Resend domain to a recipient the caller chooses (users legitimately email labels to print shops or co-workers), so everything else is locked down. Subject and body are fixed server-side (no caller overrides), the attachment must actually be a PDF, the feature is gated to tiers with `shipping_label_email`, and sends are capped per user per day. Do not reintroduce subject/body overrides or drop the tier gate.

## Report telemetry (endpoint health)

`report-telemetry` receives batched, anonymous endpoint-health counters from the
extension. Roughly one request per install per day, each carrying a few dozen
counter rows, so this is a low-volume endpoint.

Request body:

```json
{
  "entries": [
    {
      "endpoint_key": "vinted:POST /api/v2/item_upload/drafts",
      "platform": "vinted",
      "outcome": "client_error",
      "status_code": 422,
      "count": 11,
      "extension_version": "1.1.0",
      "bucket_hour": "2026-08-18T14:00:00.000Z"
    }
  ]
}
```

The handler validates the caller's JWT with `getUser(jwt)` and then **discards
the identity** - it exists to stop anonymous spam, not to attribute data. It
forwards the batch to the `record_endpoint_health(jsonb)` RPC using the service
role. That RPC re-validates every field and silently drops malformed entries
rather than failing the batch, so one bad row from an old build cannot cost us
the good rows reported alongside it.

The same body may carry `crashes` (014) and `actions` (051): per-day counts of
each panel action and finished job as ok, failed or empty, forwarded to
`record_action_health(jsonb)` and read on `/admin/health` under Feature actions.

`npm run test:telemetry` runs the whole path on a local Supabase in Docker (login gate,
validation, admin read, prune) before a migration or deploy goes live.

Caps: 500 entries and 1,500 actions per batch, 512KB body, 100,000 per individual counter. The
per-counter cap matters - without it a single client could claim millions of
calls and dominate the cross-user aggregate on its own.

There are no new secrets: it uses `SUPABASE_URL`, `SUPABASE_ANON_KEY` and
`SUPABASE_SERVICE_ROLE_KEY`, which are already set.

```bash
supabase functions deploy report-telemetry --no-verify-jwt
supabase functions deploy report-selftest --no-verify-jwt
```

Read side: `/admin/health` (see `docs/ADMIN.md`). Privacy rationale and the
"never add a user_id" rule: `docs/GDPR.md`.

## Wiring up resolve-category

Step 3 is **done**. The extension calls this function from
`src/features/crosslist/category-resolve-client.ts`, used by every fetch and create step of a
crosslist (`fetch-depop.ts`, `fetch-vinted.ts`, `create-depop.ts`, and for eBay
`fetch-ebay.ts` with `fromEbay` and `create-ebay.ts` with `toEbay`), and nothing under
`src/features/` reads the bundled tables any more.

The eBay directions add two things the Depop/Vinted ones do not have. `toEbay` makes a
live call to eBay's Taxonomy API (`ebay-category.ts`) with SaleLinx's application token
(client credentials, cached until it expires), not the seller's: suggestions are public
data, and keeping the lookup here keeps it behind the crosslist gate. It sends at most 100
characters of the wording. `fromEbay` reads `_generated/ebay-depop-types.ts`, which is
copied by hand from the extension's `src/data/ebay-depop-types.ts` like the other tables.

It was wired **without** the fallback the original plan called for, on purpose. A fallback
to the local tables on "function unreachable" would have handed the gate straight back to
the client, since forcing the call to fail is the easiest patch available, so a resolve failure
aborts the crosslist instead. The accepted cost: **if this function is down, crosslisting
is down for everyone.** Weigh that before touching its deploy.

Still outstanding (the anti-scraping half of the migration):

1. **Write the sync script.** Both this repo's `CLAUDE.md` and the headers inside
   `_generated/` refer to a script that does not exist in either repo, under two
   different names (`npm run sync:category-maps` and `scripts/sync-category-maps.mjs`).
   Nothing has ever generated these files automatically; the first copy was made by hand.
2. **Reconcile the drift.** `_generated/` has been refactored server-side in ways the
   extension source has not: shared types hoisted into `crosslist-category.ts`, package-size
   defaults split into `package-size.ts`, and better `poncho`/`gilet`/`cape` regexes. A naive
   copy in either direction regresses something. Decide which side owns the shape first.
3. ~~Add the extension-side call.~~ Done.
4. **Only then delete the bundled tables** from the extension. Note what that costs: the
   extension repo's `tests/data/crosslist-mappings.test.ts` and `category-targets-exist.test.ts`
   (828 lines) are the only tests guarding this data anywhere, and `_generated/` has none.
   Deleting the extension's copy without porting those tests drops 2,400 lines of mapping
   data into a repo with zero coverage, which is how "Depop polo shirts pointed at Vinted
   catalog 1809" happened in the first place.

Until step 4 lands, the tables still ship in the .crx; they just aren't read at runtime.

## eBay (`ebay`, `ebay-account-deletion`)

The extension never calls eBay itself. Every eBay request goes through `ebay`, which holds
the keyset (`EBAY_CLIENT_ID` / `EBAY_CLIENT_SECRET`) and each user's tokens, and speaks
eBay's Trading API (XML; parsing and building live in `trading.ts`, tested by
`trading.test.ts` under Deno; the tokens and the calls themselves in `api.ts`, which
`shopify-public` imports too). The extension side is in
`../salelinx-app/docs/technical/EBAY.md`.

- **Linking.** `consentUrl` returns eBay's consent page (with `prompt=login`, so eBay always asks
  which account: its sign-in runs on ebay.com, whose session is separate from ebay.co.uk's, and
  without it the old account linked again); the extension opens it in a popup
  and catches the redirect to `https://<extension-id>.chromiumapp.org/ebay`; `link` swaps the
  code for tokens. eBay only redirects to a RuName's accept URL, and each accept URL names
  one extension id, so `link` uses `EBAY_RUNAME_STORE` when the caller sends the Chrome Web
  Store id and `EBAY_RUNAME` for anything else. The website links too, on its eBay page
  (`app/[locale]/ebay/connect`, `components/EbayConnect.tsx`), which the Shopify app's page opens:
  it sends `client: 'web'`, which picks `EBAY_RUNAME_WEB`, whose accept URL is that page. The
  page calls `ebay-web`, the same code under its own name, so a deploy for the page never reaches
  the extension's `ebay`. The deploy workflow deploys both whenever ebay's code changes. The
  page starts and finishes the sign-in with the seller's own website login (the state it sends is
  kept in the tab's `sessionStorage` and checked on the way back), so an eBay account only ever
  joins the account signed in on that browser. A link someone else made can't attach a seller's
  eBay to theirs, which a return to an address with no login could. It writes `linked_accounts` **through the
  user's own client first**, so RLS, the one-shop-per-account unique index and the trial
  triggers (006) decide before any token is kept (their refusals come back as
  `ALREADY_TRIALED` / `ALREADY_LINKED_ELSEWHERE`). Only then does the service role upsert
  `ebay_tokens`.
- **Scopes.** `SCOPES` is what a seller is asked to consent to, and a token refresh sends the same
  list, so adding one breaks every linked seller: eBay refuses a refresh asking for more than they
  consented to. Leaving `scope` out of the refresh means whatever they consented to, per eBay's
  docs. A new scope must also be granted to the keyset (developer.ebay.com, Application Keys)
  first, or eBay's consent screen fails with `invalid_scope` for everyone connecting.
- **Messages.** `conversations` and `sendMessage` use the Trading API (`GetMemberMessages`,
  `AddMemberMessageRTQ`, `messages.ts`), so each list spends the shared daily quota: up to three calls. `All` has every
  question and its photos, `AskSellerQuestion` with `MessageStatus=Answered` has the answers (read
  when something is answered), and `GetMyMessages` headers have what's been read (read when something
  is waiting). A failed extra read leaves the list standing and its code in `partial`. eBay's newer
  Message API returned none of a real seller's buyer messages (2026-11-03). Text, usernames and
  photo links pass through in memory and must never be logged, and the buyer's email address eBay
  sends is dropped (`GDPR.md`, which also lists the legal pages that disclose this). Photos in a
  reply go up first through the Media API (`uploadMessagePhoto`, `createImageFromFile`, which eBay's
  `AddMemberMessageRTQ` docs ask for), then by address in `MessageMedia`, up to five. That's not a
  Trading call, so it leaves the shared quota alone, and it needs only `sell.inventory`, already on
  every token. eBay removes an unused image after its `expirationDate`, and only says an active
  listing counts as use, so a photo in an old message may stop loading.
- **Listing photos.** `uploadPhoto` (a crosslist's photos, and one added in the editor) goes through
  the same Media API upload (`createImage`, shared with reply photos), and its address goes in the
  listing's `PictureURL`. eBay retired the Trading API's `UploadSiteHostedPictures` on 2026-09-30:
  from then every call came back unreadable and every crosslist to eBay failed with "No photos could
  be uploaded to eBay" (found 2026-11-12). Only the upload is shared: a listing photo is a JPEG or
  PNG up to 12MB (`photoBlob`), with no plan check or hourly count.
- **Site.** `ebay_tokens.site_id` is the eBay site every listing call goes to, and with it the
  listing's country, currency and categories. A new link starts it on the account's
  registration marketplace, UK when eBay does not say or names a site the function doesn't
  know. That is only where the account began: a seller who registered on ebay.com and sells on
  ebay.co.uk would list in dollars on eBay US, where their UK postcode is refused. So
  `setMarketplace { marketplace }` lets the seller pick the site (Settings in the extension),
  and reconnecting the same eBay account keeps that pick (`linkSiteId` in `trading.ts`). `link`
  answers with the site in use and `siteKept`, so the extension can tell a fresh start from a
  kept pick.
- **Tokens.** The access token is refreshed inside the call when it has under a minute
  left. A refresh eBay refuses (`invalid_grant`: revoked, or the refresh token expired)
  returns code `reauth`, which the extension shows as "reconnect in Settings". `unlink`
  deletes the `ebay_tokens` row.
- **Paywall.** A real `add` posts the crosslisted copy on eBay, so it runs the same check as
  `resolve-category` before any eBay call: `checkCrosslistAllowed` in `_shared/crosslist-gate.ts`
  (plan allows crosslisting, monthly allowance not used up, admins unlimited), answering 403
  `upgrade_required` or `limit_reached`. Without it, anyone signed in could post to eBay past their
  plan by calling `add` directly. A `verifyOnly` fee check creates nothing and is not gated. Both
  functions read the rule from that one module, so change it there.
- **Reply photos.** `uploadMessagePhoto` checks the plan first (`_shared/feature-gate.ts`, 403
  `upgrade_required`), then the seller's pace: at 100 photos in a UTC hour it answers 429
  `rate_limited`. That's an abuse limit, and there is deliberately no daily cap. It reads the hour row
  `increment_usage_counter` keeps for itself and counts under the month, as the function refuses a
  caller naming an hour, and a key of our own per hour would fill the 2,000 rows it allows a user. A
  failed lookup or count refuses. The rest is in `ebay/message-photos.ts`: it must be a JPEG by its
  first bytes, up to 5MB, checked before decoding. `sendMessage` only attaches addresses on eBay's own
  picture host (`isEbayPhotoUrl`), and an upload answering with any other names the host in its error.
- **Fee check.** A `verifyOnly` add answers each fee as `{ name, amount, discount }`: `amount` is
  eBay's fee less its `PromotionalDiscount`, which is how a free listing from the seller's monthly
  allowance comes back (the whole fee discounted). eBay notes Verify may leave the discount out, so
  `discount` is passed on for the extension to log. `ListingFee`, eBay's total, is dropped.
- **Seller registration.** `privileges` reads eBay's Account API (`GET /sell/account/v1/privilege`,
  the `sell.account` scope every link already grants) and answers `{ registered }`
  (`sellerRegistrationCompleted`, null when eBay leaves it out). An account that has never
  listed is not registered, and eBay refuses every listing from it with a message that doesn't
  say what is missing (error 640 on eBay UK: "we need some additional information to create a
  seller account"). The extension asks only when a crosslist check is refused, to tell that
  apart from a listing the seller can fix. It is a REST call, outside the Trading API quota.
- **Errors** are `{ error, code }`: `not_linked` and `reauth` (connect eBay again), `quota`
  (see below), `ebay` (eBay refused; its own message is passed through). Each one is logged
  as `user=<uuid> action=<action> code=<code>` and nothing else from the request.
- **Quota.** The Trading API limit is per app per day, shared by every user (5,000 calls by
  default). Trading error 518 (and a plain HTTP 429) becomes code `quota` with
  `QUOTA_MESSAGE` from `trading.ts` ("eBay is busy right now. Please try again later."),
  which the extension shows as it is, untranslated. The extension
  keeps its own call rate down (no 5-minute poll for eBay, at most one poll every 15
  minutes), so a burst of `code=quota` warnings in the logs is the sign the limit needs
  raising with eBay.
- **eBay from Shopify** (`ebay/shopify-listing.ts`). The Shopify app's page in a store's admin
  lists the store's products on eBay with no extension (App Store rule 1.1.11), calling `ebay-web`
  with App Bridge's ID token, as it has no SaleLinx login. The handler tells that token from a
  login by its issuer (`isShopifyIdToken`), checks it (`verifyIdToken`) and acts for the account
  the store is connected to (`shopify_tokens.user_id`; none is `store_not_connected`), through
  `SHOPIFY_PAGE_ACTIONS` only (`categories`, `aspects`, `conditions`, `shippingServices`,
  `shopifyItem`, `shopifyListing`; anything else is 403 `not_allowed`). Never linking: that takes
  the seller's own login (`/ebay/connect`). Never the plain `add` either: `shopifyListing` reads the
  variant from the store itself (`SHOPIFY_VARIANT_QUERY`, the store's token), so the page only says
  which one, and the title, price, quantity, category, condition and specifics it sends.
  - `shopifyItem` answers the variant, the eBay site and currency, how it will be posted and
    whether it is already linked to an eBay listing (`linkedEbayRows`, any state; listing again
    is 409 `already_on_ebay`, as a second couldn't join the link group).
  - The setup is found as the extension finds it (`create-ebay.ts` `ebayListingSetup`): the setup
    it saved for the account (`user_settings.preferences.ebayPostage`), else postage, returns and
    location copied from one of the seller's live eBay listings (the cloud rows, as `add`'s
    `templateItemId`), else none and the page asks for postage, which is then saved the same way.
  - `shopifyListing` with `verifyOnly` is the fee check: the store's own photo addresses, and
    eBay's complaints about them dropped, as the extension's. A real one runs `checkCrosslistAllowed`
    with the service role (which is why every read there names the user), hosts each photo on eBay
    from its address (Media API `create_image_from_url`: eBay fetches it, no Trading quota, the
    CDN asked for 1600px), posts it, then counts it (`increment_usage_counter_for`, `054`) and links
    it: the eBay row joins the variant's group, or the two start one keyed by the first id, as
    `joinGroup` would, and the variant's row is written only if it has none (the extension's save
    fills it in, and never writes `link_id`). Counting, linking and saving postage never fail the
    answer once the listing is live; `linked` says whether the link was made.
- **Account deletion.** `ebay-account-deletion` is registered in the eBay developer portal.
  GET answers eBay's challenge with sha256(challenge + `EBAY_DELETION_VERIFICATION_TOKEN` +
  `EBAY_DELETION_ENDPOINT`), so the endpoint secret must match the registered URL exactly.
  A POST is verified against `x-ebay-signature` with eBay's public key (fetched with an app
  token and cached for an hour; a bad signature gets 412), then deletes that eBay user's
  `ebay_tokens`, `linked_accounts` and `listings` rows. It works by eBay user id, so it
  needs no SaleLinx session.

Gotchas:

- **Don't add to `SCOPES` casually.** The refresh request sends the whole list, and eBay
  refuses a refresh asking for a scope the user never consented to, so every existing link
  would fail until the user reconnects. The list already asks for more than is used today,
  for that reason.
- **`EBAY_ENV=sandbox` switches every host at once** (auth, api, apiz) in both functions, in
  `shopify-public`'s sold-out webhook (`ebay/api.ts`) and in `resolve-category`. Sandbox tokens and production tokens are not interchangeable, so a
  project switched between them needs every user to reconnect.

## Shopify (`shopify`, `shopify-public`)

In progress: no seller can connect yet. The extension hides Shopify behind a dev build flag, and
the app has no distribution type. The extension side is in
`../salelinx-app/docs/technical/SHOPIFY.md`, including what's needed before review (Shopify
billing, a page in Shopify's admin, final scopes).

- **The app.** One Shopify app in the Dev Dashboard, embedded, with Shopify's managed install
  (since 2026-11-13; until then not embedded, with the legacy install flow and our own OAuth).
  Shopify asks a store to approve the scopes as it installs, then opens the App URL,
  `https://salelinx.com/embed/shopify` (`app/embed/shopify/route.ts`), framed in the store's
  admin. The scopes are `SCOPES` in `_shared/shopify.ts` and `scopes` in the toml, which must
  match; Shopify asks a linked store about one added later the next time it opens the app. The app's settings are kept in `shopify/shopify.app.toml` (made by
  `shopify app config link`), and `npx @shopify/cli app deploy --path shopify --no-release`
  turns it into a new app version to release in the Dev Dashboard. A deploy replaces every setting
  with the file's, so change the file, never only the dashboard, and re-link first if the
  dashboard was edited.
- **The app's page** (`app/embed/shopify/route.ts`) loads App Bridge and calls
  `shopify-public`'s `/app` with `{ action: 'session' }` and a fresh ID token
  (`shopify.idToken()`, a minute's life) as the bearer. `verifyIdToken` checks it (HS256 with the
  client secret; `exp` and `nbf` with 10 seconds' slack, `aud` the client id, `iss` and `dest` the
  same `myshopify.com` store), and anything wrong is `invalid_session` (401), which the page
  answers with one retry on a new token. The page sends `frame-ancestors` naming the store and
  `admin.shopify.com` (`'none'` without a store), as App Store review checks. It never signs in to
  SaleLinx: a page framed in Shopify's admin can't count on `salelinx.com`'s cookies. It is built
  with Shopify's Polaris web components (`polaris-2.js`, after App Bridge), so it looks like the
  admin. For a store an account holds, `session` also answers that account's eBay connection
  (`ebay: { linked, username, reconnect }`; `reconnect` is a link whose tokens are gone), and
  Connect eBay opens the website's eBay page in a new tab ("eBay" above, with `return` and the
  masked `account`), then checks again when the seller comes back to the tab. Once billing is
  set up, `session` also answers `billing`, for the page's plan section ("Shopify billing"
  below).
- **The app's product list.** For a store an account holds, the page lists its products (Polaris
  `s-table`, 20 a page, newest changes first, cursor pages, a title search), a row per variant
  with its Shopify status, price and stock, and the eBay listing it is linked to. `/app`'s
  `products` reads them with the store's token (`PAGE_PRODUCTS_QUERY` in
  `_shared/shopify-app-page.ts`, 20 variants a product, about 460 points) and finds each variant's
  eBay listing in the account's cloud rows, the way the extension links them
  (`_shared/link-groups.ts`: a `grp_<anchor>` key, whose anchor counts as a member, or an
  old-style partner id). A variant's row id is `shopify_<product>_<variant>`. The search keeps
  only letters, digits, `'` and `-` of each word and asks for `title:<word>*`, so typing can't
  become a filter. Ids go into PostgREST `in` lists only when they match `SAFE_LISTING_ID`, in
  chunks of 100. An eBay address is passed on only when it is a listing page on an eBay site.
  A row not on eBay has List on eBay when the account's eBay is connected: a form on the page
  (title, an eBay category suggested from one plain word for what it is, Shopify's standard
  category, else its product type, else the title, or searched, condition, the category's
  required specifics guessed from the vendor and the variant's options, where eBay takes any
  text but suggests values, those to pick from with Other to type one, price, quantity, and
  postage when there is no setup) whose Check eBay fee must pass before List on eBay unlocks; any
  change locks it again. See "eBay from Shopify" above.
- **Sold out on Shopify** (`inventory_levels/update`, `_shared/shopify-sold-out.ts`). A variant
  with none left ends its linked eBay listing at once, with no browser open: the extension only
  sees the sale on its next Shopify poll (up to 15 minutes, and only while it runs), which leaves
  time for a second buyer on eBay. The toml's `filter = "available:<=0"` has Shopify send only a
  location's count reaching 0 or below. The rules are the extension's takedown
  (`../salelinx-app/docs/technical/LINKING.md` "When a linked listing sells"), for eBay only:
  - Sold out is what the extension's poll reads as Sold: an active product (not a draft,
    archived or unlisted one), stock tracked, none left at any location (`SOLD_OUT_QUERY` reads
    every variant holding the item). The item's id comes from `admin_graphql_api_id`, a string,
    as the plain `inventory_item_id` is a JSON number that loses digits past 2^53.
  - The group is read as `findLinkedMembers` reads it (`groupFilter`), deleted members left out.
    A Restocker count above one anywhere in it leaves everything up (`hasStockLeft`), and only
    eBay members the cloud has as `active` are ended. The plan must include `account_linking`
    (`checkFeatureAllowed` with the service role, which is why its reads name the user).
  - One `GetItem` each (whether it is still live, and an auction), then `EndFixedPriceItem` or
    `EndItem` with `NotAvailable`, and the cloud row goes to `hidden`, as the extension's
    takedown writes it (Deleted in My Listings, still relistable); a Restocker count on it goes to 0
    and off across the group. Unlike the extension's, a listing showing more than one still
    ends: Shopify's count is the group's stock, and List on eBay copies it into the eBay
    quantity, which no Shopify sale counts down.
  - Not covered: Depop and Vinted (they need the seller's tab, so the extension still takes
    them down when its poll sees the sale), the extension's per-device off switch (not in the
    cloud), and a corner notice (the listing just reads Deleted).
  - A failure a retry could fix answers 500, and Shopify sends it again (up to 8 times over 4
    hours). A listing that already ended reads as gone, so a second run ends nothing twice.
    eBay refusing the end, or no eBay or Shopify connection, answers 200.
  - The eBay calls are the `ebay` function's own (`ebay/api.ts`: each user's tokens and the
    Trading API, in a file of their own so `shopify-public` can import them). Deploying
    `shopify-public` doesn't change the `ebay` function.
- **Taking the store's tokens** (rule 2.3.2: before anything else). `session` uses the stored
  tokens while they work and carry every scope, and otherwise swaps the ID token for new ones
  (`exchangeIdToken`, token exchange with `expiring=1`): on the store's first open, after an
  uninstall, when Shopify refuses the stored ones, and after the store approved a new scope (only
  an exchange brings it into a token). The row is keyed by the store (`056_shopify_store_tokens.sql`),
  with `user_id` empty until an account connects it. A store installed again goes back to the
  account its `linked_accounts` row names, as an uninstall deletes the tokens and not the link. It
  answers the store's name, whether an account holds it (`linked`, with that account's email
  masked, `maskEmail`) and otherwise `connectUrl`.
- **Connecting it to an account.** There is no store-address box (Shopify's App Store rule
  2.3.1), so the store comes from Shopify. `connectUrl` is `shopify-public/connect` with a code
  (`connectCode`: base64url JSON of the store's id, address and name and an expiry an hour on,
  HMAC-signed with the client secret behind a prefix). Connect sends the whole tab there, and it
  forwards to the website's `/shopify/connect`. A signed-in seller presses Connect store there,
  or the extension, which watches the Supabase address (it may read `supabase.co`, not
  `salelinx.com`), does it at once when it is signed in. Both call the `shopify` function's
  `claimStore`, which checks the code (`readConnectCode`), refuses a store another account holds
  (`ALREADY_LINKED_ELSEWHERE`) and, as with eBay, writes `linked_accounts` **through the user's
  own client first**, so the one-store-per-account index and the trial triggers decide
  (`ALREADY_TRIALED` / `ALREADY_LINKED_ELSEWHERE`). Only then does the row get the user, and an
  earlier store of theirs loses its tokens, as an unlink would. `linked_accounts.platform_user_id`
  is the numeric store id, and a Shopify row's `listings.platform_user_id` must be too:
  `shop/redact` deletes by it.
- **Approving again.** `account` answers `missingScopes` (`SCOPES` less the stored
  `shopify_tokens.scope`) and `appUrl` (`appAdminUrl`: `https://<store>/admin/apps/<client id>`),
  and a `reauth` error carries `appUrl` too (`ShopifyError.details`, sent beside `error` and
  `code`). The extension's popup opens that page; Shopify shows its approval screen for what is
  new, and the app's page takes a token with it (`../salelinx-app/docs/technical/SHOPIFY.md`
  "When the store must approve again").
- **Tokens.** The app was made after 1 April 2026, so Shopify only issues expiring offline tokens:
  access for 60 minutes, refresh for 90 days, and each refresh returns a new refresh token and
  retires the old one, and a token exchange retires every other refresh token for the store. Two
  at once would leave the row holding a retired token and the seller would have to reconnect. So
  `_shared/shopify-tokens.ts` claims `refreshing_until` (30 seconds) with a conditional update,
  for a refresh (`accessToken`, by user for the `shopify` function and by store for the app's
  page) and an exchange alike: only the call that claims it goes ahead, and the others re-read the
  row until the new token is there (about 4 seconds, then `busy`). A refresh Shopify refuses
  answers `reauth`.
- **Webhooks**, all pointing at `shopify-public` and all in `shopify.app.toml`. `app/uninstalled`
  deletes the store's tokens and keeps the link, so the extension shows Reconnect. It also reads
  the store's plan again (`syncAfterUninstall`): the store's subscription row ends if Shopify no
  longer bills it, or when the Partner API can't be asked.
  `inventory_levels/update` ends a sold-out variant's eBay listing ("Sold out on Shopify" above). It went in the
  toml when the legacy install flow did (Shopify refused app-wide subscriptions with it); stores
  linked before then were also subscribed one by one, so they get it twice, which is harmless.
  The three compliance topics every public app must answer: `shop/redact` (48 hours after an
  uninstall) deletes the store's tokens, link and listings, and the two customer topics have
  nothing to delete, as SaleLinx keeps no data about a store's customers. Read the body raw before
  verifying: the HMAC covers its exact bytes.
- **The old App URL.** A GET to `shopify-public` itself still redirects to `SITE_URL`: it was the
  App URL until 2026-11-13. Supabase serves a function's HTML as plain text on its own domain,
  which is why the app's page is on the website.
- **Unlink** deletes the tokens. The app stays installed in the store until the seller removes it
  in Shopify's admin.
- **Listings** (`listings { cursor? }`) is the store's products for the extension's My Listings:
  up to four pages of 25 a call, each product with up to 8 photos and every variant
  (`variantList`, `variantSummary`: its own id, title such as "M / Black", options, price, stock
  and photo), in Shopify's order, with the cursor to pass back for the next call (null once there
  are no more). Each variant is a row of its own in the extension (the seller's call, 2026-11-12).
  A page reads each product's first variant, about 800 of the store's GraphQL points (Shopify caps
  one query at 1,000, and a Standard store refills 100 a second); the products on it with several
  get the rest from `productVariants` filtered by `product_ids`, 50 a query (`fillVariants`). Before
  each query the call waits for the bucket from `extensions.cost` (`adminGraphql`'s `onCost`), and
  it stops after 15 seconds with the cursor kept at the page it was on, so a page and its variants
  always arrive together. A throttle or failure after the first page ends the call early the same
  way; one on the first page is the call failing. Status is Shopify's own (ACTIVE, DRAFT, ARCHIVED,
  UNLISTED), and `url` is the product in the store's admin; the extension maps the rest
  (`productSummary` in `_shared/shopify.ts`).
- **Errors** are `{ error, code }`: `not_linked` and `reauth` (connect again), `busy` (Shopify
  throttled, or a refresh in flight), `shop_unavailable` (the store's plan lapsed or Shopify
  locked it), `bad_signature` / `expired` / `bad_request` (a redirect that doesn't check out),
  `shopify` (anything else Shopify refused). Each is logged as `user=<uuid> action=<action>
code=<code>` and nothing else.
- **Product changes** for My Listings: `setStatus { productId, status }` (ACTIVE, DRAFT or ARCHIVED,
  through `productUpdate`) answers with the product's status and stock, which the extension maps
  onto its row. Status is the whole product's: Shopify has none per variant.
  `deleteProduct { productId, variantId? }` deletes for good: with a variant named, only that
  variant (`productVariantsBulkDelete`), unless it is the product's last, when the product goes
  (`productDelete`, synchronous); `deleted` answers `variant` or `product`. A variant or product
  already gone counts as deleted, and a variant no longer on the product never deletes the product.
  `productId` and `variantId` are numeric ids (`productGid`, `variantGid` check them);
  Shopify's first `userErrors` message comes back as `shopify` (422), or `not_found` (404) for a
  product that is gone (`refusal`).
- **The editor** (`product`, `updateProduct`, `uploadPhoto`). `product { productId, variantId? }`
  reads one product about one variant (`productDetail`): the one named (`productVariant`, which
  must belong to the product, else `not_found`), or the product's only one. It answers with the
  listing (its `variantList` that one variant), `variant`, `descriptionHtml` (the listing's
  `description` is Shopify's one-line text) and what SaleLinx may change, plus what a crosslist out
  of the store reads: Shopify's own `category` as its path, the `tags`, and the variant's `options`
  ("Size: M"; none for a product with several and none named). Price needs a variant; quantity
  needs its stock tracked at one location; photos need every media item to be a ready image, 50 at
  most, since the photo save replaces the whole set. With one location the stock level stands in
  for the variant's count, and with one variant for the product's `totalInventory`: Shopify updates
  both a moment after a stock change, so a read straight after a save or `takeOneOff` doesn't
  report the old count. `updateProduct { productId, variantId?, changes }`
  checks the changes (`productEdit`), reads the product again, refuses what it doesn't allow with
  `not_editable` (422), then sends title, description (plain text made into paragraphs by
  `textToHtml`), vendor and product type through `productUpdate` (the product's, so every variant
  changes), the variant's price through `productVariantsBulkUpdate`, its quantity through
  `inventorySetQuantities` with
  `changeFromQuantity` (a sale in between makes Shopify refuse) and the photos through
  `productSet` with `files` alone (`photoFiles`: a photo the product has keeps its media id). It
  answers with the product read afterwards. `uploadPhoto { dataUrl }` stages a new photo
  (`stagedUploadsCreate`, then a form POST to Shopify's storage) and answers with the address the
  photo list then carries.
- **The rest of the product page** (2026-11-12: the seller wanted every field Shopify's own page
  has). `product` also answers `fields` (`productFields`, `ProductFields` in `_shared/shopify.ts`):
  the variant's compare-at price, cost, tax, SKU, barcode (the first of `barcodes`; the single
  `barcode` is deprecated), tracking, inventory policy, shipping, weight, country of origin, HS
  code and options, and the product's category (id and path), tags, collections (each marked
  `smart` when it holds the product by its own rules), SEO title and description, and handle.
  `editable` adds `variant` (the variant fields need one) and `tracked` (off when Shopify's
  `trackedEditable.locked`). `updateProduct` takes the same fields (`readFieldsEdit` checks them; a null
  clears one): the product's go with title and the rest through `productUpdate`
  (`productFieldsInput`; `collectionMoves` makes the manual set into `collectionsToJoin` /
  `collectionsToLeave`; a new handle sets `redirectNewHandle`), the variant's with its price
  through `productVariantsBulkUpdate` (`variantFieldsInput`, its inventory item included).
  `categories { search }` searches Shopify's standard categories for the editor's category box,
  `matchCategory` answers the category `createProduct` would find for a source (`findCategory`),
  and `collections` lists the store's manual collections. Not covered: category attributes, which
  need new scopes (`write_metaobjects` and `write_metaobject_definitions`).
- **Sales channels** (2026-11-13, scope `write_publications`). The API puts a product it makes on
  no channel, so it was Active on no page of the store. `createProduct` now puts it on
  `fields.channels`, else the Online Store, a draft too, as Shopify's admin does; `setStatus` to
  ACTIVE puts a product on no channel at all on the Online Store (`onlineStoreIfNowhere`, which
  never fails the call it follows). `product` answers `fields.channels` (the publication ids it is
  on), `updateProduct` takes `channels` as the whole set (`channelMoves`, then
  `publishablePublish` / `publishableUnpublish`), and `channels` lists the store's
  (`publications(catalogType: APP)`, each named by its app; the Online Store is the app handle
  `online_store`, as the catalog's own title is internal). A store linked before has not granted
  the scope, and a query naming a channel field would then fail whole, so each of these checks
  `granted(auth.scope, PUBLISH_SCOPE)` (the stored `shopify_tokens.scope`) first: without it
  `fields.channels` and `channels` answer null, nothing is published, and a `channels` change is
  refused. The store grants it by opening the app from its admin, which links again.
- **Category details** (2026-11-13, scopes `write_metaobjects` and `write_metaobject_definitions`,
  `DETAILS_SCOPES`). Shopify's category metafields: each detail of a category (Fabric, Neckline)
  is the standard product metafield `shopify.<key>` (`list.metaobject_reference`), holding
  entries of a standard metaobject definition, each tied to a taxonomy value.
  `categoryDetails { categoryId }` reads the category's choice attributes with every value and
  its constrained standard metafield templates in one query (about 130 points) and keys each
  attribute by the template of the same name (`categoryDetails()`): the key isn't the
  attribute's name (Color is `color-pattern`), and Pattern has no template, as it lives in the
  colour entries.
  - **Extended attributes.** Some categories have their own copy of a base attribute under
    another name: Handbags' "Bag/Case closure" is "Bag closure", Watches' "Band color", "Case
    color" and "Dial color" are "Color" (314 in taxonomy 2026-10, 15 in Apparel & Accessories).
    The API lists the attribute once, by its base name, while the category's templates carry the
    extended name and key, so a name match missed them: Watches had no colour at all. The link is
    Shopify's taxonomy data, generated into `_shared/_generated/shopify-extended-attributes.ts`
    (`EXTENDED_ATTRIBUTE_BASE`, key to base attribute id) by
    `scripts/build-shopify-extended-attributes.mjs` from the taxonomy release matching the API
    version; run it again when the function moves to a newer one. Each such template follows its
    base attribute, with its values and the template's own name.
  `product` answers `fields.categoryDetails` (key to taxonomy value ids, read
  from the product's `shopify` metafields and their entries, `detailEntries()`); `updateProduct`
  and `createProduct` take the same, each key's whole list. `setCategoryDetails` turns on the
  standard metafield the first time a store uses a detail (`standardMetafieldDefinitionEnable`;
  if Shopify wants the entry type on first, `standardMetaobjectDefinitionEnable` of
  `shopify--<key>` and again) and takes the entry type the metafield's definition names
  (`metaobject_definition_id`), never one guessed from the key, as an extended detail may hold
  another type's entries (`detailDefinition`). It reuses the
  product's entry or the store's entry for that one value, else creates one (`entryFields`: a
  label and `taxonomy_reference`; a colour's `color_taxonomy_reference` with the Solid pattern,
  or Shopify refuses it), keeps entries that aren't one standard value (made by hand), and sets
  the metafield (`metafieldsSet`; an empty list clears it). A key Shopify refuses is reported
  after the rest land. Gated like the sales channels: without the scopes `categoryDetails` and
  `fields.categoryDetails` answer null, and a change is refused.
- **Checking a query before a deploy.** One unknown field fails the whole query and no unit test
  sees it (the product read once asked for `trackedEditable { editable }`, and every read failed
  once deployed). Shopify's docs proxy answers introspection without a token
  (`POST https://shopify.dev/admin-graphql-direct-proxy/2026-10`): validate each query constant
  with graphql-js, and the builders' variables with `getVariableValues`.
- **Linked sales** (`takeOneOff { productId, variantId?, key }`). A listing linked to the
  variant sold on a marketplace, so one comes off its stock (`oneOffPlan`): tracked at one location
  it's set to one less with `changeFromQuantity`, under the `@idempotent` key the extension names
  the sale with, so a retry of that sale can't take a second unit off. A product's only variant
  with untracked stock has the product archived instead; one of several is left alone (`manual`),
  as archiving would take its other variants off sale. Several locations, or no variant named on a
  product with several, are left alone too. It
  answers with what happened (`counted`, `sold`, `archived`, `manual` or `gone`) and the product
  read afterwards.
- **Crosslisting into the store** (`createProduct { product }`). Posts a crosslist itself, so it
  calls `checkCrosslistAllowed` before any Shopify call, as resolve-category and the ebay
  function's `add` do: nothing else on the server gates a Shopify crosslist. The extension still
  counts it afterwards. `newProduct` checks what it sent (title, plain-text description, vendor,
  productType, price, quantity of at least 1, size, tags, https photos, status DRAFT or ACTIVE),
  and `newProductInput` makes one `productSet` call of it: the size as the one value of a Size
  option (Shopify's default Title variant without one), the stock tracked at the store's primary
  location (`location` with no id), the photos fetched by Shopify from where the source keeps them.
  Shopify's Category is one of its standard categories, picked by id, unlike the free-text product
  type: `findCategory` searches `taxonomy.categories` for the product type, then the step above it
  in the source's `categoryPath` (`taxonomySearchTerms`, two searches at most), and
  `pickTaxonomyCategory` takes the closest fit to the source's words ("Coats & Jackets" over
  "Bomber Jackets" and the baby range), or none. A failed search leaves the category out rather
  than failing the create. `fields` carries the rest of the page as the seller set it (as
  `updateProduct` takes it, less tags and options): onto the variant and the product, a
  `categoryId` (or null for none) in place of the match, and no stock at the location when
  tracking is off. It answers like `product`, read after the create.
- **Shopify billing** (`_shared/shopify-billing.ts`, migration `058_shopify_billing.sql`, built
  2026-11-16, not live). Shopify App Pricing, set up in the Partner Dashboard: monthly Starter
  $9.99, Pro $18.99 and Business $31.99, plan handles `starter`, `pro` and `business` (the tier
  ids), a 14-day trial on Starter. The extension side, and the setup steps, are
  `../salelinx-app/docs/technical/SHOPIFY.md` "Billing".
  - **Who pays where.** Stripe for anyone who was a SaleLinx customer before connecting a store;
    Shopify only for a merchant who found SaleLinx in the App Store first. A store's plan is never
    written over a live Stripe plan (`liveStripeRow`: active, trialing or past_due, and not a
    trial past its end), and the extension can't connect a store without a plan, so its users
    are Stripe customers or comps by then.
  - **The row.** One `subscriptions` row per store, keyed by `shopify_shop_id` (the store's
    number, as `shopify_tokens.shop_id`), with no Stripe ids (a CHECK). A row with neither id is a
    comp, and the entitlement rule (all three copies) treats only that period end as a deadline,
    so a Shopify row's `current_period_end` is a renewal date. `status` is `trialing` while
    `trialEndsAt` is ahead (the period end is the trial's), else `active` (the billing cycle's
    end); no subscription ends the row (`canceled`), which is kept. `first_paid_at` is stamped
    the first time it is seen past its trial. Every read stamps `updated_at`, which is also the
    cache. The upsert is on the store, so a store that moves to another account takes its plan.
  - **No webhooks.** App Pricing sends none for subscription changes after 2026-04-28, so the plan
    is read with the Partner API's `activeSubscription(appId, shopId)`
    (`https://partners.shopify.com/<Partner ID>/api/2026-10/graphql.json`,
    `X-Shopify-Access-Token`, 4 requests a second per client): when the app's page opens
    (`session`, cached 5 minutes for a live plan and 15 seconds with none), with `fresh: true` after the welcome link (at most every 5
    seconds a store), when a store is connected (`claimStore` in `shopify`), and on
    `app/uninstalled`. Whether an uninstall cancels the subscription isn't documented, so the
    plan is read then rather than assumed gone.
  - **The hourly sweep** (`POST shopify-public/sync`, `syncDueStores`). An hourly dashboard
    Cron job (`0 * * * *`) POSTs with the `x-shopify-sync-secret` header (`SHOPIFY_SYNC_SECRET`).
    It reads the live Shopify rows again, one `activeSubscription` each, 500 ms apart and at
    most 120 a run: first those whose period end has passed (a trial converting or ending, a
    renewal, a cancellation taking effect; again after 50 minutes), then the least lately read
    (after 6 hours). A throttle or a refused token ends the run early; the next carries on,
    stalest first. Ended rows are left alone: a merchant who picks a plan again comes back
    through the welcome link. It re-reads each plan rather than reading the Partner API's
    `events`, whose filter fields couldn't be checked against a schema, and a read can't miss
    an event. A live Stripe plan is never written over, but a Shopify row whose plan has gone
    is ended even then (`writeFor`).
  - **`session.billing`**, for a connected store once the three secrets are set (null until then,
    and when Shopify can't be asked): `{ plan, doubleBilled, planPageUrl }`. `plan` is the
    account's current plan (`tierId`, `status`, `periodEnd`, `cancelAtPeriodEnd`, and
    `paidThrough`: `stripe`, `shopify` or `comp`), or null. `doubleBilled` is a live Stripe plan
    while Shopify bills the store too. `planPageUrl` is Shopify's plan page,
    `https://admin.shopify.com/store/<store>/charges/<app handle>/pricing_plans`, the handle from
    the session's `currentAppInstallation { app { handle } }`.
  - **The page's plan section.** No plan: Choose a plan, which opens Shopify's plan page in the
    whole tab. A Shopify plan: its trial or renewal date and Manage in Shopify. A Stripe plan:
    "paid on salelinx.com". Double billed: a warning and Manage in Shopify. Each plan's welcome
    link (the app's page) comes back with `plan_handle`, and the page asks again with `fresh`
    every 6 seconds, up to 4 times, until the plan shows. It does the same within 10 minutes of
    Choose a plan (a mark in `sessionStorage`), in case the way back carries no `plan_handle`.
  - **The website.** `/account` shows a Shopify plan as billed through Shopify, and Manage in
    Shopify opens the app's page in the store's admin (`my_shopify_store_domain()` in 058 gives
    the caller their own store's address; `lib/shopify-app.ts`). An account that holds a store
    but has no plan, or an ended one, is offered Choose a plan in Shopify (the same page) in
    place of the free trial and the pricing page. `create-checkout-session` answers 409
    `shopify_billed` for an account with a live Shopify row, and 409 `shopify_store` for one
    that holds a store with no live plan (App Store requirement 1.2.1: a store's merchant pays
    through Shopify); `SubscribeButton` sends both to `/account` rather than to Stripe. A
    seller already paying on Stripe keeps it, as their live row answers first.
  - **The extension.** Its cached plan says who bills it (`billed_by`), and for `shopify` its
    upgrade and Manage links ask the `shopify` function's `planPage` (Shopify's plan page, from
    the store's token and the app's handle), falling back to the app's page in the store's
    admin, then to the salelinx.com page.
  - **Cancelling on account deletion.** `delete-account` and `admin-delete-user` call
    `cancelAccountStorePlans` after the Stripe step: each store the account has a plan row for is
    read, and cancelled (`cancelStorePlan`: `appSubscriptionCancel` with
    `deferCancellation: false` and `prorate: false`, which needs the client's View financials
    permission) only while Shopify still bills it. A failure stops the deletion, as Stripe's
    does. `scripts/delete-user-account.mjs` can't reach the Partner API, so it refuses an account
    with a Shopify plan row.
  - **Order.** The readers (`feature-gate`, `crosslist-gate`, the website and the extension)
    select `*`, so they work before and after 058, whatever is deployed first; a list naming a
    missing column would fail the whole read. Apply 058 before setting the billing secrets, as
    the sync writes the column (until then its errors only leave billing off the app's page).
  - **The Partner API queries aren't checked against a schema**, as Shopify's docs proxy has no
    Partner API. Their fields are from Shopify's reference pages for `activeSubscription` and
    `appSubscriptionCancel`: run them once in the Partner API client's GraphiQL explorer (Dev
    Dashboard) before relying on them.
- **Tests.** `tests/shopify.test.ts` runs the signature checks under vitest, against the worked
  example in Shopify's OAuth docs, plus `productSummary`, `productGid`, `refusal` and the
  editor's checks (`productEdit`, `textToHtml`, `photoFiles`, `samePhotos`, `productDetail`, the
  page's fields with `variantFieldsInput`, `productFieldsInput` and `collectionMoves`),
  the sales channels (`granted`, `salesChannels`, `channelMoves`), the category details
  (`categoryDetails`, `entryValues`, `detailEntries`, `entryFields`), `oneOffPlan`, and the
  crosslist's `newProduct`, `newProductInput`, `taxonomySearchTerms` and `pickTaxonomyCategory`.
  `tests/shopify-billing.test.ts` covers billing's `storePlan`, `liveStripeRow`, `planWrite`,
  `currentPlan`, `paidThrough` and `planPageUrl`, and `tests/shopify-embed-page.test.ts` renders
  the app's page in each locale and checks that its script parses and finds every string it
  reads.

## Excluded from TypeScript checks

`supabase/functions` is in `tsconfig.json`'s `exclude` array. Next.js's type checker can't resolve `https://esm.sh/...` imports, so we just tell it to ignore that folder. **This means TS errors in Edge Functions won't surface until you deploy** - be careful.

If you want type safety locally, open individual function files in VSCode with the Deno extension installed.

## Gotchas

- **Don't JSON-parse the request body before signature verification** - use `req.text()` first, then pass that string to `constructEventAsync` (Stripe) or `wh.verify` (Standard Webhooks). Parsing mutates whitespace and breaks the signature.
- **Deno imports are cached in the deploy** - if you bump a version in the URL and redeploy, it fetches fresh. Small latency on first request after deploy.
- **`Deno.env.get(X)!` is a footgun** - if the secret isn't set, you get a runtime `null` crash. Set all secrets before first deploy.
- **Cold starts are ~300ms** - not blazing fast. Keep logic minimal; push heavy work async.
- **Stripe SDK version must match between web + functions** - both should be on the same major. Currently `17.x`.
- **CORS** - Edge Functions auto-add permissive CORS headers; don't re-add them or you get duplicates.
- **`SEND_EMAIL_HOOK_SECRET` needs the `v1,whsec_` prefix stripped** before passing to `new Webhook(...)` - store the full value including the prefix in the secret, strip at read-time.
- **`email_change_current` goes to the OLD email address** (from `email_data.old_email`), `email_change_new` goes to the new one - use the right field for the recipient.
- **`email_change_new` uses `token_hash_new`**, not `token_hash`, when building the verify URL.
- **A failing hook breaks auth UX** - if `send-auth-email` returns non-200, the user sees "failed to send" on signup / reset. Monitor function logs after every deploy.
- **Never `console.log` personal data** - no email addresses, message bodies, or buyer data in function logs; user UUIDs are the ceiling. Function logs are retained by Supabase outside our control. See `docs/GDPR.md`.
- **Per-user rate limits** (all via `increment_usage_counter`, keyed on the caller's auth.uid): `send-shipping-labels` 15/day, `delete-account` request stage 5/day, `send-install-link` 3/day, `create-checkout-session` 20/day, `create-portal-session` 20/day, account email-change 5/day. Support ticket and reply creation are capped by DB triggers instead (003_support.sql: tickets and replies); `listings` and `linked_accounts` by row-count triggers (006_trial_abuse_guards.sql).
- **Auth emails depend on GoTrue's dashboard limits, not this repo.** Password reset, email verification resend, magic link, and email change all send via the `send-auth-email` hook and are rate limited by Supabase GoTrue (dashboard > Authentication > Rate Limits), which is NOT visible in-repo. The email-change path additionally has an app-level 5/day counter because it emails a user-chosen (attacker-controllable) address, but a stolen token calling GoTrue directly is bounded only by the dashboard limits. Review those limits; the defaults are permissive.


## report-selftest

Stores one admin endpoint self-test run (migration `012_endpoint_selftest.sql`).

The contrast with `report-telemetry` is the point. That function validates the
JWT purely as a spam gate and then discards the identity, because
`endpoint_health` is deliberately anonymous. This one keeps the identity: a run
history with no runner attached is not an audit trail.

That makes its admin check a real security boundary, not a UI nicety. The
extension's `isCurrentUserAdmin()` is a bare `admin_users` lookup on the client
- fine for deciding whether to show a panel section, worthless as authorisation.
So membership is re-checked in the handler with the service role, against the id
from the **verified JWT** (never from the request body), and again inside
`record_selftest_run`.

**Why not `is_admin()`:** it requires AAL2 (migration `003_support.sql`),
which means a TOTP challenge. The extension has no MFA flow and cannot mint an
aal2 session, so gating on it would make the function permanently uncallable.
The compensating control is that this function is write-only - it exposes no
read path and no destructive action, so a non-MFA admin session cannot use it to
reach admin data. The read side (`admin_selftest_runs()`,
`admin_selftest_results()`) still requires AAL2.

Payload:

```json
{
  "platform": "vinted",
  "extension_version": "1.4.2",
  "included_throwaway": false,
  "started_at": "2026-08-19T10:00:00Z",
  "finished_at": "2026-08-19T10:04:12Z",
  "results": [
    { "endpoint_key": "vinted:GET /api/v2/users/current",
      "outcome": "ok", "status_code": 200, "duration_ms": 142 }
  ]
}
```

Run counts (`total` / `passed` / `failed` / `skipped`) are derived server-side
from the rows actually stored, never taken from the client - a client-supplied
summary that disagreed with its own results would make the dashboard lie.

Deploy: `supabase functions deploy report-selftest --no-verify-jwt`
