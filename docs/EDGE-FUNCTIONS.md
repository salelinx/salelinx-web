# Edge Functions

Twelve Supabase Edge Functions live in `supabase/functions/`. They run on Supabase's Deno runtime, **not** Next.js / Vercel / Node.

## Why Edge Functions, not Next.js route handlers?

- **`stripe-webhook`** - lives next to Supabase so it has direct service-role access to the DB without exposing it to Vercel env. Also simpler to lock down (`verify_jwt = false`).
- **`create-checkout-session` / `create-portal-session`** - could live in Next.js, but keeping all Stripe-adjacent code in one place is easier to reason about. Single deploy target, single set of secrets.
- **`send-auth-email`** - must be reachable from Supabase Auth's Send Email Hook; an Edge Function URL is the natural fit.
- **`send-support-email`** - target of two Supabase Database Webhooks (insert on `support_tickets`, insert on `support_ticket_replies`). Needs service-role read on `auth.users` and write back to `support_tickets.notification_message_id`, so Supabase is the natural home.
- **`send-shipping-labels`** - called by the Chrome extension to email a merged shipping-label PDF via Resend. Lives here (not in the extension) because Edge Function deploys are co-located with everything else Supabase-adjacent, and the extension only needs the function URL. The tier gate (`features.shipping_label_email`) exempts `admin_users` members: the extension forces every feature on for admins with no tier preview set, so without the exemption the button showed unlocked and the send came back 403. The daily cap still applies to admins.
- **`admin-change-plan`** - the admin console's real Stripe plan change (swap the price on a customer's live subscription). Needs `STRIPE_SECRET_KEY` and the service role (admin gate + audit write), so it lives with the other Stripe-adjacent functions.
- **`admin-delete-user`** - the admin console's account deletion (the GDPR erasure runbook: storage, Stripe customer, Google Play renewal, auth user). Needs the service role, `STRIPE_SECRET_KEY` and `GOOGLE_PLAY_SERVICE_ACCOUNT`; same home as the script it mirrors (`scripts/delete-user-account.mjs`).
- **`admin-list-payments`** - the "Latest payments" card on the admin overview. Read-only: lists Stripe's paid invoices (skipping zero-value trial openings, re-sorted by when they were paid, refunds read from the expanded charge) and maps each Stripe customer to our account through `subscriptions.stripe_customer_id`. It reads Stripe because the database keeps only each customer's first payment (`first_paid_at`). App Store and Google Play payments are merged in from `store_payments`. Needs `STRIPE_SECRET_KEY` and the service role (admin gate + customer lookup).
- **`admin-finance-stats`** - the numbers on `/admin/finance`. Read-only: reads Stripe's balance transactions (settled money in GBP, fees and refunds), active, trialing, past-due and cancelled subscriptions (active ones with their last invoice's settled amount expanded), plus `first_paid_at`, comp rows and App Store and Google Play payments (`store_payments`) from the database. Needs `STRIPE_SECRET_KEY` and the service role (admin gate). See `docs/ADMIN.md` "Finance".
- **`admin-cancellation-stats`** - the lists on `/admin/finance/cancellations`. Read-only: reads every Stripe subscription (customer expanded) and paid invoices (charge balance transaction expanded), and returns those that ended or are set to cancel with their `cancellation_details` reason and comment, plus finished trials; owners come from `subscriptions.stripe_customer_id`. Never logs a comment, and drops it for a deleted customer. Needs `STRIPE_SECRET_KEY` and the service role (admin gate). See `docs/ADMIN.md` "Cancellations".
- **`admin-system-status`** - the server and email figures on `/admin/system`. Read-only: CPU and memory from Supabase's metrics endpoint (needs the service role key) and emails sent from Resend's quota headers (needs a Resend key), neither of which Vercel holds. See `docs/ADMIN.md` "System".
- **`admin-affiliates`** - the two writes on `/admin/finance/affiliates` that need Stripe: `create` adds an affiliate (the row, then a Stripe promotion code for their code on the shared `affiliate-20-first-month` coupon, which it creates on first use; undoes the row if Stripe refuses) and `setActive` switches the promotion code and the row on or off. Logs ids only, never a partner's name or email. Needs `STRIPE_SECRET_KEY` and the service role (admin gate + audit write). Everything else on that page is `admin_*` RPCs from migration 074. See `docs/AFFILIATES.md`.
- **`marketing-sync`** - daily snapshot of every video's views, likes, comments and shares (plus reach, saves, watch time and subscribers gained where the platform gives them), its length and caption, each account's followers, and an hourly row for every video under 8 days old, on SaleLinx's YouTube, Instagram, TikTok and Facebook. Deploy it only after `054_social_tags.sql` has run: it writes that migration's `duration_seconds` and `caption` columns. Called by an hourly dashboard Cron job with `x-marketing-cron-secret`, or by an admin's Sync now. Needs `YOUTUBE_API_KEY`, the TikTok and YouTube client credentials (token refresh), `MARKETING_SECRET` and the service role. See `docs/ADMIN.md` "Marketing" and `docs/SOCIAL.md`.
- **`marketing-oauth`** - connects our YouTube, Instagram, TikTok or Facebook Page, with the scopes to post: an admin POST returns the login page with a signed state; the platform's redirect back here stores the login and what it was granted, then returns the browser to the admin page it started from (signed into the state; only our site or localhost, under `/admin/marketing`). A YouTube login for any channel but ours is refused, and so is a TikTok posting login for any account but ours. Its URL is the redirect address in the Meta app, both TikTok apps and the Google OAuth client. Instagram goes through the same Facebook login as the Page. TikTok's posting login (`tiktok_business`, TikTok API for Business, migration 060) is a second TikTok row; connecting it also proves the public `social-public` bucket to TikTok so it can fetch videos from there (`_shared/tiktok-business.ts`). Needs the YouTube, Meta (`FACEBOOK_*`), TikTok (`TIKTOK_CLIENT_*`) and TikTok for Business (`TIKTOK_BUSINESS_APP_ID`, `TIKTOK_BUSINESS_SECRET`) app credentials, `MARKETING_SECRET`, `SITE_URL` and the service role.
- **`marketing-publish`** - posts the planner's scheduled videos: YouTube by resumable upload with its own publish time, Instagram as a Reel (optionally a Trial Reel), TikTok publicly through TikTok API for Business (from a public copy in `social-public` that TikTok fetches, deleted once it has it), or to the app's inbox while that login is not connected, Facebook as a Reel on our Page. A 5-minute dashboard Cron job POSTs with `x-marketing-cron-secret`, or an admin's Post now. Only ever does what `social_claim_targets()` hands it, locked so two runs never post the same thing. Needs the service role, `MARKETING_SECRET`, the same client credentials as `marketing-sync` and `TIKTOK_BUSINESS_APP_ID` / `TIKTOK_BUSINESS_SECRET`. See `docs/SOCIAL.md`.
- **`delete-account`** - self-serve account deletion from `/account` (Danger zone). Two stages: `request` emails the account address a confirmation link (Resend, HMAC-signed token, 60-minute expiry, signed with `DELETE_ACCOUNT_TOKEN_SECRET`); `confirm` (from `/account/delete-confirm`) verifies the token was minted for the caller and then runs the same erasure steps as `admin-delete-user`. Refuses admins (their audit-log FKs would break) and writes no audit entry (the actor would not survive their own deletion).
- **`send-install-link`** - emails the caller's own address the Chrome Web Store link, with the App Store and Google Play links under it. `/get-started` calls it once per browser session on a touch device that is neither iOS nor Android (those get the App Store or Google Play button instead), and again from its Send it again button. A service email, so not gated on the marketing choice. Rate limited to 3/day per caller.
- **`resolve-category`** - resolves categories between Depop, Vinted and eBay for the extension's crosslister (`toEbay` asks eBay's Taxonomy API for suggestions for the listing wording; `fromEbay` reads an eBay category path as a Depop type and Vinted catalog). **Wired up and live**: the extension calls it from `src/features/crosslist/category-resolve-client.ts` with no local fallback, so the entitlement half of the intent is realized: this is now the crosslist check a user cannot patch around. The anti-scraping half is not: the extension still *ships* its copies in `src/data/category-maps-*.ts`, they just have no runtime caller. See "Wiring up resolve-category" below for what's left.
- **`change-plan`** - the self-serve counterpart to `admin-change-plan`. A trialing user is already a live Stripe subscription, so `create-checkout-session` refuses them with 409 and the trial cap had no release valve: someone who burned their 50 crosslists on day 3 sat at 50 until day 14 or churned. This ends the trial (`trial_end: "now"`) and optionally swaps the price, in one Stripe call. **It charges the card immediately** - the caller must confirm with the user first, and ending a trial needs `waiver: true` (see `docs/STRIPE.md` "Refund waiver"). Deliberately up-only: downgrades and cancellations stay in the Customer Portal, where Stripe owns the proration and refund wording. Sends `payment_behavior: "error_if_incomplete"`, so a declined card returns 402 `stripe_update_failed` and Stripe applies nothing; without it Stripe would apply the change and leave the subscription `past_due`, handing out the tier unpaid. Never writes `tier_id`/`status`; `stripe-webhook` syncs the row. Rate limited to 10/day per caller.
- **`process-referral-rewards`** - grants referral rewards (Stripe balance credits) on a daily schedule. Needs `STRIPE_SECRET_KEY` and the service role; invoked by a dashboard Cron job, never by browsers. See `docs/REFERRALS.md`.
- **`ebay`** - the extension's only route to eBay. It has to be server-side: every token exchange and refresh needs the app's client secret, which cannot ship in a .crx, and each user's refresh token is a long-lived credential for their eBay account. Holds both. See "eBay" below.
- **`ebay-account-deletion`** - eBay will not let a production keyset make calls until it has a public Marketplace Account Deletion endpoint to notify. See "eBay" below.

