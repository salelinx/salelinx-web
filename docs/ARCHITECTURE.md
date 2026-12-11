# System architecture

High-level map of the whole SaleLinx system. Read this first if you're
new to the project or starting a cross-cutting task.

For deeper dives, each section links to a subordinate doc.

## The product

SaleLinx is a **Chrome extension that automates listing workflows on
Depop and Vinted** - crosslisting, relisting, refreshing, following,
auto-offers, and restocking - **and connects eBay** for crosslisting to and
from eBay and managing eBay listings in My Listings. Users install it from
the Chrome Web Store, sign in, link their Depop / Vinted shop and connect
eBay, and the bot runs actions from their browser. eBay is the exception to
"from their browser": every eBay call goes through the `ebay` Edge Function,
which holds the eBay app secret and each user's OAuth tokens.

The business model is **subscription SaaS** (Free / Starter / Pro /
Business monthly plans) plus per-feature usage caps enforced by the
extension.

## Two repositories, one Supabase project

| Repo                       | Role                                                                                                        | Distributed as                                 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `salelinx-web` (this repo) | Marketing site, auth UI, Stripe billing, user account dashboard, Edge Functions                             | Vercel deploy - web URL                        |
| `salelinx-app`             | Chrome MV3 extension - content scripts, background worker, Depop/Vinted automation, eBay client, linking UX | Webpack-built `dist/` → zip → Chrome Web Store |

**Both point at the same Supabase project** - one user pool, one auth
store, one DB. A user created via the website is the same user the
extension sees, and vice versa.

```
┌──────────────────────────┐     ┌──────────────────────────┐
│  salelinx-web (Vercel) │     │  Extension (Chrome)      │
│  Next.js App Router      │     │  MV3 service worker +    │
│  pricing / account / ... │     │  content scripts         │
└──────────┬───────────────┘     └──────────┬───────────────┘
           │                                │
           │      single Supabase project   │
           │                                │
           ▼                                ▼
     ┌──────────────────────────────────────────────────┐
     │  Postgres + GoTrue (auth) + Edge Functions       │
     │  ↑ schema owned by the website repo (migrations) │
     └──────────────────────────────────────────────────┘
                │                         │
                ▼ (webhook events only)   ▼ (ebay function: OAuth + Trading API)
              Stripe                     eBay
```

## What each repo owns

### Website (`salelinx-web`) owns

- Public marketing pages: the homepage (feature carousel, pricing, FAQ, then the public roadmap, whose cards live in `roadmap_items` and are edited in `/admin/roadmap`)
- Legal pages (`/legal/*`)
- Product content surfaces (`/docs`, `/docs/status`, `/docs/changelog`, `/faq`) and the SEO blog (`/blog`: UK guides in English, plus guides of their own for France and Germany at `/fr/blog` and `/de/blog`, and author pages)
- Standalone `/features`, `/pricing` and `/roadmap` pages (Stripe `cancelUrl` points at `/pricing`)
- Free fee and tax calculators (`/tools`), English-only and fully client-side: nothing typed is sent to us, apart from the item figures in a fee calculator share link when someone opens it. Income never goes in a link
- Email/password auth UI (`/auth/*`) - Supabase Auth does the work
- Account dashboard (`/account`) - current tier, manage subscription
- **Stripe integration** - Checkout session, Customer Portal, webhook (all in `supabase/functions/`)
- Server-rendered tier cards on `/pricing` (reads `tier_limits` from Supabase)
- **Support** - user-facing: a login-gated contact form at `/help/support` (create a ticket, reached from the public `/help` hub) and the ticket history at `/account/tickets` (track + reply). The extension only files + reads.
- **Admin console** (`/admin`) - internal staff tool, a top-level non-localized route subtree with its own shell (escapes the marketing chrome), gated to `admin_users`. First module is support management; built to grow. See `docs/ADMIN.md` for the routing and security model.
- Edge Functions: `stripe-webhook`, `create-checkout-session`, `create-portal-session`, `change-plan`, `send-auth-email`, `send-support-email`, `send-shipping-labels`, `resolve-category`, `admin-change-plan`, `admin-delete-user`, `admin-list-payments`, `delete-account`, `process-referral-rewards`, `get-referral-discount`, `trial-nudge`, `report-telemetry`, `report-selftest`, `ebay`, `ebay-account-deletion`, `release-watch`
- **The eBay server side** - the `ebay` function is the extension's only route to eBay (OAuth link, My Listings poll, edits, crosslisting into eBay) and owns `ebay_tokens`; `ebay-account-deletion` is eBay's required Marketplace Account Deletion endpoint. See `docs/EDGE-FUNCTIONS.md`
- **No Shopify server side.** The extension works with a seller's Shopify store (in progress) through their logged-in Shopify admin tab, as with Depop and Vinted: no app, tokens or functions here. The old Shopify app (its `shopify` and `shopify-public` functions, pages and Shopify billing) was removed on 2026-12-10; see `docs/EDGE-FUNCTIONS.md` "Shopify app removed" and `salelinx-app` `docs/technical/SHOPIFY.md`
- **Referral program** - share links (`/r/CODE`), the account Referrals card, and the reward pipeline (see `docs/REFERRALS.md`)
- **Affiliate program** - partner links (`/p/CODE`) and codes, commission lines written by `stripe-webhook`, and payouts recorded in `/admin/finance/affiliates` (see `docs/AFFILIATES.md`)