## The functions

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
| `admin-system-status`     | false*       | Admin System page reads the server's CPU and memory from Supabase and emails sent from Resend; auth by `getUser()` + AAL2 + `admin_users` membership |
| `admin-affiliates`        | false*       | Admin affiliates page adds an affiliate (with its Stripe promotion code) or switches one on or off; auth by `getUser()` + AAL2 + `admin_users` membership |
| `marketing-sync`          | false        | Hourly Cron job POSTs with `x-marketing-cron-secret`, or an admin's Sync now (`getUser()` + AAL2 + `admin_users`) |
| `marketing-publish`       | false        | 5-minute Cron job POSTs with `x-marketing-cron-secret`, or an admin's Post now (`getUser()` + AAL2 + `admin_users`) |
| `marketing-oauth`         | false        | Admin POST (`getUser()` + AAL2 + `admin_users`) starts a login; the platform's GET redirect back is checked by the signed state |
| `delete-account`          | false*       | User deletes their own account: emails a signed confirm link and erases on confirm; auth by `getUser()`  |
| `send-install-link`       | false*       | Touch signup on `/get-started` (not iOS or Android) emails themselves the install link; auth by `getUser()`, own address only |
| `change-plan`             | false*       | Trialing user ends their trial early and/or moves up a tier; auth by `getUser()`, own subscription only |
| `resolve-category`        | false*       | Extension POSTs category lookups on every crosslist, eBay directions included; auth by `getUser(jwt)` + crosslist tier gate + monthly cap |
| `get-referral-discount`   | false        | Public on purpose: returns the referee coupon's terms (percent/amount, duration), never the coupon id     |
| `process-referral-rewards` | false       | Daily Cron job POSTs here; gated by the `x-referral-cron-secret` shared-secret header                   |
| `trial-nudge`             | false        | Daily Cron job POSTs here (`x-trial-nudge-secret`) to email signups with no trial (day 1 and day 4; install help instead when `extension_installed()` is false, sent regardless of the marketing answer, 049 and 080) and send one win-back email after a plan or trial ends, with a per-customer one-use 50% first-month promo code; also serves the HMAC-signed unsubscribe link, which sets `trial_nudges.unsubscribed_at` and `marketing_opt_out` in the user's metadata so `/account` shows the emails as off |
| `report-telemetry`        | false*       | Extension POSTs anonymous endpoint, crash and action counters once a day; `getUser(jwt)` is a spam gate only, the identity is discarded |
| `report-selftest`         | false*       | Extension POSTs one admin endpoint self-test run; `getUser(jwt)` identifies the caller, then `admin_users` is re-checked with the service role |
| `ebay`                    | false*       | Extension's only route to eBay: OAuth link, My Listings poll, item read, revise / end / relist, photo upload, crosslist `add` (with a verify-only fee check; a real add runs the crosslist paywall), postage and policies, seller registration (`privileges`), categories, conditions, item specifics, view counts, buyers' Best Offers and the seller's answer (`offers`, `respondOffer`), Send Offers to watchers through the Negotiation API (`offerEligible`, `sendOffer`, which checks the plan's `auto_offer`), orders waiting to be posted, with eBay's final value fee on each (`IncludeFinalValueFee`, for the extension's Analytics), and marking one posted (`orders`, `markShipped`), messages (`conversations`, `sendMessage`, `uploadMessagePhoto`). Tokens live in `ebay_tokens` (service role only); auth by `getUser(jwt)` |
| `ebay-account-deletion`   | false        | eBay Marketplace Account Deletion endpoint: GET answers the challenge, signed POSTs delete that eBay account's tokens, link and listings |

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
supabase functions deploy admin-system-status --no-verify-jwt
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
# Only if RESEND_API_KEY is a sending-only key, which cannot read usage: a full
# access key, for admin-system-status alone.
supabase secrets set RESEND_STATUS_API_KEY=re_...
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
# EBAY_ENV=sandbox switches both eBay functions to the sandbox hosts.
supabase secrets set EBAY_CLIENT_ID=... EBAY_CLIENT_SECRET=... EBAY_RUNAME=... EBAY_RUNAME_STORE=...
# Entered in the portal's Marketplace Account Deletion settings as well.
supabase secrets set EBAY_DELETION_VERIFICATION_TOKEN=<32-80 chars>
supabase secrets set EBAY_DELETION_ENDPOINT='https://<project>.supabase.co/functions/v1/ebay-account-deletion'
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
SELECT * FROM support_tickets WHERE id = ticket_id
  ▼
if record.is_admin = true  (admin reply):
   look up the OWNER's email (ticket.user_id, NOT record.user_id)
   POST to Resend (To: owner, From: SUPPORT_NOTIFY_FROM, Reply-To: SUPPORT_NOTIFY_NOREPLY)
   presented as "SaleLinx Support"; NOT threaded (owner never saw the staff thread)
   if record.auto_close and ticket.auto_close_at: adds "we'll close this ticket
   if we don't hear back within 48 hours" (docs/SUPPORT.md "Auto-close countdown")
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
`trading.test.ts` under Deno; the tokens and the calls themselves in `api.ts`). The extension
side is in
`../salelinx-app/docs/technical/EBAY.md`.

- **Linking.** `consentUrl` returns eBay's consent page (with `prompt=login`, so eBay always asks
  which account: its sign-in runs on ebay.com, whose session is separate from ebay.co.uk's, and
  without it the old account linked again); the extension opens it in a popup
  and catches the redirect to `https://<extension-id>.chromiumapp.org/ebay`; `link` swaps the
  code for tokens. eBay only redirects to a RuName's accept URL, and each accept URL names
  one extension id, so `link` uses `EBAY_RUNAME_STORE` when the caller sends the Chrome Web
  Store id and `EBAY_RUNAME` for anything else. It writes `linked_accounts` **through the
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
- **`EBAY_ENV=sandbox` switches every host at once** (auth, api, apiz) in both functions and
  in `resolve-category`. Sandbox tokens and production tokens are not interchangeable, so a
  project switched between them needs every user to reconnect.