### Extension (`salelinx-app`) owns

- Chrome MV3 manifest + service worker
- Depop/Vinted content scripts (scraping, action dispatch)
- The eBay client: the panel also runs on eBay sites, but eBay data never comes from the page. The extension calls the `ebay` Edge Function instead, with no tab, page bridge or task queue involved
- Shop linking flow (OAuth-style handshake to link platform accounts)
- Bot runtime (action queue, delay/backoff, retry, cancellation)
- Per-user feature enforcement (`checkFeature`, `preflightMetered`, `consumeMetered`, `gateBotStart` in `src/entitlements/gate.ts`)
- Extension-facing cloud sync for listings

### Shared contracts (keep in sync - nothing enforces this)

| Contract                                  | Where                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| `TierId` union + `TierConfig` type        | `salelinx-web/lib/types/tiers.ts` ↔ `salelinx-app/src/entitlements/types.ts` |
| `tier_limits.features` / `limits` keys    | JSON keys referenced by both repos (e.g. `auto_offer`, `crosslists_per_month`) |
| Stripe price metadata                     | `tier_id` + `billing_cycle` on each Stripe Price - the webhook maps to `subscriptions.tier_id` |
| Stripe API version `2025-02-24.acacia`    | Pinned in `supabase/functions/*` - bump all or none                       |

## Database tables and who writes to them

All in the shared Supabase project. Migrations live in this repo
(`supabase/migrations/`); the extension no longer owns schema.

| Table                    | Read by            | Written by                                    | Purpose                                                                 |
| ------------------------ | ------------------ | --------------------------------------------- | ----------------------------------------------------------------------- |
| `auth.users`             | both               | Supabase Auth (email/password, magic link)    | User identity                                                           |
| `tier_limits`            | both               | SQL migrations + admin console RPCs           | Tier definitions - features (bool) and limits (numeric caps)            |
| `subscriptions`          | both               | `stripe-webhook` Edge Function (service role) | Per-user billing state - tier, status, period end, cancel_at_period_end |
| `usage_counters`         | both               | `increment_usage_counter` RPC (extension)     | Per-user/feature/period counters - monthly or daily buckets             |
| `listings`               | extension only     | extension                                     | Cached listing state for crosslist / relist / refresh; `platform` is `depop`, `vinted`, `ebay` (`040_ebay.sql`) or `shopify` (`055_shopify.sql`) |
| `linked_accounts`        | extension only     | extension (Depop, Vinted, Shopify); `ebay` function (eBay) | Maps Supabase user → Depop/Vinted shop IDs, the eBay account and the Shopify store     |
| `ebay_tokens`            | `ebay` + `ebay-account-deletion` functions only | `ebay` function (service role)   | Each user's eBay OAuth access and refresh tokens, eBay user ID and site. RLS on with no policies, so no client role can read it (`040_ebay.sql`) |
| `shopify_tokens`         | nothing            | nothing (the removed Shopify app's functions wrote it) | Left over from the Shopify app removed on 2026-12-10: each store's Admin API tokens. RLS on with no policies (`055_shopify.sql`, `056_shopify_store_tokens.sql`). A later migration drops it |
| `platform_credentials`   | extension only     | extension (encrypted)                         | Encrypted platform session tokens                                       |
| `user_settings`          | extension only     | extension (read-merge upserts)                | Per-user bot timing preferences (`delay`, `max_count`) plus a `preferences` JSONB bag: `platforms` (marketplace preference, now including eBay), `ebayPostage` (the eBay crosslist postage set-up, item postcode included) and `presets`, shaped `{ follow \| refresh \| relist \| autoAccept: { presets: [...], updatedAt: <ms> } }`. Presets are user-named settings snapshots; the cloud copy is gated on the `preset_sync` feature (migration 022: trial, Starter, Pro, Business), saving stays local without it. No schema change was needed |
| `support_tickets`        | both               | both (web + extension)                        | Support tickets - bug / feature / feedback, status, diagnostics         |
| `support_ticket_replies` | both               | both (web users + web admins)                 | Ticket conversation thread; `is_admin` flag stamped server-side         |
| `admin_users`            | both               | SQL/dashboard only                            | Support-admin membership; backs `is_admin()` RLS helper                 |
| `referral_codes`         | both               | `get_or_create_referral_code()` RPC (web + extension) | One share code per user (/r/CODE links); see `docs/REFERRALS.md`  |
| `referrals`              | both (extension reads own rows for its Referrals tab) | RPCs + `stripe-webhook` + reward function | Referral lifecycle: pending -> converted -> rewarded/void   |
| `user_storage`           | both               | extension + storage triggers (`apply_storage_delta`) | Per-user cloud image storage usage, capped per tier              |
| `release_notes`          | extension only     | SQL/dashboard only                            | Release notes shown in the extension's update banner                    |
| `device_sessions`        | both               | `claim_device_session` RPC (extension heartbeat) | Concurrent-device cap; admin roster liveness. 30-day self-pruning    |
| `announcements`          | web admin console; extension through `active_announcements()` | `admin_*_announcement` RPCs (`/admin/announcements`, and `/admin/reviews` for rating requests, kind `rating`) | Messages shown in the extension, each with its own look, places (banner, popup, launcher card), how often, priority, audience (plan, marketplace, version, language, panel tab) and schedule; see `docs/ADMIN.md` "Announcements" |
| `announcement_recipients` | web admin console (admin-only read) | `admin_save_announcement` | The specific users a targeted announcement is for; cascades with the announcement and with the user's account |
| `announcement_signal`    | extension (Realtime) | triggers on `announcements` and `announcement_recipients` | One-row counter in the Realtime publication; the extension refetches announcements when it changes |
| `review_responses`       | web admin console (admin-only read: `/admin/reviews`, the user drawer) | extension through `submit_review()` | Answers to rating requests (announcements of kind `rating`, 070): stars 1 to 5, optional comment, version, language. One per user per request; cascades with the user and the request; pruned at 24 months |

See `docs/ENTITLEMENTS.md` for the entitlement model (features, limits,
quotas, grandfathering via `tier_version`).

## End-to-end user journey

```
1. User lands on the website → /pricing
2. Clicks Subscribe on Pro → /auth/signup (if not signed in)
   Supabase sends verification email → user verifies
3. Clicks Subscribe again → SubscribeButton calls
   create-checkout-session Edge Function → redirect to Stripe Checkout
4. User pays (test card 4242...) → Stripe fires checkout.session.completed
5. stripe-webhook Edge Function inserts subscriptions row with tier_id=pro
6. User redirected to /account?checkout=success&session_id=..., which forwards to /account/started (trial or thank-you page; the session id dedupes the ad-conversion event)
7. User installs Chrome extension from Web Store
8. Extension boots, asks user to sign in → reuses existing Supabase session
9. Extension links Depop/Vinted shop (writes to linked_accounts)
   eBay connects through eBay's consent page instead: the ebay Edge
   Function swaps the code for tokens (ebay_tokens) and writes
   linked_accounts itself
10. User hits Crosslist → extension calls increment_usage_counter RPC
    → checks count against tier_limits.limits.crosslists_per_month
    → allows or blocks (crosslists into or out of eBay count the same)
11. User clicks Manage subscription on /account
    → create-portal-session Edge Function → Stripe Customer Portal
    → cancel/upgrade → webhook updates subscriptions row
```

## Entitlement enforcement - who decides what

**The extension is the enforcement point.** The website displays the
tier a user is on but doesn't block actions. Bot actions happen in
the browser, so the extension is the only place that can block them.

Flow per-action in the extension:

1. Look up the current user's `subscriptions.tier_id` (cached, refreshed periodically)
2. Look up the matching `tier_limits` row by `(tier_id, tier_version)`
3. For a **boolean feature** (e.g. `restocker`), check `features[key] === true`
4. For a **metered limit** (e.g. `crosslists_per_month`), call `increment_usage_counter` RPC and compare the returned count against `limits[key]`
5. Allow or return a gated reason (`feature_disabled`, `limit_exceeded`, etc.)

The website can look up the same data (it uses `tier_limits` to render
the pricing grid and `subscriptions` + `usage_counters` on `/account`),
but it never gates anything - there's nothing to gate.

## Billing architecture

Pre-Stripe-UI-free-by-design: we don't build card fields. All payment
UI is Stripe-hosted (Checkout + Customer Portal).

```
/pricing
  ▼ SubscribeButton POST
create-checkout-session (Edge Function, verifies user JWT in-handler)
  ▼
stripe.checkout.sessions.create({ mode: 'subscription',
                                  client_reference_id: user.id })
  ▼ redirect user to session.url
Stripe hosts the payment page
  ▼ user pays
Stripe redirects to successUrl + fires checkout.session.completed
  ▼
stripe-webhook (verify_jwt=false, Stripe-Signature verified with whsec_...)
  ▼
supabase.from('subscriptions').upsert({ ... })
```

See `docs/STRIPE.md` + `docs/EDGE-FUNCTIONS.md`.

## Tech stack at a glance

| Concern          | Website                            | Extension                                  |
| ---------------- | ---------------------------------- | ------------------------------------------ |
| Language         | TypeScript strict                  | TypeScript strict                          |
| Framework        | Next.js 16 App Router              | Chrome MV3 + Webpack                       |
| UI               | React 19 + Tailwind 4              | Mostly vanilla DOM + React panels          |
| Tests            | Vitest                             | Vitest                                     |
| Auth client      | `@supabase/ssr`                    | `@supabase/supabase-js`                    |
| Stripe           | Edge Functions only (no Node-side) | None (never calls Stripe)                  |
| Deploy           | Vercel (`main` → prod, after the deploy's Approve) | Chrome Web Store (manual upload of `dist/`)|

## Deployment targets

- **Website** - Vercel. dev.salelinx.com updates on each merge into `dev`; salelinx.com is published by the deploy workflow after a release's Approve, once the database is updated. Env vars set in Vercel dashboard.
- **Edge Functions** - deployed by the deploy workflow: to `salelinx-dev` on a merge into `dev`, to the live project after a release is approved. Secrets set via `supabase secrets set`.
- **Migrations** - applied by the same workflow (`supabase db push`), dev first, live after the Approve. Never by hand. Source of truth: `salelinx-web/supabase/migrations/` (this repo). See `docs/ENVIRONMENTS.md`.
- **Extension** - `npm run build` in the extension repo → zip `dist/` → upload to Chrome Web Store developer dashboard. Users get the new version via Chrome's auto-update.

## Environments

Right now: **one Supabase project, one Stripe account (in Test mode)**.
When going live, the moves are:

1. Switch Stripe to Live mode, create live-mode Products + Prices, get a live `sk_live_...`
2. Create a new Stripe webhook destination pointing at the same Edge Function URL
3. Update Edge Function secrets: `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
4. Update `.env.local` (and Vercel env): swap `NEXT_PUBLIC_STRIPE_PRICE_*` to the live price IDs
5. No DB migration needed - same Supabase project serves both modes (Stripe events are segmented by mode)

A separate staging Supabase project would be nicer but costs more; we haven't
split yet.

**Backups:** Supabase's daily backups, plus a nightly encrypted copy of the
database and Storage buckets with another provider
(`.github/workflows/backup.yml`). Setup, restore runbook and drills are in
`docs/BACKUPS.md`.

## Related docs

- `docs/OVERVIEW.md` - web-repo stack, folder layout, env vars
- `docs/AUTH.md` - signup / login / reset flows
- `docs/ENTITLEMENTS.md` - tier system, gating rules, period keys, grandfathering
- `docs/STRIPE.md` - billing flow, webhook events, test cards
- `docs/EDGE-FUNCTIONS.md` - Deno functions, deploy, secrets, gotchas
- `docs/BACKUPS.md` - backups, restore runbook, drills
- `../salelinx-app/docs/ARCHITECTURE.md` - deep dive on the extension itself (content scripts, bot runtime, linking flow)