## Shopify app removed

Until 2026-12-10 SaleLinx had a Shopify App Store app, and this repo held its server side: an
OAuth install keeping each store's tokens in `shopify_tokens`; the `shopify` function (the
extension's route to the store) and `shopify-public` (the app's page in a store's admin, its
Connect address, the webhooks and an hourly plan sweep); the app's pages (`app/embed/shopify`,
`/shopify/connect`); the website's eBay page (`/ebay/connect`) and the `ebay-web` function behind
it, which only that app page opened; "list on eBay from Shopify" in the `ebay` function
(`shopifyItem`, `shopifyListing` and the `client: 'web'` RuName); and Shopify App Pricing billing
(the account page, checkout's 409 `shopify_billed` and `shopify_store`, and account deletion
cancelling the Shopify plan). Shopify's App Store turned the app down on 2026-12-01: it takes no
app that connects a store to an outside marketplace. So all of that code is deleted; it is in git
history before 2026-12-10.

The extension now works with Shopify through the seller's own logged-in Shopify admin tab, as it
does with Depop and Vinted: no app, keys, tokens, server functions or Shopify billing. Shopify
sellers pay through Stripe like everyone else. See `../salelinx-app/docs/technical/SHOPIFY.md`.

What stays: `'shopify'` in the `listings` and `linked_accounts` platform CHECKs (the extension
writes those rows) and the CSV import's Shopify format, which has nothing to do with the app. The
database objects the app used stay until a later migration drops them (live database: ask
first), after the functions are deleted: `shopify_tokens`, `subscriptions.shopify_shop_id` and its
CHECK, `my_shopify_store_domain()`, the Shopify clause in `redeem_creator_code`, and
`increment_usage_counter_for`. No code reads or writes them now, and the entitlement rule no
longer reads `shopify_shop_id` (`ENTITLEMENTS.md`).

**Manual steps.** Dashboard work the deploy workflow never does (it stops deploying a function
whose folder is gone, but never deletes it):

1. **Uninstall the app from the test store** (`brand-new-0leevxg7`: Shopify admin > Settings >
   Apps) before deleting the functions. Its webhooks go to the live project's `shopify-public`,
   whose `app/uninstalled` handler then deletes the store's tokens from `shopify_tokens`.
2. **Delete the functions** `shopify`, `shopify-public` and `ebay-web`, on the live project and on
   `salelinx-dev` (dashboard > Edge Functions, or
   `supabase functions delete <name> --project-ref <ref>`).
3. **Delete the Cron job** `shopify-billing-sync`, the hourly POST to `shopify-public/sync`. Live
   only: dev never had it (`ENVIRONMENTS.md`).
4. **Delete the secrets** `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET`, `SHOPIFY_PARTNER_ID`,
   `SHOPIFY_PARTNER_TOKEN`, `SHOPIFY_APP_ID`, `SHOPIFY_SYNC_SECRET` and `EBAY_RUNAME_WEB`
   (`supabase secrets unset <names> --project-ref <ref>`), on dev first and then live:
   `scripts/supabase-deploy.sh secrets` fails while live lacks a name dev still has.
   `EBAY_RUNAME_WEB` was only ever set on live. Revoke the Partner API client's token in the Dev
   Dashboard too (Organization settings > Users > Security). The eBay RuName whose accept URL is
   `https://salelinx.com/ebay/connect` is unused now; leave the extension's RuNames alone.
5. **Delete the app** in Shopify's Dev Dashboard once no store has it installed. Leave the App
   Store submission as it is; don't resubmit.
6. **The `ebay` function change** goes out only with its next ordinary deploy, never a deploy just
   for this. The same change touches `_shared/` and `config.toml`, so the merge that carries it
   deploys every function (`functions_to_deploy` answers `ALL`): let it reach the live project
   with an ordinary release.
7. **Later:** the migration that drops the database objects above, once the functions are gone.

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
