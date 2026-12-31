# Admin console

The internal staff console at `/admin`. It is a dedicated, English-only tool, deliberately kept distinct from the marketing site (its own shell, no Header/Footer, dark "console" theme by default, with a light option). It is unlinked from the public site - reachable only by typing the URL - and gated to `admin_users` members. Support tickets were the first module; the console is built to grow.

## Modules

| Module | Route | Status | Notes |
| --- | --- | --- | --- |
| Home (overview) | `/admin` | Live | Summary cards (open/needs-reply tickets, active subscriptions, and every account by the plan it is on now from `admin_list_users`: a tier while a subscription is live, Free for no plan but the extension used since having none, None for no plan and no such use; rule in `lib/admin/account-plan.ts`), the latest successful payments (Stripe and the App Store, via `admin-list-payments`, see "Latest payments" below) and recent audit activity. |
| Alerts | `/admin/alerts` | Live, read-only | Things that need someone to act, one card per check with what to do, and the checks that passed under "All clear". A check that cannot run counts as an alert, never as all clear. The nav entry shows an amber triangle while any check needs attention (on a phone, on More too). First check: the changelog against the Chrome Web Store. See "Alerts" below. |
| System | `/admin/system` | Live, read-only | Whether the site, sign-in, the database, the scheduled jobs and the marketplaces are working, and how full each limit is (Supabase files, database, active users, connections, CPU and memory, the busiest eBay API, Resend emails), fullest first, with what to do from 75%. See "System" below. |
| Finance: Overview | `/admin/finance` | Live | Money (MRR, revenue this month against last, kept after fees, refunds) and customers (paying, trials, new, cancelled, net change, cancellation rate), a 12-month revenue chart and MRR by plan, all in GBP as Stripe settled it, plus App Store sales in their own row. Read via `admin-finance-stats`, see "Finance" below. |
| Finance: Cancellations | `/admin/finance/cancellations` | Live, read-only (plus Remove comment) | Why people leave, as three tabs. Overview: trials that ended unpaid, paying customers who cancelled and failed payments (with the MRR they took), those set to cancel now, endings by month, the reasons picked in the Customer Portal, the next to leave, the uninstall survey and the latest comments; every figure opens its full list. Feedback: every reason and comment from Stripe and the uninstall survey, with filters and CSV. People: every subscription that ended or is set to cancel, with CSV. Read via `admin-cancellation-stats` and `uninstall_feedback` (063), see "Cancellations" below. |
| Finance: Affiliates | `/admin/finance/affiliates` (+ `/[id]`) | Live: add, switch on or off, edit details, record and delete payouts | Partners who share a code or link and earn a share of every payment their customers make. List: owed now, in hold, paid and customers per affiliate. Affiliate page: code and link, Record a payout, every commission line with its status, payouts, details, Statement CSV (customers numbered, never named). Reads and the payout and edit writes are `admin_*` RPCs (migration 074, `is_admin()`), adding and switching need Stripe so go through `admin-affiliates`. See "Affiliates" below and `docs/AFFILIATES.md`. |
| Social: Stats | `/admin/marketing` | Live, read-only (plus Connect / Sync now) | A card per platform (followers, views over 7 and 30 days), the top three videos, what is trending, views gained per day, and every video, the first 50 shown until you press Show all. Each title opens the video's own page (`/admin/marketing/videos/<platform>/<id>`). |
| Social: More stats > Overview | `/admin/marketing/overview` | Live, read-only (plus Connect / Sync now / tags) | Every recent post against our typical one on the same platform at the same age (the index, at 24 hours or 7 days), the period's health (typical post, watched, shares, saves and subscribers per 1,000 views against the period before), each platform's middle post, and every video on SaleLinx's YouTube, Instagram, TikTok and Facebook with its index per platform and its tags; followers and views per day sit with the accounts at the bottom. Each title opens the video's own page (`/admin/marketing/videos/<platform>/<id>`). From snapshots written by `marketing-sync`, see "Marketing" below and `docs/SOCIAL.md` "Stats". |
| Social: Planner | `/admin/marketing/planner` | Live, read/write | Week, month and list calendar of planned posts with drag to reschedule; upload a video, write a shared or per-platform caption, schedule it or post now; `marketing-publish` posts it (YouTube, Instagram, our Facebook Page and, once its posting login is connected with the Planner's TikTok button, TikTok directly; TikTok to the app's inbox until then). See `docs/SOCIAL.md` "Planner". |
| Social: Experiments | `/admin/marketing/experiments` | Live, read-only | Tests that run themselves on our tags, each tag's two most posted options head to head at 24 hours, with a permutation-test verdict. See `docs/SOCIAL.md`. |
| Social: More stats > Totals and the pages after it | `/admin/marketing/insights` (+ `/posts`, `/compare`, `/timing`, `/engagement`, `/growth`, `/lifecycle`) | Live, read-only | The rest of the More stats dropdown, one page per question: the period's totals gained against the one before (Totals), every video with every figure, sortable and as CSV (Posts), posts grouped by platform, length, timing, caption or tag with a permutation-test verdict (Compare), day, slot, hour and posting gap against typical (Timing), rates and the engagement mix (Engagement), followers and views per follower (Growth), and how a first week of views builds up (Lifecycle). Same tables as Stats, read through `lib/social/load.ts`. See `docs/SOCIAL.md` "Stats pages". |
| Search | `/admin/search` | Live, read/write | Every sitemap URL (with its hreflang alternates) and every page Google reports, with clicks, impressions, CTR and average position over 7, 28 or 90 days from the Search Console API. A Searches tab lists the searches the site showed for, each with its top page and a brand tag (salelinx in the search), from two queries (by search, and by search and page) so the totals are Google's own. A Request today tab asks Search Console's URL Inspection API about every sitemap page once a day (cached per page, English first) and lists twelve Google has never visited (about what Google accepts in a day across the whole site), each with a link to its Search Console page, where Request indexing has to be pressed by hand (Google has no API for it), and a button that marks it as requested in `index_requests` (086). The line above the list counts the English pages still to request. A marked page stays off the list for 30 days; pages Google visited but did not add are listed underneath. Sitemap pages Google has never shown sit at zero; Google pages missing from the sitemap are tagged. Read server-side in `app/admin/search/page.tsx` with `GOOGLE_SERVICE_ACCOUNT_JSON` (a service account added as a user on the Search Console property) and `GSC_SITE_URL` (default `sc-domain:salelinx.com`); the page checks `is_admin()` itself because the layout gate renders in parallel with it. |
| Support | `/admin/support` | Live | Triage + reply to tickets (read/write). Send and close in 48h replies and closes the ticket unless the user answers within 48 hours (`docs/SUPPORT.md` "Auto-close countdown"). |
| Users | `/admin/users` | Live, read/write | Roster + per-user detail (dropdown filters for status, tier (the plan the account is on now, Free and None included, the same rule as the Overview plan counts and the Tier column), cancellation, last active, linked, version, country, browser, source and device; signup source column with brand icons and filter with per-source counts, from `signup_source` in user metadata, migration 030; share the short links in `next.config.ts` `SHORT_LINKS` (`/tt`, `/yt`, ...), which redirect with `utm_source` set, rather than raw utm URLs; country column from `country` in auth app metadata, migration 031, set by `proxy.ts` from `x-vercel-ip-country` on signed-in visits; browser column and filter with per-browser counts, parsed from the freshest install's `device_sessions.user_agent`, migration 035; device column (phone, tablet or computer icon) and filter, the device of the first visit that led to signup, from `signup_source.device`, migration 039, blank for accounts created before it and for UK/EEA/Swiss visitors who did not accept cookies; extension signups record source `extension` and device computer, which `components/ExtensionSignupSource.tsx` replaces with a site visit recorded before the signup; subscription + tier, linked marketplace accounts, devices, listings + storage, usage vs caps for a selectable period (all time by default, this period, the usage pages' trailing windows from last 5 minutes to last 72 hours, last 7 / 30 days; caps and percent only on the current-period view), ticket count, admin badge; the drawer also shows the panel's theme, animations and language, which the extension saves to `user_settings.preferences.panel`, migration 045, a dash until that account's extension has saved them). See "User observability" below. The detail drawer can edit the user's subscription (tier / version / status) via `admin_set_user_subscription` (audit-logged), change a customer's paid plan in Stripe via the `admin-change-plan` Edge Function (step-up reauth, audit-logged), and delete the account via the `admin-delete-user` Edge Function (step-up reauth, audit-logged, GDPR runbook). |
| Reviews | `/admin/reviews` | Live, read/write | Rating requests: ask specific users (by email) to rate SaleLinx out of five, with an optional comment, in their extension, and read the answers. Each request shows who it went to, how many answered, the average, the count at each star and every answer (person, stars, comment, language, extension version, time), with CSV. Send, close now, delete. A request is an announcement of kind `rating`; answers are `review_responses` (migration `070_review_requests.sql`). Internal only. Each user's ratings also show in the user drawer. See "Reviews" below. |
| Reports | `/admin/reports` | Live, read-only | Failed tasks users reported with the Report button on the extension's failed-task card, grouped by task and error (ids of 5+ digits ignored), most reported first, with how many users. Click a group for each report: the user, extension version, time and details. Last 2000 reports; `task_reports` (migration `076_task_reports.sql`) keeps 90 days. |
| Configuration: Tier limits | `/admin/tiers` | Live, read/write | Edit the numeric caps in `tier_limits.limits` for active tier versions (jsonb_set via RPC). |
| Configuration: Feature flags | `/admin/flags` | Live, read/write | Toggle the boolean gates in `tier_limits.features` for active tier versions. |
| Configuration: Roadmap | `/admin/roadmap` | Live, read/write | Edit the public roadmap shown on `/roadmap` and at the bottom of the homepage (`roadmap_items`, migrations `032_roadmap_items.sql` + `033_roadmap_sync_main.sql`): create, copy, edit, hide, archive, delete, reorder within a column, move between Exploring / Building / Shipped. English copy required, other locales optional. See "Roadmap" below. |
| Configuration: Announcements | `/admin/announcements` | Live, read/write | Messages shown in users' SaleLinx extension (`announcements`, migrations `064_announcements.sql` and `065_announcement_login_place.sql`), about anything. Each picks its look (colour, icon or emoji, image), where it shows (any of banner, popup, launcher card and the login screen, the only place people signed out see), how often, a priority, up to two allowlisted buttons, an audience (plan, marketplace, version range, language, panel tab, or specific users by email) and a start and end, with a live preview. Create, edit, end now, delete. English copy required, French, Spanish and German optional. See "Announcements" below. |
| Extension usage | `/admin/usage` | Live, read-only | Extension feature usage for a selectable period (current period by default; last 5 / 15 / 30 minutes, last 1 / 2 / 12 / 24 / 48 / 72 hours, last 7 / 30 days, all time, or a custom from/to range of UTC hours via `?range=` / `?from=&to=` URL params; the resolver also still accepts day-shaped `?from=YYYY-MM-DD&to=YYYY-MM-DD` for old links, but the picker only offers hours), grouped by user: one collapsible card per user whose body lists the FULL feature roster (`lib/admin/extension-features.ts`) with counts, zero included. On the current-period view the five tier-metered verbs (crosslist, relist, refresh, follow, unfollow) also show their `tier_limits` cap and percent (near-limit badge on the collapsed header); range views drop caps/percent because caps are per-period. Day ranges sum day buckets plus every month bucket touched, and monthly counters only exist as month buckets, so a range partially covering a month includes that whole month's count for them. Trailing presets (`?range=` with one of `5m`, `15m`, `30m`, `1h`, `2h`, `12h`, `24h`, `48h`, `72h`) are exact windows ending now, answered from `usage_events` (migration 017; see "Usage events" below), so "last hour" at 15:42 is 14:42 to 15:42. Custom hour ranges (`?from=YYYY-MM-DDTHH&to=YYYY-MM-DDTHH`, UTC) sum the server-derived hour buckets only, which are exact for every counter but exist only from `HOUR_EPOCH` and for `HOUR_RETENTION_DAYS` (60 days) in `lib/admin/period.ts`; a request outside that window is clamped and the header shows a "(clamped)" marker with the reason. See "Hour buckets" below. The rest are uncapped activity counters recorded by the extension (salelinx-app `src/entitlements/usage-tracking.ts`). Users sorted by total actions. |
| Analytics dashboard | `/admin/analytics` | Live, read-only | Landing page for the Analytics sidebar group: a grid of one-glance boxes fixed to the current month (last month as comparison), each linking to the module with the detail. Boxes: Top features (three most used by distinct users, with share of active users, actions, change vs last month), Top users (three most active accounts by total actions, with tier, features touched and top feature; emails resolved for just those ids), Active users (six-month column chart of distinct active users, `components/admin/analytics/ColumnChart.tsx`, with delta vs last month and the prior three-month average), Movers (largest gains and drops in users per feature vs last month, `featureMovers` in `lib/admin/adoption.ts`), Churn watch (paying users with `cancel_at_period_end` set, and paying users with no extension activity for 30+ days judged by `usage_counters.updated_at`; `lib/admin/retention.ts`, tested in `tests/retention.test.ts`), Signup funnel (accounts, linked a shop, ran an action, paying, each as a share of all accounts; links to Funnel), Marketplace health (broken / degraded feature counts from the same `loadHealthRows(24)` the health module uses). The page reads usage rows once via `loadAnalyticsSource` and folds them for every usage-derived box; it is `force-dynamic`. Add a box by loading its data in the page's `Promise.all` and dropping a component into the grid (`components/admin/analytics/AdminAnalyticsDashboard.tsx`). |
| Funnel | `/admin/analytics/funnel` | Live, read-only | How far accounts get from signup to paying: created an account, confirmed their email, installed the extension (any `device_sessions` row or extension counter, `extension_installed()`, 080), linked a shop (now or ever, via `link_history`), used a feature (any extension counter except opens, tabs and prompts, see "Three kinds of usage counter"), started a plan (first Stripe subscription, trial or paid; comps left out), paid (`first_paid_at`, real money only) and still paying. Counted the way standard funnel tools count (Mixpanel's default order, PostHog's sequential funnels, GA4's closed funnels): an account counts at a step only if it did every step before it, and drops out at the first step it skipped. Most steps are yes/no facts without a time, so order within them is not checked (Amplitude's "any order"). Some customers paid without a record of an earlier step (no install or extension use on record), so the Paid tile and an All paid column count every payer, and the Steps box says how many paid outside the steps. Signup window via `?days=30|90|365|all` (90 by default); tiles for signups, paid, running trials not billed yet and the median days from signup to first payment; tables by first-touch source (`?source=` filters the rest of the page), device, signup month and utm campaign. A Before signup box shows totals for the same dates from before anyone has an account, read by `lib/admin/before-signup.ts`: Google search clicks and impressions (Search Console, `GOOGLE_SERVICE_ACCOUNT_JSON`), social video views and followers gained (our own snapshots, as Social > Stats > Totals), website visitors and page views (Vercel Web Analytics query API, `VERCEL_ANALYTICS_*`) and Chrome Web Store installs, uninstalls, listing views and impressions (the store's v2 `queryMetrics` with the same service account, `CWS_PUBLISHER_ID`). Each source without its settings says what to set, and one that fails shows its error without stopping the page. They count views and visits, not people, so they ignore the source filter. One read of `admin_funnel_accounts()` (migration `069_admin_funnel.sql`), folded by `lib/admin/funnel.ts` (tested in `tests/funnel.test.ts`). Admin and deleted accounts are not counted; no emails reach the page. |
| Feature adoption | `/admin/usage/features` | Live, read-only | The per-feature cut of the same extension counters. Three kinds of window: a run of whole months (one / 3 / 6 / all time via `?months=`, anchored by `?to=YYYY-MM`), the same exact trailing presets as the usage pages (`?range=5m` to `72h`, read from `usage_events`), or a custom UTC hour range (`?from=YYYY-MM-DDTHH&to=YYYY-MM-DDTHH`, read from the hour buckets). In every kind each of the 28 roster features shows distinct users, share of a selectable base (`?base=active` users with any extension activity, `paid`, or `all` accounts), change in users against the preceding window of equal length, actions, median actions per user, and a 6-month sparkline of users. A second table splits adoption by plan, greying out cells the plan cannot use (via the counter-to-gate map in `lib/admin/adoption.ts`). The sparkline is per month for month windows and per hour for hour ranges; trailing presets have no per-bucket breakdown, so it is hidden for them. Months before 26 Aug 2026 are flagged as unmeasured for the activity counters. Windows reaching before the hour or event epochs are clamped with a "(clamped)" marker. See "Feature adoption" below. |
| Web usage | `/admin/usage/web` | Live, read-only | Web abuse rate limits for a selectable period (same `?range=` / `?from=&to=` params as Extension usage, including hour resolution) covering checkout / portal sessions, deletion requests, label emails, email changes. On the current-period view counts are measured against the hardcoded per-day cap in the calling code; range views show plain totals (the limits are per-day, so a multi-day sum has no meaningful percent). |
| Endpoint health | `/admin/health` | Live, read-only | Marketplace endpoint health from passive extension telemetry (migration `010_endpoint_health.sql`). One row per Vinted / Depop endpoint the extension calls, with the failure rate over the last 24h against the endpoint's own 7-day baseline. See "Endpoint health telemetry" below. |
| Endpoint self-test | `/admin/health` | Live, read-only | History of admin-triggered endpoint self-test runs (migration `012_endpoint_selftest.sql`). Runs are started in the extension panel, not here. Results under 60 minutes old also feed the feature-status rollup (failures escalate, passes only annotate). See "Endpoint self-test" below. |
| Audit log | `/admin/audit` | Live, read-only | Every admin mutation, newest first; reads `admin_audit_log` directly. |
| Storage | `/admin/storage` | Live, read-only | Per-user cloud storage bytes vs tier cap, from the `user_storage` gauge (migration `004_storage_quota.sql`). |
| eBay quota | `/admin/ebay` | Live, read-only | The app's eBay call limits per API resource, used against limit and when each resets, read live from eBay's Developer Analytics API through the `ebay` function's admin-only `rateLimits` action, called by the server so a browser blocker cannot stop it. |

Finance / Usage / Storage / Audit / Reports are **read-only**: no mutations, no step-up reauth, no `log_admin_action` writes. The exceptions are Remove comment on Finance > Cancellations > Feedback, which clears a comment from the anonymous uninstall survey, and Finance > Affiliates, whose writes (add, switch on or off, edit details, record or delete a payout) are each audit-logged. None of the Affiliates writes moves money or is irreversible (a payout record can be deleted, an affiliate switched back on), so they confirm inline rather than ask for reauth. Support, the two tier edit modules (Tier limits / Feature flags), Roadmap, Announcements, Reviews, and the Users subscription edit mutate data; every mutation lands in the audit log (Support logs client-side via `log_admin_action`, the tier, roadmap, announcement and subscription RPCs log server-side inside the function). Tier and subscription edits are reversible (the audit entry records the old value), so they use a confirm step, not step-up reauth; reauth stays reserved for destructive/irreversible actions (currently: ticket delete, the Stripe plan change below, which bills the customer, account deletion, removing an uninstall survey comment, and deleting a rating request that has answers).

## Routing & layout

`/admin` is a **top-level route subtree** (`app/admin/`), a sibling of `app/[locale]/`, NOT nested under it. This is the load-bearing decision: the marketing `<html>`/`<body>`, Geist fonts, dark theme, `Header`, and `Footer` all live in `app/[locale]/layout.tsx`, and App Router layouts only nest (a child cannot remove a parent's chrome). A top-level sibling owns its own `<html><body>`, so the admin area fully escapes the marketing shell.

Consequences:

- **English-only.** No `[locale]` segment, so the admin UI does not use `next-intl` (there is no `NextIntlClientProvider` in this tree). Strings are plain English constants; dates use `"en-US"`. This is intentional for an internal tool.
- **Hard navigation across the boundary.** Moving between the marketing site and `/admin` is a full page reload (two separate `<html>` roots). The sidebar's "Back to site" link is a plain `<a href>`, not a soft-nav `Link`.
- **Adding a module is cheap:** append an entry to `lib/admin/modules.ts`, add `app/admin/<module>/page.tsx`, add `components/admin/<module>/*`, and (if it needs a privileged read) one migration with an `is_admin()`-gated RPC. No layout/shell changes. Give the entry a `section` (`"Social"` or `"Analytics"`) to file it under a sidebar heading; grouping is by adjacent run, so keep a section's members next to each other in the list. Give it `children` instead of a page of its own to make it a dropdown (Social's Stats and Finance are): it opens itself when one of its pages is current, a click opens or closes it, and the phone More sheet shows the same. Copy an existing module's shell (see "Phones" below) so it works on a phone too.

| Concern | File |
| --- | --- |
| Shell + Layer-2 gate + theme/fonts | `app/admin/layout.tsx` |
| Console styles (forked from globals.css) | `app/admin/admin.css` |
| Sidebar (registry-driven nav, md and up) | `components/admin/AdminSidebar.tsx` |
| Phone tab bar + More sheet (below md) | `components/admin/AdminTabBar.tsx` |
| Module registry | `lib/admin/modules.ts` |
| `/admin` home dashboard | `app/admin/page.tsx` + `components/admin/AdminDashboard.tsx` |
| Support module | `app/admin/support/page.tsx` + `components/admin/support/*` |
| Users module | `app/admin/users/page.tsx` + `components/admin/users/*` |
| Finance pages | Overview `app/admin/finance/page.tsx` + `components/admin/finance/FinanceDashboard.tsx`; Cancellations `app/admin/finance/cancellations/page.tsx` + `components/admin/finance/Cancellations*.tsx`; tiles and boxes shared through `components/admin/finance/FinanceParts.tsx` |
| Cancellations folding (reasons, periods, filters, URL view) | `lib/admin/cancellations.ts` (pure, tested in `tests/cancellations.test.ts`) |
| Affiliates pages | List `app/admin/finance/affiliates/page.tsx` + `components/admin/finance/AffiliatesList.tsx`; one affiliate `app/admin/finance/affiliates/[id]/page.tsx` + `AffiliateDetail.tsx`; server actions `app/admin/finance/affiliates/actions.ts`; Edge Function calls `components/admin/finance/affiliate-api.ts`; money rules and the statement in `lib/admin/affiliates.ts` (pure, tested in `tests/affiliates.test.ts`) |
| Social group (Stats, the More stats dropdown, Planner, Experiments, video pages) | `app/admin/marketing/**` + `components/admin/marketing/*` + `components/admin/social/*` + `components/admin/insights/*` + `lib/social/*`; see `docs/SOCIAL.md` |
| Configuration | One sidebar dropdown (`children` in `lib/admin/modules.ts`: Tier limits, Feature flags, Roadmap, Announcements; it opens on its own on any of the four pages); `app/admin/(configuration)/layout.tsx` adds the same four as a tab bar (`components/admin/ConfigurationTabs.tsx`). A route group, so the URLs below are unchanged. The Subscriptions page was removed: Users filters by plan and its drawer shows and edits the subscription. |
| Tier limits module | `app/admin/(configuration)/tiers/page.tsx` + `components/admin/tiers/*` |
| Feature flags module | `app/admin/(configuration)/flags/page.tsx` + `components/admin/flags/*` |
| Roadmap module | `app/admin/(configuration)/roadmap/page.tsx` + `actions.ts` + `components/admin/roadmap/AdminRoadmap.tsx`; types and footer logic in `lib/roadmap/types.ts` (tested in `tests/roadmap.test.ts`), loaders in `lib/roadmap/data.ts` |
| Announcements module | `app/admin/(configuration)/announcements/page.tsx` + `actions.ts` + `components/admin/announcements/` (`AdminAnnouncements.tsx` the page and list, `AnnouncementEditor.tsx` the editor sheet, `AnnouncementPreview.tsx` the extension preview, `parts.tsx` shared controls); types and pure helpers (button URL allowlist, version checks, audience summary, draft validation) in `lib/announcements/types.ts` (tested in `tests/announcements.test.ts`), loader in `lib/announcements/data.ts` |
| Extension usage module | `app/admin/usage/page.tsx` + `components/admin/usage/AdminUserUsageGroups.tsx` |
| Extension feature roster | `lib/admin/extension-features.ts` (keep in step with salelinx-app usage-tracking.ts) |
| Analytics dashboard | `app/admin/analytics/page.tsx` + `components/admin/analytics/AdminAnalyticsDashboard.tsx` (boxes live in that file until one outgrows it) |
| Funnel | `app/admin/analytics/funnel/page.tsx` + `components/admin/analytics/FunnelDashboard.tsx` + `lib/admin/funnel.ts` |
| Feature adoption module | `app/admin/usage/features/page.tsx` + `components/admin/usage/AdminFeatureAdoption.tsx` (+ `AdoptionPicker.tsx`, `Sparkline.tsx`) |
| Feature adoption math (window, gate map, fold) | `lib/admin/adoption.ts` (pure, tested in `tests/adoption.test.ts`); loader `lib/admin/adoption-data.ts` |
| Web usage module | `app/admin/usage/web/page.tsx` + `components/admin/usage/AdminUsageTable.tsx` (flat table) |
| Usage source split + web caps | `lib/admin/usage-sources.ts` |
| Shared usage loader | `lib/admin/usage-data.ts` |
| Audit log module | `app/admin/audit/page.tsx` + `components/admin/audit/*` |
| Storage module | `app/admin/storage/page.tsx` + `components/admin/storage/*` |
| eBay quota module | `app/admin/ebay/page.tsx` |
| System module | `app/admin/system/page.tsx`; limits and thresholds in `lib/admin/system-limits.ts` (pure, tested in `tests/system-limits.test.ts`), loaders in `lib/admin/system-data.ts` (the eBay quota page uses the same ones) |
| Site, sign-in and database probes | `lib/supabase-probes.ts` (shared with `/api/health/supabase`) |
| Shared needs-reply predicate + open-ticket loader | `lib/admin/needs-reply.ts` (support table, dashboard, nav alert) |
| Support auto-close countdown (hours, badge label) | `lib/admin/auto-close.ts`; the countdown itself is migration `082_support_auto_close.sql` |
| Support nav alert triangle | `components/admin/NeedsReplyProvider.tsx`: a client read, not a layout prop, because the layout stays mounted across soft navigations. Re-checks on navigation and window focus, and after any ticket change. No polling |
| Alerts module | `app/admin/alerts/page.tsx`; the badge count `app/admin/alerts/count/route.ts` |
| Alert checks | rules in `lib/admin/alerts.ts` (pure, tested in `tests/admin-alerts.test.ts`), inputs and the list in `lib/admin/alerts-data.ts` |
| Alerts nav triangle | `components/admin/AlertsProvider.tsx`: a client read of `/admin/alerts/count`, for the same reason as the Support one. Re-checks on navigation and window focus. No polling |
| Warning triangle icon (Support, Alerts) | `components/admin/WarningTriangle.tsx` |
| Per-request memoized gate lookups | `lib/admin/session.ts` (`getAdminUser`, `getIsAal2`) |
| Module loading skeletons | `components/admin/AdminSkeleton.tsx` + `app/admin/**/loading.tsx` |
| Table row windowing | `lib/admin/use-windowed-rows.ts` + `components/admin/AdminTableFooter.tsx` |
| Per-module refresh button | `components/admin/AdminRefreshButton.tsx` |
| Cross-module user drawer | `components/admin/UserDrawerProvider.tsx` (mounted in `app/admin/layout.tsx`) |
| Clickable user email | `components/admin/UserEmailLink.tsx` |
| Usage period keys / cap mapping | `lib/admin/period.ts`, `lib/admin/usage-caps.ts` |
| Byte formatting (Storage module) | `lib/admin/format-bytes.ts` |
| Marketplace profile URLs (Users module) | `lib/admin/platform-links.ts` |
| Relative ages + staleness tone | `lib/admin/relative-time.ts` |
| Hydration-safe clock for relative ages | `lib/admin/use-client-now.ts` |
| Tier grid helpers (ordering, key union) | `lib/admin/tiers.ts` |
| Admin module data shapes | `lib/types/admin.ts` |
| Layer-1 edge gate + locale bypass | `proxy.ts` |
| Admin detection helper | `lib/supabase/admin.ts` (`isAdmin`) |
| Step-up re-auth helper | `lib/admin/reauth.ts` (`requireReauth`, `getReauthKind`) |
| Step-up re-auth modal (shared) | `components/admin/ReauthModal.tsx` |
| MFA challenge page | `app/[locale]/auth/mfa/page.tsx` |
| MFA enforcement in `is_admin()` | migration `003_support.sql` |
| Audit + identity RPCs, audit table, read/write RPCs | migration `009_admin_console.sql` |
| Subscription write RPC | migration `009_admin_console.sql` |
| Users observability widening (linked accounts, devices, listings, storage) | migration `009_admin_console.sql` |

### Theme

Dark by default. Light, Dark or System can be picked in the sidebar footer (the phone More sheet shows the same footer), in `components/admin/AdminThemeToggle.tsx`.

- **Stored in localStorage** (`slx-admin-theme`), never a cookie, so it stays out of the privacy policy's cookie inventory; it is this browser's preference only. System follows the OS, including a change while the page is open.
- **Applied before first paint** by the inline script in `app/admin/layout.tsx` (`ADMIN_THEME_SCRIPT` in `lib/admin/theme.ts`), which sets `data-admin-theme` on `<html>`; `suppressHydrationWarning` on `<html>` covers that attribute. The CSP already allows inline scripts. `admin.css` is dark unless the attribute says `light`, so with nothing saved, or before the script runs, the console is dark.
- **Dark is a palette swap, not `dark:` classes.** The block at the end of `app/admin/admin.css` mirrors the Tailwind palettes the console uses 50<->950 and maps `white` to the card surface, so components keep light-console classes (`bg-white`, `text-zinc-900`) and a pale badge with dark text becomes a deep one with light text. A new module gets both themes for free as long as it sticks to Tailwind colour classes and the `--admin-*` variables. A new colour family (say `rose-*`) needs its mirror added there or it renders light.
- **Charts** use `--admin-chart-*` (grid, axis, faint, column, accent, label, crosshair) and `--viz-1` to `--viz-5` (the categorical slots, with their own dark steps) instead of hex, so SVG fills and strokes follow the theme. Brand colours (platform logos, signup-source icons) stay as they are.

### Phones

The console works on a phone. Below Tailwind's `md` breakpoint (768px):

- **Navigation is a bottom tab bar** (`components/admin/AdminTabBar.tsx`) instead of the sidebar: Overview, Support, Users and Finance, plus More, which opens a sheet with the full module list (the same `AdminNavList` the sidebar renders, so a new registry entry shows up there with no edit). Changing which modules get a tab is the `TABS` list in that file; the active state for both navs comes from `isModuleActive()` in `lib/admin/modules.ts`.
- **The frame is `h-dvh`, and every module root is `flex h-full flex-col`**, never `h-screen`. `100vh` on a phone ignores the browser toolbar and, with the tab bar under `<main>`, would push the bottom of every module off screen. Each module scrolls inside its own body, as on desktop.
- **Module headers are `min-h-12` and `flex-wrap`**, so title and controls stack on a narrow screen and look unchanged on a wide one. Search inputs are `min-w-40 flex-1 sm:w-72 sm:flex-none` (full width on a phone).
- **Filter bars swipe sideways** (`overflow-x-auto whitespace-nowrap`, back to `flex-wrap` from `md`) so a dozen filters do not push the rows below the fold.
- **Support and Users render a card list on phones** and their full tables from `md`. Both are rendered from the same windowed rows, with CSS deciding which shows. Users gets a phone-only Sort dropdown, since its sorting otherwise lives in the table headers. The other tables scroll sideways inside their module.
- **Form fields are 16px on touch screens** (`admin.css`, `pointer: coarse`). Below that iOS Safari zooms into a focused field and stays zoomed. The rule sits outside any cascade layer so it beats the `text-xs` utilities.
- The detail drawers were already `w-full max-w-xl`, so they fill a phone screen; their close buttons are `p-2` for a finger-sized target.

## Security model

Defense in depth, fail-closed (any error or uncertainty denies). Six layers, each independent:

1. **Edge gate (`proxy.ts`).** For `/admin/*` the middleware verifies the JWT locally with `getClaims()` (ES256 signing keys, no network round-trip), then checks `admin_users` membership via the self-read policy. Signed out, not an admin, or any error -> **404**, served by rewriting the request into the `[locale]` tree's `[...rest]` catch-all (locale from the `NEXT_LOCALE` cookie, `en` otherwise) so the visitor sees the site's ordinary not-found page, exactly as for any unknown URL. An admin whose session is still AAL1 -> redirect to `/auth/mfa?next=...`. A non-admin never reaches admin route code.
2. **Layout gate (`app/admin/layout.tsx`).** Re-runs the same checks, fail-closed, so a missed matcher or bypassed middleware still denies: signed out, not an admin, or any error -> `notFound()`; admin at AAL1 -> `redirect("/auth/mfa?next=/admin")` (from `next/navigation`, NOT the localized `@/i18n/navigation`). The layout is a root layout with no not-found boundary above it, so its `notFound()` renders Next's built-in 404 rather than the localized page; it only fires if Layer 1 was bypassed, so that is acceptable.

**Why 404 and not a redirect.** The console is unlinked from the public site and reachable only by typing the URL. A redirect to `/auth/login` or `/account` would confirm that `/admin` exists and is protected; a 404 makes it indistinguishable from a typo. This means an admin who is signed out also sees a 404 on `/admin`: sign in at `/auth/login` first, then return. Nothing about the response (status, body, timing beyond one `admin_users` read) differs between "signed out" and "signed in but not an admin".
3. **RLS is the real boundary.** Both app gates are UX + defense in depth, never the security boundary (Next renders layouts and pages in parallel and layouts do not re-run on every soft-nav). Every read/write of admin data is gated by `public.is_admin()` in Postgres. If both app gates were bypassed, RLS still rejects.
4. **Audit log.** `public.admin_audit_log` records every admin mutation. The only write path is the `log_admin_action(action, target_table, target_id, metadata)` SECURITY DEFINER RPC, which re-checks `is_admin()` and stamps `actor_id = auth.uid()` server-side (the client cannot forge the actor). The table has a SELECT-for-admins policy and no client write policies, so it is append-only and tamper-resistant.
5. **`admin_users` hardening + step-up re-auth.** `admin_users` has no client INSERT/UPDATE/DELETE policies (no self-promotion); admin is granted via the Supabase dashboard only (see below). Destructive actions (ticket delete, Stripe plan change, account deletion) require step-up re-auth via `requireReauth()`: a fresh TOTP code once the admin is enrolled (which also keeps the session at AAL2), or the password as a pre-enrollment fallback.
6. **MFA (AAL2).** `is_admin()` only returns true for AAL2 sessions, so every admin policy, RPC, and Edge Function requires a verified second factor. See the MFA section below.

### Identity lookups

`support_tickets` (and other tables) store `user_id`, not email. The web app never holds the service-role key (Edge Functions only), so identity is resolved by the `admin_user_emails(uuid[])` SECURITY DEFINER RPC, which returns `user_id -> email` for admins and zero rows for everyone else (the `is_admin()` predicate is in its `WHERE`). The support module batches the ticket/reply author ids through it and shows email when resolved, monospace `user_id` as fallback.

### Cross-user read RPCs (migration `009_admin_console.sql`)

The Users / Usage modules need data ACROSS users, but the billing tables are own-row-only under RLS (`subscriptions` and `usage_counters` both gate on `auth.uid() = user_id`) and `auth.users` is not directly readable. A plain `select("*")` as an admin would return only the admin's own rows. So, exactly like `admin_user_emails`, each cross-user read is a SECURITY DEFINER function that **re-checks `public.is_admin()` itself** (in the `WHERE`, or the body for the JSONB one), making non-admins get zero rows / an exception:

- `admin_list_users()` - the roster: `auth.users` LEFT JOINed to `subscriptions` for current tier/status, plus `linked_platforms` and `last_device_seen_at` (migration `009_admin_console.sql`).
- `admin_list_subscriptions()` - every `subscriptions` row (emails resolved separately via `admin_user_emails`).
- `admin_list_usage(period_keys[])` - `usage_counters` rows for the passed period keys. The keys are always generated server-side from a bounded date range (default: the current period; widest: all time since `USAGE_EPOCH` in `lib/admin/period.ts` at day resolution, or the last `HOUR_RETENTION_DAYS` at hour resolution), so the read stays bounded (the table grows ~ users x features x periods; daily rows accumulate one per user per day, hour rows one per user per feature per active hour for 60 days). If the base grows, add pagination / a top-N cap, and consider a from/to variant of the RPC instead of enumerating day or hour keys.
- `admin_list_usage_events(since, until)` - per (user, feature) totals from `usage_events` between two timestamps (window capped at 8 days), for the trailing-window presets on the usage pages and in the users drawer (which keeps only its own user's rows). Same answer shape as `admin_list_usage` so `loadUsageRows` treats the two sources alike.
- `admin_funnel_accounts()` - one row per non-admin account for the Funnel page: signup time, email confirmed, first-touch source / campaign / device, and whether it ever installed the extension, linked a shop, used each counter, started a Stripe subscription, first paid, is in a running trial or is paying now (migration `069_admin_funnel.sql`). No email. `is_admin()` in the `WHERE`.
- `admin_user_detail(user_id, period_keys[])` - a single JSONB bundle for the detail drawer: subscription + usage for the periods + ticket count + the **target** user's `is_admin` flag (display-only; the caller is still gated on being an admin) + the observability keys below.
- `admin_system_usage()` - one JSONB of totals for the System page: database and file bytes, connections, active users, jobs whose last run failed, and failed `pg_net` calls (migration `085_admin_system_usage.sql`). No user data.

All are READ-only and `GRANT EXECUTE ... TO authenticated` (safe because of the in-function `is_admin()` check). The audit module needs no RPC: `admin_audit_log` already has an `is_admin()` SELECT policy, so it reads directly. Tier caps for the usage views come from the public-read `tier_limits` table via `getTierConfigs()`.

### Lists longer than 1,000 rows

The API returns at most 1,000 rows per request and does not say when it stopped
there. A read that grows with the number of users (`admin_list_users`,
`admin_list_usage`, `admin_list_usage_events`, `admin_list_subscriptions`,
`admin_list_storage`, `admin_list_deleted_accounts`, `admin_funnel_accounts`,
`admin_user_emails`, `admin_announcement_recipients`) therefore goes through
`rpcAll()` in `lib/admin/rpc-all.ts`, never a bare `supabase.rpc()`. It reads page
by page in an order you give it, which must be unique per row, and returns either
every row or an error (`tests/rpc-all.test.ts`).

### Hour buckets

Migration `016_usage_hour_buckets.sql` makes `increment_usage_counter` upsert a second row on every call, keyed `YYYY-MM-DDTHH` (UTC) and derived server-side from `now()`, next to the caller-named month or day bucket. This is what lets the usage pages narrow a range below a day: month and day rows are running totals with no record of when within the period an action happened. Things to keep straight:

- **Hour ranges sum hour keys only.** The hour bucket nests inside the day and month buckets, so mixing them counts the same action twice. `hourKeysForRange` never emits a day or month key, and `resolveUsageRange` never mixes resolutions (a `from`/`to` pair of mismatched shapes falls back to the current period).
- **Nothing else reads hour rows.** The extension's usage meters, `/account`, the users drawer, adoption and analytics all select by explicit month or day keys, so the extra rows are invisible to them. Keep it that way: any new consumer that reads `usage_counters` without a key filter must exclude `HOUR_KEY_RE` rows.
- **Hour rows are short-lived and separately capped.** `purge_stale_usage_counters` drops them after 60 days (month/day rows keep 14 months); they are excluded from the 2000-row per-user cap and have their own soft cap of 10000, at which the hour write is skipped rather than raised so the primary counter is never blocked.
- **`HOUR_EPOCH` is the moment 016 went live.** Earlier hours have no rows and would read as 0, so the resolver clamps to it and says so. Update the constant if the migration is applied on a different day than the one recorded.
- **Minutes are not buckets.** Anything finer than an hour is answered from `usage_events`, not from counters; see "Usage events" below.

### Usage events

Migration `017_usage_events.sql` adds `usage_events`: one row per `increment_usage_counter` call (user, feature, the call's delta, server timestamp), written by the function itself in the same call. It exists for the trailing-window presets (last 5 minutes to last 72 hours), which the bucketed counters cannot answer: a bucket says how much, never when. Things to keep straight:

- **Windows are exact and read events only.** `resolveUsageRange` returns `period.window` (`since` / `until` ISO timestamps) with an empty `keys` list, and `loadUsageRows` calls `admin_list_usage_events` instead of `admin_list_usage`. Never combine the two sources for one view.
- **One event per call, not per item.** A bulk refresh of 200 items is a single event with `delta = 200`, so volume tracks feature runs, not list sizes.
- **Short-lived, separately guarded.** Rows are purged after 7 days (hourly `purge_stale_usage_events` cron); per user, at most 2000 events per rolling hour are recorded, after which the event insert is skipped (never raised) so the primary counter is unaffected. The admin RPC refuses windows over 8 days.
- **`EVENTS_EPOCH` is the moment 017 went live** (`lib/admin/period.ts`). The resolver clamps windows to it and to the retention floor, and the header shows "(clamped)" with the reason.
- **It is personal data.** `user_id` plus a timestamp per action: listed in `docs/GDPR.md`, cascades on account deletion, no client policies (only the SECURITY DEFINER functions touch it).

### User observability (migration `009_admin_console.sql`)

The Users module answers "what is this account actually doing", not just "what does it pay". Migration 025 records nothing new: every field below already existed in the schema and was simply never surfaced. No new table, no new RLS policy, no new write path, and both widened functions stay READ-only (so neither writes to `admin_audit_log` - the log records mutations, and a row per drawer open would bury the real entries).

| Surface | Shows | Source table |
| --- | --- | --- |
| Roster: `Linked` column | Which marketplaces are connected (D / V / E badges), filterable per marketplace, "Two or more" (the accounts crosslisting applies to) and "Nothing linked" | `linked_accounts` (001) |
| Roster: `Followers` column | Total followers across the user's linked Depop and Vinted shops, sortable to find the biggest sellers. The extension writes each shop's count at most once a day when it reads the user's own profile; `-` until it has | `linked_accounts.followers` (062) |
| Roster: `Last active` column | The more recent of last sign-in and freshest device heartbeat, sortable, with an activity filter (7 days / 30 days / dormant / never) | `auth.users` + `device_sessions` (015) |
| Drawer: header | Joined, Last sign-in, Last seen, each with a relative age | same |
| Drawer: Linked accounts | Per platform: username, marketplace account ID, linked date, and an "Open shop" link to the live profile | `linked_accounts` |
| Drawer: Devices | Up to 10 installs, freshest first: browser, OS, truncated device ID, last seen | `device_sessions` |
| Drawer: Listings and storage | Total synced listings, a per-platform breakdown by status, last sync, bytes used | `listings` (001), `user_storage` (004) |

Things that are easy to get wrong here:

- **Last sign-in is not liveness.** A refresh token keeps a session alive for weeks, so a daily user can have a months-old `last_sign_in_at`. The device heartbeat (written by `claim_device_session` whenever the extension panel is in use) is the truer signal, which is why the roster column is the max of the two and the drawer shows both separately.
- **A missing device row is ambiguous.** `claim_device_session` prunes rows idle for 30+ days, so "no devices" means either never installed or long dormant. The drawer says so rather than implying the former.
- **Depop and eBay profiles are keyed by username, Vinted by numeric ID.** `linked_accounts` stores both, but `platform_username` is null on older rows (the extension backfills it opportunistically), and a Depop row without one is genuinely not linkable. The eBay id is eBay's Identity API user id, which no eBay page is keyed by, so an eBay row needs its username too. `lib/admin/platform-links.ts` returns null in that case and the UI degrades to plain text instead of a dead link. Vinted runs a domain per market and we do not record which; the UK domain is used and Vinted redirects a member ID to the right market itself. eBay links go to the UK site too (the seller's own site is in `ebay_tokens`, which the console cannot read), which shows any seller's profile.
- **Two clocks on listings.** `listings.last_synced_at` is epoch **milliseconds** written by the extension (`0` is the column default, meaning never synced, not a 1970 date); `cloud_updated_at` is a server-side timestamp. The drawer leads with the server one and shows the extension's beside it, because a large gap between them is itself the diagnosis.
- **`platform_credentials` is deliberately not exposed.** It is encrypted client-side and the console holds no key, so it would be unreadable noise. Whether a platform is connected is already answered by `linked_accounts`.
- **Relative timestamps need a hydration-safe clock.** The tables are Client Components that Next also renders on the server; reading `Date.now()` independently on each side is a hydration mismatch, and reading it in an effect trips the repo's `react-hooks/set-state-in-effect` lint rule. `lib/admin/use-client-now.ts` uses `useSyncExternalStore` (null through hydration, ticking afterwards). Use it for any new relative timestamp rather than reinventing the pattern.

No GDPR change: every category above is already in the `docs/GDPR.md` ROPA with the same lawful basis and retention, and all of it already cascades on account deletion. This widens who inside the company can see it (staff admins, who could already read it via the Supabase dashboard), not what is collected or how long it is kept.

### Tier write RPCs (migration `009_admin_console.sql`)

The Tier limits / Feature flags modules edit `tier_limits`, which is public-read with **no client write policies** (service-role only, see `002_billing_tiers.sql`). The web app never holds the service-role key, so - same pattern again - each write is a SECURITY DEFINER function that re-checks `public.is_admin()` itself:

- `admin_set_tier_limit(tier_id, version, key, value)` - `jsonb_set` one cap in `limits`. `value` is a JSON number or null (unlimited).
- `admin_set_tier_feature(tier_id, version, key, enabled)` - `jsonb_set` one boolean in `features`.

Neither function existed on the live project until `037_sync_live_functions.sql` (the pre-squash file that created them was never run there), so before 037 is applied both editors fail on save with a "function not found" error from PostgREST.

Guardrails built into both functions (not the UI):

- **Active rows only** (`effective_until IS NULL`). Historical versions are grandfathering records and must not be rewritten.
- **Known keys only.** A typo'd key raises instead of silently creating a key nobody reads (gating treats absent keys as "not applicable"/"disabled", so a stray key is invisible corruption). Limits require the key on the target row (absent = "not applicable", shown as `-` and not editable); features require the key on any active row (absent = disabled, so enabling a feature on a tier whose row lacks the key is legitimate and creates it). Introducing a brand-new key stays a deliberate SQL-editor operation (see `docs/ENTITLEMENTS.md`).
- **Audit is server-side.** Each function calls `log_admin_action` itself (`tier.limit_update` / `tier.feature_update`, metadata carries `key`, `old`, `new`), so a mutation can never skip the audit log and every change is reversible from it.

Reads for these modules come from the public-read `tier_limits` table via the same `getTierConfigs()` the pricing page uses. Edits propagate on the existing cache TTLs (pricing page ~60s revalidate, extension ~1h).

### Subscription write RPC (migration `009_admin_console.sql`)

The Users detail drawer's "Edit subscription" form calls `admin_set_user_subscription(user_id, tier_id, tier_version, status)`. `subscriptions` is own-row-read-only under RLS with no client write policies, so - same pattern again - the write is a SECURITY DEFINER function that re-checks `public.is_admin()` itself. It updates the user's current subscription row (the same row tier resolution prefers: newest entitled row, else newest of any status), or inserts a comp row (Stripe ids null) when the user has none - the "bespoke tiers / support comps" path from `docs/ENTITLEMENTS.md`, reachable from the console.

Guardrails built into the function (not the UI):

- **Valid status only.** Must be one of the `subscriptions.status` CHECK values.
- **Known tier only.** The `(tier_id, tier_version)` pair must exist in `tier_limits`; assigning an unconfigured tier would silently resolve to nothing. Historical (grandfathered) versions are allowed.
- **Audit is server-side.** The function calls `log_admin_action` itself (`user.subscription_update`, metadata carries `old`, `new`, and a `stripe_managed` flag), so the change is reversible from the log.

**Stripe caveat** (also shown in the UI): if the target row is Stripe-managed (`stripe_subscription_id` set), the next webhook event for that subscription overwrites `tier_id`/`status` again, and the override never changes what Stripe charges. Overrides are durable only for comp rows or lapsed subscriptions; real plan changes for paying customers use the Stripe plan change below (or the Stripe dashboard).

### Stripe plan change (`admin-change-plan` Edge Function)

The Users drawer's "Change plan" button (shown only for entitled Stripe-managed subscriptions) is the real paid plan change. It cannot be a Postgres RPC because it needs `STRIPE_SECRET_KEY`, which only Edge Functions hold, so the pattern shifts: the function validates the caller's JWT via `getUser()`, then gates on `admin_users` membership via a service-role read (authoritative, RLS-independent), then swaps the price on the customer's live Stripe subscription with `proration_behavior: 'create_prorations'`.

Key properties:

- **Stripe stays the source of truth.** The function never writes `tier_id`/`status` itself; Stripe fires `customer.subscription.updated` and the existing `stripe-webhook` maps the new price's `tier_id` metadata back onto the row (usually within seconds). No sync problem, no override to clobber.
- **Tier -> price mapping is metadata**, the same `tier_id` / `billing_cycle` metadata the webhook reads. No lookup table; tiers without an active monthly Stripe price return `no_price_for_tier`.
- **Step-up reauth.** It bills the customer (immediate prorated charge or credit), so the UI requires `requireReauth()` first, like ticket deletion.
- **Audit is server-side.** The function inserts the `user.stripe_plan_change` entry itself (service role, verified caller as actor; metadata carries old/new tier and price ids, UUIDs only).
- **Errors:** `no_stripe_subscription` (comp row or lapsed - use the entitlement override instead), `already_on_plan`, `no_price_for_tier`, `subscription_canceled`.

See `docs/EDGE-FUNCTIONS.md` for deploy and `docs/STRIPE.md` for the billing flow.

### Marketing (`marketing-sync` and `marketing-oauth` Edge Functions)

The planner, publisher, experiments and deeper stats built on this are in `docs/SOCIAL.md`.

`/admin/marketing` shows SaleLinx's own YouTube, Instagram and TikTok: our accounts, not users', so nothing here is personal data (`042_marketing.sql`). The stats tables are admin-readable under RLS; `marketing_accounts` holds the Instagram and TikTok logins and has no policies, so admins read it through `admin_marketing_accounts()`, which leaves the tokens out.

- **`marketing-sync`** saves one row per video per day (`marketing_video_stats`) and each account's followers (`marketing_account_stats`). An hourly dashboard Cron job (`0 * * * *`, so today's numbers are at most an hour old) calls it with the `x-marketing-cron-secret` header (`MARKETING_SECRET`); **Sync now** calls it with the admin's JWT. A second run in a day overwrites that day.
  - YouTube: public stats through the Data API with `YOUTUBE_API_KEY` for `YOUTUBE_CHANNEL_HANDLE` (default `@salelinx`). About a dozen quota units a sync, against 10,000 a day. The Data API has no share count, so YouTube's Shares column reads n/a.
  - Instagram: the Instagram API through the SaleLinx Facebook Page it is linked to (Meta no longer gives new apps Instagram Login), with the Page's token, which does not expire. Posts with likes and comments, plus views, shares, reach, saves and Reels watch time from each of the newest 100 posts' insights, read five at a time (Facebook's too) so a run stays inside the 150-second limit. See `docs/SOCIAL.md`.
  - TikTok: Display API (`video.list`, `user.info`). The day-long access token is renewed from the year-long refresh token on each run.
  - It also saves each video's length (YouTube, TikTok and Facebook; Instagram gives none) and whole caption on `marketing_videos` (`054_social_tags.sql`), for the automatic tags on Stats.
  - Each platform fails on its own: its error lands in `marketing_accounts.last_error` and shows on its card; a platform never connected is skipped.
- **`marketing-oauth`** is the Connect button's login. A POST with the admin's JWT returns the platform's login page with a state signed by `MARKETING_SECRET` (10 minutes); the platform sends the browser back to this function's URL, which exchanges the code and stores the login, then redirects to `/admin/marketing`. That URL (`https://<project>.supabase.co/functions/v1/marketing-oauth`) is the redirect address registered in the Meta and TikTok apps.
- **Thumbnails** load from each platform's own image CDN, which the site CSP's `img-src` allows (`next.config.ts`); without them every thumbnail is a broken image.
- **Growth** comes from comparing snapshots (`lib/admin/marketing.ts`, tested by `tests/marketing.test.ts`). A video only gets a 7- or 30-day gain once there is a snapshot from before the window, or if it was posted inside it; otherwise its lifetime views would read as this week's. Where some videos have no gain yet, the platform total shows a trailing `+`.
- Secrets: `YOUTUBE_API_KEY`, `YOUTUBE_CHANNEL_HANDLE` (optional), `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET` (the YouTube login, for uploads and YouTube Analytics), `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` (the Meta app's own, for the Page login), `FACEBOOK_LOGIN_CONFIG_ID` and `FACEBOOK_PAGE_ID` (both optional, see `docs/SOCIAL.md`), `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_BUSINESS_APP_ID`, `TIKTOK_BUSINESS_SECRET` (TikTok API for Business, the posting login; `docs/SOCIAL.md` "TikTok"), `MARKETING_SECRET`, and `SITE_URL` (already set for checkout).

### Finance (`admin-finance-stats` Edge Function)

`/admin/finance` loads its numbers client-side from `admin-finance-stats`, behind the same `getUser()` + AAL2 + `admin_users` gate as `admin-list-payments`. Like that card, it reads Stripe because the database keeps only each customer's first payment. Read-only. Every figure carries a hover note saying how it is worked out.

- **All money is in the Stripe account's settlement currency** (GBP), read from balance transactions: what actually landed, with EUR and USD payments already converted at the rate Stripe used. The first version summed only the single currency with the most revenue and dropped the rest, so with customers in three currencies it showed USD and an MRR of zero.
- **Money row:** revenue this month (charges, before fees and refunds) with the change against last month as an amount, what was kept after Stripe's fees and refunds, and refunds.
- **MRR** is each active subscription's last real payment in GBP, counted per month (yearly plans a twelfth), so discounts count. A plan change's last invoice is a proration, not a monthly price, so for those the list price is converted at the rate that payment settled at. MRR by plan uses the same figures, so the two always agree. Trials are left out until they pay.
- **Including trials row:** MRR and ARR with every running trial added at its plan's list price, before any discount. Prices are multi-currency and a subscription's price object carries only the GBP amount, so the function fetches each trial plan once with its `currency_options` and converts EUR and USD at the rate of the latest paid invoice Stripe settled in that currency. Trials set to cancel at trial end are left out, and so is a trial in a currency nothing has settled in yet (shown as "not priced"). The same row counts running trials continuing (not set to cancel; checkout takes a card up front, so these bill at trial end unless the payment fails) and those leaving at trial end.
- **Customers row:** paying is active subscriptions whose last bill settled real money; 100% coupons, comps (database rows with no Stripe, App Store or Google Play subscription) and bills covered by account credit are counted as free or comped instead. New is `subscriptions.first_paid_at` in the month, Stripe rows only (a store row stamps it when a free trial starts). Cancelled is paying subscriptions that ended this month; one that ended inside its trial counts as a trial ended unpaid. The cancellation rate divides by those paying at the start of the month (paying now, less new, plus cancelled).
- **Tabs:** Combined, Extension (everything Stripe takes, which is the rest of this list), App Store and Google Play. The store tabs come from `store_payments` (088), which `apple-subscription` and `google-subscription` fill from the stores' notifications, so nothing paid before 088 is in them. A store reports the customer's price in their own currency, so it is converted at the rate of the latest payment Stripe settled in that currency; a currency Stripe has never settled is listed under the tiles and left out of them. Store figures are before commission and VAT: the payout is in App Store Connect or Play Console. A refund counts in the month of the payment it refunds.
- **Store MRR** is each running store subscription's last payment (every store plan is monthly). One with no payment recorded counts as paying but "not priced".
- **All time row:** revenue and what was kept since the first payment, this calendar year, and ARR (MRR times twelve). The function walks every balance transaction, not just the last 12 months, capped at 10,000.
- **Stripe balance:** available and pending in the settlement currency, and the soonest payout that is pending or in transit.
- **Coming up:** paying subscriptions renewing in 30 days (at what their last bill settled), those set to cancel at period end with the MRR they take, trials ending, and every past-due subscription oldest first with its owner (from `subscriptions.stripe_customer_id`) so it can be chased. Leaving after trial lists who: running trials set to cancel at trial end (soonest first), then trials that cancelled inside their trial in the last 30 days, so it stays right whether the Customer Portal cancels at period end or immediately.
- **MRR movement:** each month's MRR split into new, upgrades, downgrades and cancelled, rebuilt from paid invoices: every subscription's MRR at the end of a month is its last create or cycle bill on or before then, as a monthly amount, unless it had ended. Proration bills are skipped, so a plan change shows at the next renewal it pays for, and the table's MRR can differ slightly from the headline MRR, which uses the live subscription.
- **Trials:** by the month a trial started: how many paid (active, or cancelled only after the trial ended; a failing first payment does not count until it pays), how many are still in their trial, and the conversion rate among those that finished.
- **Referral credits:** rewards granted as Stripe credit, from `referrals.reward_amount_cents` on rewarded rows, per currency, plus converted referrals still in the hold.
- The month and money arithmetic is in `supabase/functions/admin-finance-stats/stats.ts`, tested by `tests/finance-stats.test.ts`.

### Cancellations (`admin-cancellation-stats` Edge Function)

`/admin/finance/cancellations` shows why people leave, from two sources that cannot be joined: Stripe, where the Customer Portal stores the reason and comment someone gives when they cancel (`cancellation_details`, never copied into the database), and the anonymous uninstall survey (`uninstall_feedback`, migration 013). The two load client-side and separately, so either can fail without the other.

- **Stripe side.** `admin-cancellation-stats` (the shared `getUser()` + AAL2 + `admin_users` gate in `_shared/admin-gate.ts`) walks every subscription and returns those that ended or are set to cancel, plus every finished trial and whether it ever paid. Read-only. Each row is one of three kinds: **trial** (asked to cancel inside the trial, so it never paid), **paying** (asked after paying, or had no trial) and **payment failed** (Stripe ended it after failed or disputed payments, so there is no reason). The kind and the "Decided on" day come from `canceled_at`, which for a cancellation at period end is when it was asked for, not when it ended. MRR is the last full-price payment as Stripe settled it (GBP), per month, as on Finance. The logic is in `supabase/functions/admin-cancellation-stats/stats.ts`, tested by `tests/cancellation-stats.test.ts`.
- **Survey side.** Read straight from `uninstall_feedback` through the admin SELECT policy in `063_admin_uninstall_feedback.sql` (`is_admin()`, so AAL2). Only people who answer after uninstalling are counted; Chrome does not tell us about the rest.
- **One reason list.** The portal and the survey use different codes for the same answer, so `lib/admin/cancellations.ts` maps both onto one list: Price, Not using it, Stopped selling, Missing a feature, Something didn't work, Too complicated, Switched tool, Customer service, Other, No answer. The portal offered only too expensive, switched service, unused and other as of Nov 2026; turning on missing features, low quality and too complex in the Stripe dashboard's Customer Portal settings needs no code and lines Stripe up with the survey.
- **Periods.** 30 days, 90 days or all time. An ended cancellation counts by when it ended; one set to cancel counts in every period, since it is happening now. Feedback filters the same way, so a reason's count on Overview matches the list it opens.
- **Tabs.** Overview: figures, endings by month, reasons, the next five to leave, the uninstall survey and the latest comments. Every tile, reason bar and "Show all" opens Feedback or People already filtered. Feedback: every answer from both sources, newest first, written comments only by default, filters for source, reason, trial or paying, and search, plus CSV export. People: every ended or set-to-cancel subscription, set to cancel first (soonest at the top), then ended (latest first), with plan, reason, comment, decided-on day and MRR, plus CSV export. Emails open the user drawer.
- **The URL holds the view** (`?tab=people&status=scheduled`, `?tab=feedback&source=survey&reason=broken&comments=all`). The server page parses it with `parseView` and the client keeps it current with `history.replaceState`, so a filtered list can be linked to and survives a reload. Folding, filters and the URL format are in `lib/admin/cancellations.ts`, tested by `tests/cancellations.test.ts`.
- **Comments are personal data.** A Stripe comment is someone's own words tied to their account: it passes through the function to the admin's browser and is never stored or logged. When the Stripe customer has been deleted (an erased account), the row still counts but its comment is dropped. Survey comments are anonymous but free text: **Remove comment** on a survey answer (step-up reauth) calls `admin_redact_uninstall_comment`, which clears it and writes an audit entry without copying the text. See `docs/GDPR.md`.

### Affiliates (migration 074, `admin-affiliates` Edge Function)

`/admin/finance/affiliates` runs the affiliate program (`docs/AFFILIATES.md`): partners with a code and a link who earn a share of every payment their customers make, paid by hand and recorded here.

- **Reads** are `admin_list_affiliates()` and `admin_affiliate_detail(id)`, SECURITY DEFINER and gated on `is_admin()` (AAL2). The tables have RLS on and no policies at all, so nothing else reads them. Totals are GBP only; a line in another currency is marked and left out.
- **Adding and switching** go through `admin-affiliates` (shared admin gate), because they create or update the Stripe promotion code. It writes its own audit entries (`affiliate.create` with the code and rate, `affiliate.set_active`), never the partner's name or email.
- **Recording a payout** (`admin_record_affiliate_payout`) is done after the money has been sent outside the console. It covers every line past the 30-day hold at its unpaid balance and refuses with `amount_changed` if that is no longer the figure the page showed. **Deleting a payout** puts its lines back to owed. **Editing details** (`admin_update_affiliate`) audits which fields changed, not their values. All three log through `log_admin_action`.
- **Customers are never named** on this page: lines show "Customer 1, 2..." numbered by first payment (the Stripe customer id is in the cell's tooltip for looking one up in Stripe), and the Statement CSV, which is meant to be sent to the affiliate, carries no ids at all.

### Latest payments (`admin-list-payments` Edge Function)

The overview's "Latest payments" card lists the ten most recent successful payments: who (a link into the user drawer), the tier the price was for, first payment / renewal / plan change, the amount, any refund, and how long ago. For Stripe the database cannot answer this: it keeps only each customer's first payment (`subscriptions.first_paid_at`), so the card reads Stripe through an Edge Function, the only place `STRIPE_SECRET_KEY` lives. App Store and Google Play payments come from `store_payments`, which `apple-subscription` and `google-subscription` fill from the stores' notifications, and are marked with the store's name.

- **Read-only.** It lists paid invoices and writes nothing to Stripe or the database, so no audit entry and no step-up reauth; the AAL2 + `admin_users` gate is the same as the other admin functions.
- **Real money only.** Paid zero-value invoices are trial openings and are skipped. A refund leaves an invoice "paid", so the refunded amount comes from the expanded charge and shows next to the payment.
- **Loaded after render** by `components/admin/LatestPayments.tsx`, so a slow or failing Stripe call shows one line in the card and never delays the rest of the overview.
- **Staff emails:** every payment, refund, failed payment, new trial and cancellation is also emailed to `PAYMENT_NOTIFY_TO` (`SUPPORT_NOTIFY_TO` when unset), by `stripe-webhook`, `apple-subscription` and `google-subscription` through `_shared/payment-notify.ts`. A store's emails name the store in the subject. Sandbox and test purchases send none.
- **Emails are Stripe's snapshot** on the invoice, or the account's own for a store payment. The drawer link needs our account, found through `subscriptions.stripe_customer_id`; a customer whose account was deleted shows the email without a link.

### Account deletion (`admin-delete-user` Edge Function)

The Users drawer's "Delete account" button (danger zone, hidden for admins) runs the GDPR erasure runbook from the console. It is an Edge Function for the same reason as the plan change: it needs the service role (`auth.admin.deleteUser`, Storage cleanup, audit write) and `STRIPE_SECRET_KEY`, which the web app never holds. Same gate: `getUser()` then an authoritative `admin_users` service-role read.

It mirrors `scripts/delete-user-account.mjs` exactly: delete `listing-images/{userId}/` storage objects (DB cascade does not touch Storage), delete the Stripe customer(s) (cancels any subscription; a Stripe failure aborts BEFORE the account is touched, so a user is never deleted while still chargeable), then delete the auth user, which cascades every user-owned row.

Guardrails: an admin cannot delete themselves, and cannot delete another admin (revoke admin in the dashboard first; `admin_audit_log.actor_id`'s FK would block it anyway). Step-up reauth is required (irreversible). The audit entry (`user.delete`) records counts only, never the user id, per `docs/GDPR.md` - it is the record that an erasure happened, and it must not itself reference the erased user.

Manual follow-up the function cannot do (also shown in the UI): purge the user's threads from the `support@salelinx.com` inbox.

Deleted accounts stay in the roster as tombstones (migration `043_deleted_accounts.sql`): a BEFORE DELETE trigger on `auth.users` writes a `deleted_accounts` row for every deletion path (this function, self-serve `delete-account`, the script, the dashboard). There is no readable email, only its hash, so the roster shows them under Status > Deleted accounts by user id, and a searched email that hashes to one (`lib/admin/deleted-email-hash.ts`) shows it with that email. "By an admin" is inferred from the matching `user.delete` audit entry's `account_created_at`. Rows are pruned after 24 months (`docs/GDPR.md`).

The Storage module's data source is the `user_storage` gauge from migration `004_storage_quota.sql`: a running per-user byte total for the `listing-images` bucket, kept in lockstep by triggers on `storage.objects` (the same gauge the quota-enforcement triggers read). The table is own-row-only under RLS, so - same pattern as the other cross-user reads - the read is a SECURITY DEFINER RPC that re-checks `public.is_admin()` itself:

- `admin_list_storage()` - every `user_storage` row (`user_id`, `bytes_used`, `updated_at`), largest first. One row per user who has ever uploaded, so the read stays bounded without pagination.

Emails come from `admin_user_emails`, tiers from `admin_list_users` / `admin_list_subscriptions`, and the `cloud_storage_bytes` cap from the public-read `tier_limits` table via `getTierConfigs()`. Cap semantics differ from the count caps: `null` means unlimited, while an **absent** `cloud_storage_bytes` key means the tier has no storage allowance at all (Free/Starter) - shown as `-` with no percent.

## Alerts

`/admin/alerts` lists checks that need someone to act, with what to do about each. The Alerts nav entry shows an amber triangle while any check needs attention, so an alert is seen from every page without opening this one.

Each check returns `ok`, `alert` (someone should act; it says what to do) or `error` (the check itself could not run). `error` counts as an alert, so a broken check never reads as all clear.

- **Changelog.** Compares the version the Chrome Web Store serves (its update check reply, the request `release-watch` makes, cached 15 minutes) with the newest version in this site's changelog. The changelog has no version field: each entry's summary starts "Version X.Y.Z", and `tests/admin-alerts.test.ts` fails on any English entry whose summary does not match its file name. The fix is to run `/salelinx:changelog` and merge its PR; the alert clears once the entry is live on the site that shows it (dev.salelinx.com checks dev's changelog, salelinx.com live's). A store version with nothing sellers would notice gets no entry of its own, so the alert stays until the next version's entry covers it.

**Adding a check:** write its rule in `lib/admin/alerts.ts` as a pure function returning an `AlertCheck`, with tests; gather its inputs in `lib/admin/alerts-data.ts` and add it to the list in `loadAdminAlerts`. The page and the triangle read that list, so nothing else changes. `loadAdminAlerts` checks `is_admin()` itself, so a check may read private data; keep anything slow cached, since the triangle runs every check on each navigation.

## System

`/admin/system` answers two questions: is everything running, and is any limit close. A limit reads "Getting close" from 75%, "Act now" from 90%, and says what to do. One that could not be read goes to the top, never as fine.

| Figure | Read from | Limit |
| --- | --- | --- |
| Files, database size, active users | `admin_system_usage()` | Supabase Pro's included 100 GB, 8 GB and 100,000, constants in `lib/admin/system-limits.ts` |
| Connections | `admin_system_usage()` | the database's own `max_connections` |
| CPU, memory | Supabase's metrics endpoint, through `admin-system-status` | CPU is the 15-minute load over the cores, so it can pass 100% |
| Busiest eBay API | the `ebay` function's `rateLimits` action, as on `/admin/ebay` | eBay's own |
| Emails | Resend's quota headers, through `admin-system-status` | 3,000 a month and 100 a day when Resend sends a daily figure (free plan only), otherwise 50,000 a month |

- **Change the constants when a plan changes.** Neither Supabase nor Resend reports which plan we are on.
- **Scheduled jobs** counts answers in `net._http_response`, not only `cron.job_run_details`: a job that calls an Edge Function succeeds once the call is queued, so a function that times out every hour still looks fine there. `pg_net` keeps answers for 6 hours.
- **Not on the page:** Supabase bandwidth and function calls, and Vercel usage. The page links to their dashboards.

## Roadmap

`/admin/roadmap` edits the public roadmap: the `/roadmap` page and the last
section of the homepage, both rendered by `RoadmapSection`. It replaced a code
constant (`lib/roadmap/data.ts`) whose copy sat in `messages/*.json`, which
meant every column move was a deploy.

- **Storage.** One `roadmap_items` row per card (migration
  `032_roadmap_items.sql`; `033_roadmap_sync_main.sql` replays the roadmap
  PR #200 rewrote in code while 032 was in review, touching only unedited cards). `title` and `description` are JSONB keyed by locale;
  English is required, the others optional, and the site falls back to English
  for a missing one. Cards with gaps say which locales are missing.
- **The footer is derived, not stored.** "Target Q4 2026" / "Shipped Oct
  2026" / "In development" come from `status` plus `target_quarter`
  (`YYYY-QN`) or `shipped_month` (`YYYY-MM`) through `roadmapMeta()` and the
  `Roadmap.meta.*` messages, so they are translated without anyone typing them
  six times.
- **Hidden cards are drafts.** New cards start hidden so translations can be
  filled in first. The anon RLS policy returns `visible` rows only; the admin
  policy (through `is_admin()`, so AAL2) adds the rest.
- **Copy makes a hidden draft.** The Copy button on a card saves a duplicate
  straight away through `admin_save_roadmap_item` (so it is an ordinary
  `roadmap.item_create` in the audit log) and opens it in the editor. It lands
  at the bottom of the same column, hidden, with a new id (`x-copy`, `x-copy-2`)
  and "(copy)" on the English title (`roadmapCopy()` in `lib/roadmap/types.ts`).
  Translations are copied as they are, so reword those too if the card changes.
- **Archived cards are off the site but stay in the console.** Archive on a card
  sets `archived_at` (migration `046_roadmap_archive.sql`) and moves it to the
  Archive section under the board. From outside it looks deleted: the anon RLS
  policy is `visible AND archived_at IS NULL`, so the row cannot be read at all.
  It is a column rather than a fourth status so the card keeps its column and
  dates, and it is independent of `visible`, so Restore puts it back as it was
  (at the bottom of its column). `admin_archive_roadmap_item` does both and logs
  `roadmap.item_archive` / `roadmap.item_restore`. `itemsByStatus()` skips
  archived rows and `admin_reorder_roadmap_items` leaves them out of a column.
- **Writes.** `admin_save_roadmap_item` (create or edit; `p_is_new` stops a
  create from overwriting and an edit from creating), `admin_delete_roadmap_item`
  and `admin_reorder_roadmap_items` (takes a column's full id list; refuses with
  `stale_order` if the column changed since the page loaded). All re-check
  `is_admin()` and log the whole old row (`roadmap.item_create` /
  `roadmap.item_update` / `roadmap.item_delete` / `roadmap.reorder`), so every
  change, a delete included, is reversible from the audit log. That is why none
  of them asks for step-up reauth.
- **Propagation.** Both pages read through `unstable_cache` (60s) under the
  `roadmap-items` tag; the server actions expire that tag and revalidate both
  paths, so a change shows on the next page load.
- **No personal data.** The table has no actor column; who changed what lives
  in `admin_audit_log`. Nothing to add to the ROPA or the deletion runbook.

## Announcements

`/admin/announcements` (under Configuration in the sidebar) writes the messages users see in
their SaleLinx extension. They can be about anything: "Vinted crosslisting is
broken, we're on it", "please update to 1.6.2", a new feature, an offer, a tip.
Migrations `064_announcements.sql` and `065_announcement_login_place.sql` (the
login screen place). The extension draws and targets them
(salelinx-app `docs/technical/ANNOUNCEMENTS.md`); this module stores them.

- **The list.** Live now, Scheduled and Ended (closed by default). Each row
  reads like the message: its colour, icon, title and the start of its text,
  then where it shows, who sees it, how often and when, with Edit, End now and
  Delete (which asks first).
- **The editor.** A sheet with the form on the left, in the order an admin
  thinks of it: a template (Outage, Warning, News, New feature, Offer, Tip,
  which fills in the look, places, how often and priority), the message and
  its buttons and image, the look, where it shows, how often, priority, who
  sees it and when. On the right, a live preview draws the message at the
  extension's own sizes and colours (dark or light panel) where users will see
  it: a banner under the panel's page header, a popup over the panel, or a
  card above the launcher on a marketplace page, in each language. Under it, a
  plain summary of where, who, when and how often. The save button says what
  happens: Publish now, Schedule or Save changes.
- **Send me a test.** The header button opens a strip: pick a template, the
  places and how often, then "Send to me". It saves a real message
  (`sendTestAnnouncement`, sample copy in `lib/announcements/test-messages.ts`,
  English and French) through `admin_save_announcement`, aimed at the signed-in
  admin's own email only and ending an hour later, so it tests the whole path
  down to that admin's extension. Its title starts with "Test:"; it lands in
  the audit log like any save, and can be ended or deleted sooner.
- **Look.** A colour from a fixed set (blue, green, purple, amber, red, grey,
  so every message reads in light and dark mode), one of twelve icons or none,
  or an emoji instead of the icon. An optional image, uploaded in the editor to
  the public `announcement-images` bucket (PNG, JPEG, WebP or GIF, 2 MB). The
  row stores the path inside the bucket, never a URL, so the extension can only
  load images from there. The console's own pages can't load from Storage (the
  site's `img-src`), so the editor downloads the file with the admin's session
  to show it.
- **Content.** `title`, `body` and each button label are JSONB keyed by the
  extension's locales (en, fr, es, de, not the website's six); English is
  required and a blank locale falls back to English. Caps after trimming: title
  120, body 600, button label 40, button URL 500. Up to two buttons
  (`buttons`, a JSON array of `{label, url}`); the first is drawn as the main
  one. Plain text only (the extension escapes it).
- **Where it shows** (`placements`, at least one, any mix): `banner` (top of
  the panel), `popup` (over the panel), `launcher` (a card by the launcher
  button while the panel is closed) and `login` (above the sign-in form on the
  extension's login screen, added by 065). The login screen is the one place
  people signed out of SaleLinx see, and people signed in never see it: the
  extension gives someone signed out only `login` and someone signed in every
  place but `login`. So ticking the login screen alone reaches only people
  signed out. It cannot go with panel tabs (the table's tab rule), and the
  editor leaves it out while plans or specific people are chosen, since those
  only match people signed in (`loginScreenAllowed`). There is no separate
  sign-in switch any more: the editor saves `signed_in_only` as "not on the
  login screen", so an extension build that does not know `login` still keeps
  every other message off that screen. A quick test never offers it (it is
  sent to you, signed in, `ANNOUNCEMENT_SIGNED_IN_PLACEMENTS`).
  The table also allows `badge` (a "!" on the toolbar icon) and `toolbar` (the
  toolbar popup) from the first design. Nobody looks at the toolbar popup, so
  the editor does not offer them (`ANNOUNCEMENT_EDITOR_PLACEMENTS`, checked by
  `validateAnnouncementDraft`) and the extension ignores both; editing a
  message that has them drops them.
- **How often** (`frequency`): `until_closed` (until the user closes it),
  `once` (the first time it shows, then never again), `every_open` (each time
  the panel opens; closing hides it until then) or `always` (no close button).
- **Priority** (`priority`): normal, high or urgent. Decides the order when
  several show; urgent is announced by screen readers straight away.
- **Who sees it.** `audience_tiers` (trial, starter, pro, business, and `none`
  for signed in with no live plan), `audience_platforms` (depop, vinted, ebay;
  a user matches with any of them switched on), `audience_locales` (the
  extension's display language), `audience_tabs` (panel tab ids; such a message
  only shows inside the panel, on those tabs, so only as a banner or popup),
  each empty for everyone, plus an inclusive `min_version` / `max_version`.
  **Specific users**: pasted emails, matched to accounts
  without regard to case ("Just me" fills in the admin's own, for a test); an
  email with no account is refused with the list of unknown ones. At most 1000.
  Stored in `announcement_recipients`. `active_announcements()` returns such a
  message only to those users (by `auth.uid()`, so never signed out) and never
  returns the list. The extension drops it on sign-out or a change of user.
- **Live now, Scheduled, Ended.** Worked out from the times, never stored. End
  now sets `ends_at` to now, a scheduled one included (it then never starts),
  which is why `ends_at > starts_at` is checked on save rather than by the
  table. The page reads everything not ended plus the 20 most recently ended.
- **Dismissals and revision.** The extension remembers what a user closed, saw
  and acknowledged per id and `revision`. `revision` goes up only when an admin
  saves with "Show again to people who dismissed it", so fixing a typo does not
  bring a closed message back.
- **How the extension reads them.** `announcements` and
  `announcement_recipients` are not public: their only RLS policy is
  `is_admin()`. The extension calls `active_announcements()` (SECURITY DEFINER,
  granted to anon and authenticated, because signed-out users need a "login is
  broken" notice too), which returns every row not yet ended that starts within
  the next day, so a scheduled one can be held and shown on time, flags a
  targeted one with `targeted`, and leaves out `created_by` and `created_at`.
- **Why a signal table.** The push is Realtime `postgres_changes`, which checks
  RLS against the new row. Subscribed to `announcements` itself, the extension
  could never be told anything (the table is admin-only), and a public table
  whose policy hid ended rows would still never deliver the update that ends a
  message. So statement triggers on `announcements` and
  `announcement_recipients` bump `announcement_signal`, a one-row counter that
  everyone can read and nobody can write, in the `supabase_realtime`
  publication, and the extension refetches `active_announcements()` when it
  changes. Every write bumps it, edits in the SQL editor included, but only a
  statement that changed rows: the triggers use transition tables, because a
  plain statement trigger also fires for the empty cascade every account
  deletion runs into `announcement_recipients`, which would push a refetch to
  every install. Each install waits a random 0 to 15 seconds before refetching,
  so they do not all hit Supabase in the same second: users with the extension
  open see a change within about 15 seconds, everyone else on their next
  marketplace page load.
- **Button URL allowlist.** `announcement_cta_url_ok()` in SQL, mirrored by
  `ctaUrlOk()` in `lib/announcements/types.ts` for instant feedback in the
  editor (`tests/announcements.test.ts` checks the two market lists match),
  and enforced again by the extension before it opens anything. https only, at
  most 500 characters, printable ASCII only (no whitespace, control characters
  or non-ASCII), no `@` (login details), no backslash (a browser reads `\` as
  `/`, so `https://evil.com\.salelinx.com` would open evil.com), no port, plain
  DNS labels, and a host of salelinx.com or any subdomain of it,
  chromewebstore.google.com, depop.com, www.depop.com, `www.vinted.` plus
  co.uk, fr, de, com, es, it, pl, nl, be, pt, at, se, dk, fi, cz, ro, sk, hu,
  lt or ie, or `www.ebay.` plus co.uk, com, de, fr, it, es, ie, nl, at, com.au
  or ca. The TS helper also parses the URL and checks the protocol, login,
  port and hostname a browser sees. Changing the list means changing all three:
  the SQL function (in a new migration), the TS mirror and the extension.
- **Shared lists.** Themes, icons, places and frequencies are drawn by the
  extension, so they live in three places: the migration's CHECKs and
  `admin_save_announcement` lists, `lib/announcements/types.ts`, and the
  extension's `src/shared/announcements.ts` (the tests compare the first two).
  Adding one needs an extension release that draws it before the migration
  that allows it; an older extension falls back (blue, the info icon, the
  place ignored, until closed). Panel tabs are only listed in `types.ts`: the
  migration checks a tab id's shape, so a new panel tab needs no migration.
- **Writes.** `admin_save_announcement(p_id, p_is_new, p_data, p_recipient_emails,
  p_show_again)` creates or edits (`p_is_new` says which, as on the roadmap).
  `p_data` holds the fields named as the columns. It trims, drops blank
  locales and blank buttons, stores lists de-duplicated in a fixed order,
  checks an image path exists in the bucket, and returns `{ok: true, id}` or
  `{ok: false, error}` with `invalid_priority`, `invalid_look`,
  `invalid_title`, `invalid_body`, `invalid_image`, `invalid_buttons`,
  `invalid_button_url`, `invalid_placements`, `invalid_frequency`,
  `invalid_audience`, `invalid_tabs`, `invalid_version`, `invalid_schedule`,
  `too_many_recipients`, `unknown_recipients` (with `emails`), `not_found` or
  `id_taken`. `admin_end_announcement`, `admin_delete_announcement` (returns
  the image path, which the console removes from the bucket when no other row
  uses it) and `admin_announcement_recipients()` (the emails, for the list and
  editor). All re-check `is_admin()` (raising `not authorized`, like the
  roadmap RPCs) and log the whole old and new rows, minus `created_by`, plus
  how many recipients there were before and after
  (`announcement.create` / `announcement.update` / `announcement.end` /
  `announcement.delete`). So every change is reversible from the audit log
  except who a targeted message was for, and a deleted message's image. That
  is why delete asks for a confirm and not step-up reauth, as on the roadmap.
- **Security checklist.** Writes only through the `is_admin()`-gated SECURITY
  DEFINER RPCs (neither table has a client write policy or grant; the bucket's
  write policies are `is_admin()`); every mutation calls `log_admin_action`;
  delete is reversible from the log apart from the recipients and the image,
  so a confirm rather than `requireReauth()`; the console reads with the
  admin's own session through the `is_admin()` policies; the one read open to
  everyone, `active_announcements()`, exposes nothing admin-only and no
  recipient; the internal helpers (`announcement_cta_url_ok`,
  `announcement_clean_text`, `announcement_text_list`, the trigger function)
  are revoked from every client role.
- **Personal data.** `created_by`, the authoring admin's id, `ON DELETE SET
  NULL` like `status_overrides.set_by`, and `announcement_recipients.user_id`,
  which cascades on account deletion (see `docs/GDPR.md`). Neither is returned
  by the public read, and neither is in audit metadata.
- **Kinds.** `kind` (070) is `message` for everything this page writes, or
  `rating` for a rating request, which `/admin/reviews` writes through the
  same `admin_save_announcement` (see "Reviews" below). This page lists
  messages only, and the RPC refuses an edit that would change a row's kind
  (`invalid_kind`).

## Reviews

`/admin/reviews` asks specific users to rate SaleLinx out of five, with an
optional comment, inside their extension, and shows what they said. It is
internal: nothing here is published, and the copy tells users only the team
reads the comment. Migration `070_review_requests.sql`; the extension side is
salelinx-app `docs/technical/ANNOUNCEMENTS.md` "Rating requests".

- **A request is an announcement** of kind `rating`, so it uses the whole
  announcements pipeline: specific users by email (`announcement_recipients`),
  the schedule, the four languages and the `announcement_signal` push (open
  extensions show it within about 15 seconds). The form (`NewRequest` in
  `components/admin/reviews/AdminReviews.tsx`) fills in the rest
  (`reviewRequestRpcData` in `lib/reviews/types.ts`): amber, the star icon,
  normal priority, until closed, starting now, signed in only, no buttons or
  image. The admin picks the question and the note under it (filled in for
  en, fr, es and de, in the extension's own tone: French vous, German du,
  Spanish tú), the people, popup and/or banner, and when it closes (14 days
  unless changed). "Just me" fills in your own email, for a test.
- **What the RPC requires of one.** `admin_save_announcement` with `kind:
  'rating'` refuses buttons or an image, any place but `banner` and `popup`,
  `always` (it needs its close button, Not now), and an empty recipient list
  (`no_recipients`); it forces `signed_in_only`. A table CHECK
  (`announcements_rating_shape`) backs this up for direct SQL edits.
- **Which extensions see it.** `active_announcements(p_kinds)` returns rating
  requests only when asked for them. Extension builds from before rating
  requests call it with no arguments, which means messages only, so they never
  show a request as a plain message with no stars; a request reaches a user
  once they run a build that asks. It also leaves out a request the caller
  has answered, so answering on one computer clears it on the others.
- **Answers.** `submit_review(p_announcement_id, p_rating, p_comment,
  p_version, p_locale)`, called by the extension with the user's session,
  writes one `review_responses` row per user per request: stars 1 to 5, the
  comment (line breaks kept, other control characters dropped, trimmed, cut
  to 500 characters, NULL when blank), the extension version and display
  language (NULL when they do not look right). Only a live request sent to the
  caller can be answered (`not_found` otherwise, so it never says whether a
  request exists); a second answer is `already_answered` and changes nothing.
  An answer is not an admin action, so it writes no audit entry.
- **The page.** Open and Closed lists, newest first (the latest 100), under
  a strip with the average and the count at each star across them. Each
  request shows its stars, how many of the people it went to answered, where
  it shows and when it was sent and closes. Answers opens the count at each
  star, the note it showed and a table of answers (the email opens the user
  drawer), with Download CSV (`reviewAnswersCsv`, which defuses a comment that
  starts like a spreadsheet formula) and the people who have not answered.
  Read with the admin's session (`lib/reviews/data.ts`): the requests from
  `announcements`, who they went to from `admin_announcement_recipients()`,
  the answers from `review_responses` (its only policy is `is_admin()`) and
  the answerers' emails from `admin_user_emails()`.
- **Close now and delete.** Close now is `admin_end_announcement`: open
  extensions drop it, and the answers stay. Delete is
  `admin_delete_announcement`, and the answers go with it (the foreign key
  cascades). The audit entry keeps the request but not the answers, so
  deleting one that has answers needs step-up reauth; one with none asks for
  a confirm.
- **The user drawer.** A Ratings part lists every rating the user gave, with
  the question, the comment and when (`components/admin/reviews/UserRatings.tsx`,
  its own query on `review_responses`).
- **Personal data.** `review_responses` ties the stars and comment to the
  user, so it has a ROPA entry, a 24-month limit (`prune_review_responses()`,
  nightly at 03:35 through pg_cron), the account-deletion cascade and a line
  in the export runbook (`docs/GDPR.md`), and a paragraph in the privacy
  policy. Never log a comment.
- **Public reviews.** If answers are ever shown on the site or people are
  invited to review publicly, invite everyone, not only those who gave four
  or five stars: asking only happy users breaks Google's and Trustpilot's
  rules and is risky under the UK's fake-review law. The extension's one-time
  Chrome Web Store ask (after 25 successful actions) asks everyone and is
  separate from this.

## Rendering performance

The console is server-rendered per request and never cached (every route is
dynamic, and must stay that way - the data is cross-user and admin-only). These
things keep it responsive:

**Same region as the database.** `vercel.json` runs the site's functions in
Dublin (`dub1`), next to the Supabase project (`eu-west-1`). From Vercel's
default, Washington, each round-trip took 100 to 300ms.

**Memoized gate lookups.** Layers 1 and 2 both still run, but rendering a single
request used to repeat `getUser()`, the `admin_users` read, and the AAL check
several times across the layout and the page. `lib/admin/session.ts` wraps them
in React `cache()`, so each resolves once per request. This is per-request and
per-render memoization: nothing is shared between users or across requests, and
every helper returns the denying value on error, so the fail-closed behaviour is
unchanged. It removes duplicate execution, never a check.

**Parallel independent reads.** Each module's fetches are issued with
`Promise.all` where they do not depend on each other (for example Usage runs
`admin_list_usage`, `admin_list_users`, `admin_list_subscriptions` and
`getTierConfigs` together). Every RPC still re-checks `is_admin()` server-side;
concurrency changes only the order of the round-trips.

**One admin check per query.** The marketing tables are read under RLS, so their
policies use `(SELECT public.is_admin())` (084). A bare `is_admin()` runs again
for every row. `selectAll` in `lib/social/data.ts` fetches a long table's pages
six at a time.

**Loading skeletons.** Every route has a `loading.tsx` rendering
`components/admin/AdminSkeleton.tsx`, so navigation paints the shell immediately
instead of blocking on the queries. These are presentation-only components: they
receive no data, perform no reads, and render before the gate resolves, so they
must never be given real content.

**Bounded reads.** The `/admin` overview needs only counts, so it selects just
the columns the predicate reads (`id,status` and `ticket_id,is_admin`) and skips
closed tickets, which can never need a reply. That keeps the read bounded as the
archive grows and, incidentally, means ticket and reply message bodies are not
fetched on the overview at all.

**Deferred detail drawers.** `AdminUserDetail` (~1k lines) and
`AdminTicketDetail` only render after a row click, but a static import bundled
them into their table's own chunk, so every visit downloaded and parsed them.
Both are now `next/dynamic` with `ssr: false` (they sit behind client state and
were never in the server markup). This cut the users roster chunk from ~29 KB to
~11 KB, with the drawer's ~22 KB fetched on first open. Keep new drawer-style
components on the same pattern.

**Indexes** (`idx_usage_counters_period_key` in 009_admin_console.sql,
`idx_support_ticket_replies_ticket_created` in 003_support.sql). Two reads
were scanning whole tables:

- `usage_counters(period_key)` - the PK is `(user_id, feature, period_key)`, so
  filtering on `period_key` alone (what `admin_list_usage` does) could not use
  it. This is the fastest-growing table in the schema, so the scan got worse
  every day.
- `support_ticket_replies(ticket_id, created_at)` - `ticket_id` is a foreign
  key, and Postgres does not index those automatically. Both the support module
  and the overview fetch replies by ticket id and order by `created_at`, which
  the composite index now satisfies end to end.

**Windowed rendering.** Every table fetches its full result set but renders only
the first `ADMIN_PAGE_SIZE` (100) rows into the DOM, via
`lib/admin/use-windowed-rows.ts` plus the shared
`components/admin/AdminTableFooter.tsx`. The important property is that this is a
RENDERING boundary, not a data one:

- Search, filters and sorting still run over the whole fetched set, so a search
  can never miss a row that happens to be past the window.
- Header counts and empty states still report the full filtered set
  (`visible.length`); only the `.map` reads `win.windowed`.
- The open detail drawer resolves its row from the full source array, so
  filtering never closes a drawer.
- The footer renders nothing when everything already fits, so tables below 100
  rows look and behave exactly as before.

The window resets when the filtered set changes identity. That reset is derived
during render rather than in an effect, because the repo lints against
`react-hooks/set-state-in-effect` (the same rule that shaped
`lib/admin/use-client-now.ts`). Follow that pattern in new tables.

Still outstanding if the base grows:

- The Usage and Storage modules each call `admin_list_users()` +
  `admin_list_subscriptions()` purely to resolve a tier and version per row.
  Folding that into the respective RPC as a join would remove two full
  cross-user reads per page view.
- **The fetch is still unpaginated**, even though the render no longer is. Each
  module pulls its whole result set over the wire, and `admin_list_users()` runs
  three correlated LATERAL subqueries per user. Those per-user lookups are
  index-backed (`user_id` leads the PK on `linked_accounts` and
  `device_sessions`, and `subscriptions` has `idx_subscriptions_user_id`), so it
  is linear rather than quadratic. When that becomes the bottleneck the next step
  is `LIMIT`/`OFFSET` on the RPCs, which also means moving search and filtering
  server-side: doing one without the other would silently reduce filters to
  searching only the current page.

## Endpoint health telemetry

`/admin/health` answers one question: has a marketplace shipped a change that
broke us?

**Why it is passive.** Every Vinted / Depop endpoint the extension calls needs a
live logged-in browser session: a CSRF token captured by the webRequest
listener, session cookies, requests routed through the MAIN-world content-script
bridge, a real open tab, and clearance past DataDome. No server-side probe can
reach any of it - `vintedFetch` throws `NO_VINTED_TAB` before a request is even
attempted. A cron curling those URLs would fail every run and tell us nothing,
while training DataDome to treat our infrastructure as hostile.

So the users' own calls are the probe. The extension wraps its two fetch
chokepoints (`vintedFetch`, `depopFetch` - all ~150 marketplace call sites go
through them), counts outcomes locally, and reports once a day.

**Reading the table.** Compare the failure rate against the BASELINE column, not
against an absolute number: endpoints differ hugely in their normal error rate.
`severityFor()` in `lib/admin/health-data.ts` marks an endpoint broken when it is
3x its own baseline, at least 20% absolute, and backed by at least 5 distinct
install reports. That last floor is what stops one user stuck in a CAPTCHA loop
from lighting up the dashboard.

**Outcome buckets.** Only `client_error` (400/422), `server_error` (5xx) and
`network` count as failures. `auth`, `blocked` (DataDome) and `no_tab` are
conditions of the user's own session and are deliberately excluded - counting
them would make ordinary anti-bot pressure indistinguishable from a real
breakage. A spike of 422s is the schema-drift signal worth acting on.

**No per-user drill-down, by design.** `endpoint_health` has no `user_id`
column, which is what keeps it non-personal (see `docs/GDPR.md`). The trade is
deliberate: the dashboard can say "412 installs are failing this endpoint", never
which ones. Per-user debugging stays on the existing extension logs.

Useful for support triage: when a ticket says crosslisting is broken, this page
distinguishes "everyone" from "just them" immediately.

### Collapsible sections

`/admin/health` stacks three tall blocks (feature rollup, manual status
controls, endpoint table) and the Overview carries the rollup too. Each is
wrapped in `AdminSection` (`components/admin/AdminSection.tsx`), which persists
open/closed per section in `localStorage` under `admin-section:<key>`.

Defaults differ by intent: Feature status and Endpoints open, Manual status and
the Overview rollup closed. An incident tool should not sit open on a page you
visit to look at things, and the Overview is read top-down for tickets and
subscriptions - the health detail lives in the module.

Collapsed sections still show a summary in the header ("3 broken", "All
automatic"), so nothing is hidden that you would need to open the section to
learn. The component renders `{open && children}` rather than using
`<details>`: keeping a collapsed endpoint table in the DOM would mean rendering
hundreds of rows nobody is looking at.

### Opening a user from anywhere

Any email rendered in the console is a way into the user detail drawer. Click
the address in Support, Storage, Usage, Audit, Analytics or the
Overview and the same panel the Users roster opens slides in over the table you
are on. It closes back to that table with your filters, sort and scroll
position intact, which is the point: the user you want to inspect is usually
one you just found by filtering.

Two pieces:

- `UserDrawerProvider` mounts once in the admin layout and owns the drawer.
  Modules do not thread callbacks down their trees; they call `useUserDrawer()`.
- `UserEmailLink` replaces the
  `{email ? <span>{email}</span> : <span>{user_id}</span>}` pattern the tables
  all repeated. It falls back to the raw id exactly as before when no email
  resolved, and renders plain text (no affordance) when there is no id to open
  or no provider above it.

**The drawer is read-only when opened this way.** `AdminUserDetail` takes a
`readOnly` prop that hides Edit, Change plan and the Danger zone. The host
table has no way to update its own rows after a mutation it did not initiate,
so an edit made from, say, the Storage table would leave that table showing
stale data. Mutations stay in `/admin/users`, where the roster updates in
place. The observability sections (tier, usage, devices, linked accounts,
listings, tickets) are all present either way.

Callers pass only a `user_id`, because that is all a subscriptions row or a
ticket carries. The provider re-runs `admin_list_users()` and picks that row,
so this needed **no new migration and no new RPC** - the same `is_admin()` gate
applies as everywhere else. `/admin/users` still passes its own row straight to
`AdminUserDetail` and never goes through the provider.

Three call sites sit inside something already clickable (a ticket row, a usage
group's toggle button). `UserEmailLink` renders a `<span role="button">` rather
than a `<button>` so it is valid inside them, and stops propagation so clicking
the email opens the user rather than the row. One site cannot be made
clickable: the audit module's actor filter, which is an `<option>`.

### Filtering the user roster

`/admin/users` has six filter groups (Tier, Status, Cancelled, Linked, Active,
plus the search box). Two cuts worth knowing:

- **Tier > Free / None / Trial or paid.** The Tier filter, column and sort
  use the plan the account is on now (`accountPlan()` in
  `lib/admin/account-plan.ts`, the same rule as the Overview's plan counts),
  not the tier on its newest subscription row. With no live subscription an
  account is **Free** if the extension has been open on it since it had no
  plan (its freshest `device_sessions` heartbeat, after the ended
  subscription's `current_period_end` if there is one), and **None**
  otherwise: signed up and never opened the extension, or its plan or trial
  ended and it has not been back. Both get Basic in the extension; the split
  is about use. Hovering the badge says why and which plan an ended
  subscription was. "Trial or paid" is everyone else. To find, say, ended Pro
  subscriptions, filter Status > Canceled and hover the badges. Real tiers
  list in the canonical `TIER_ORDER` from `lib/admin/tiers.ts` rather than
  alphabetically, so the buttons read as a ladder.
- **Linked > Any / Both.** The per-marketplace options are inclusive ("has
  Depop"), not exclusive, so neither of them answered "who has connected
  everything" - the accounts crosslisting actually applies to. "Both" covers
  every marketplace in `LINKED_PLATFORMS`; "Any" is the inverse of "Nothing
  linked". If a third marketplace is ever added, that list needs updating by
  hand and "Both" should become "All".
- **Status > Using.** `active` + `trialing`, i.e. entitled right now. Answering
  "how many real customers are there" previously meant clicking Active and
  Trialing separately and adding up two counts. `past_due` is deliberately
  excluded: it can still be entitled, but only inside the bounded grace window
  (paid at least once, under 7 days past due, migration `020`), and folding a
  billing problem in with healthy customers hides it.

- **Hidden.** The drawer's Hide button adds the user to `admin_hidden_users`
  (migration `059`, admin-only RLS through `is_admin()`). The roster leaves
  hidden users out by default; the Hidden filter shows them again. Display
  only: counts elsewhere in the console still include them.

Sorting the Tier column ranks by that same ladder, highest first, then Free,
then None, rather than alphabetically (which put business first and trial last). The Status column is
sortable too, entitled accounts first. Both break ties on email so the order is
stable.

A "Clear N filters" control appears in the filter bar (and in the empty state)
whenever anything is narrowing the list, search included. With six groups it is
easy to land on an empty roster without spotting which control did it.

### Refreshing a module

Every module header carries a **Refresh** button
(`components/admin/AdminRefreshButton.tsx`). It re-runs the module's data
without a browser reload, so the current search term, filters, sort order,
`AdminSection` open/closed state and scroll position all survive. That is the
whole point: the console is a monitoring tool, and reloading the page to see
whether a ticket came in throws away the filter you set up to watch for it.

The button calls `router.refresh()`, which re-runs only the route's Server
Component and streams the new payload into the existing React tree. For most
modules (subscriptions, storage, audit, health, usage, tiers, flags, analytics,
Overview) that is sufficient on its own, because they render their server props
directly.

Two modules snapshot their server props into `useState` so they can apply local
edits optimistically - **Users** (the detail drawer's subscription edit and
deletion update the row in place) and **Support** (replies post
optimistically). For those a server re-render alone would leave the visible
rows stale, since state still holds the old snapshot. They pass an `onRefresh`
callback that re-pulls their own data: `AdminUserTable` re-runs
`admin_list_users()`, `AdminTicketTable` reuses its existing `refreshAll()`.
**If you add a module that copies its props into state, it needs the callback
too** - otherwise Refresh will look like it worked and change nothing.

A failed refetch leaves the current rows in place rather than blanking the
table. The pending state is held for a short floor (400ms) so a fast refresh
reads as a deliberate action instead of a flicker.

### Manual status overrides

`/admin/health` carries a **Manual status** section: every feature and all
three marketplaces (Vinted, Depop, eBay), each with Auto / Operational /
Degraded / Down and an optional public note.

Everything is **automatic by default**. A row in `status_overrides` (migration
`011_status_overrides.sql`) switches one target to manual, and manual **wins
until cleared** - it never auto-expires. That asymmetry is deliberate: an admin
declaring an incident usually knows something telemetry cannot see (a
marketplace announcement, one loud user report, a fix mid-deploy), so the
numbers must not silently overrule them. Auto-expiry was considered and
rejected because it would un-announce a real incident at an arbitrary hour. The
cost is a stale override lingering, which the UI addresses by showing each
override's age.

Writes go through `admin_set_status_override()` / `admin_clear_status_override()`,
both `is_admin()`-gated and both audit-logged - this changes what the PUBLIC
site says, which is exactly what the audit log is for. The public page reads
`public_status_overrides()`, which omits `set_by`.

Note the public page caches for 60s, so an override takes up to a minute to
appear on `/docs/status`. Dropping that cache would expose an uncached public
read, so the delay is stated in the UI rather than engineered away.

Platform-level overrides also replaced the hardcoded table in
`lib/docs/status.ts`, taking the Supabase migration path that file had been
flagged for. Marketplaces have no automatic signal of their own, so they default
to operational and a real outage is declared here.

eBay is the extreme case: its calls go through the `ebay` Edge Function, not the
extension's Depop/Vinted fetch wrappers, so no eBay traffic ever reaches
`endpoint_health` and there are no eBay feature cards. The `platform:ebay`
override is the only way the status page can say eBay is degraded or down. A
spike of `quota` errors from the `ebay` function (eBay's per-app daily call
limit, shared by every user) is the most likely eBay incident, and shows up only
as `code=quota` warnings in that function's logs.

### Feature status rollup

Above the endpoint table, the page groups endpoints into the **features a user
would actually name** (Crosslist, Relist, Refresh, Shipping labels, Messages,
Offers, Follow, Auto-markdown, Restocker, My listings, Feedback bot, Account
linking). Telemetry is keyed by endpoint because that is all the fetch wrappers
can see, so the inverse mapping lives in `lib/admin/feature-endpoints.ts`.

**Every entry is scoped to ONE marketplace**, and both the admin grid and the
public page render one row per feature with Vinted and Depop **side by side**.
Grouping by platform instead put "Crosslist" in two places, when the question is
nearly always "is crosslisting working, and on which side". Features that exist
on only one marketplace (Refresh and Auto-markdown are Depop-only; Messages,
Follow and the Feedback bot are Vinted-only) show an explicit "Not available"
cell rather than a blank, which would read as "no data".
A feature that exists on both is two entries, because that is how it actually
breaks: Vinted changing its draft schema takes out Vinted crosslisting while
Depop keeps working, and a merged card would show that as a partial failure with
no way to tell which side. The roll-up matches on `platform|endpoint` rather
than the path alone - several paths (`/api/v2/products/:slug/`,
`/api/v2/drafts/`) exist on both marketplaces, so matching on path would credit
Vinted traffic to a Depop feature.

The same grid renders on `/admin` (the Overview landing page), where the whole
band links into this module. It is hidden entirely there when nothing is
reporting, since a wall of "no data" cards above the real summaries is noise.

Two rules matter for reading it:

- **A feature is as healthy as its WORST endpoint**, never an average. A
  crosslist that uploads photos fine but cannot create the draft is broken, and
  averaging would hide that behind the healthy majority.
- **"No data" is its own state, never green.** A feature broken badly enough
  that nobody can use it has zero traffic, which is indistinguishable from a
  feature nobody happened to touch. Cards also show `n/m endpoints seen` so a
  green card backed by one of ten endpoints does not read as a full all-clear.

The map is hand-maintained, and its failure mode is silent: a typo means that
feature reports "no data" forever while looking like a quiet period.
`scripts/check-feature-endpoints.mjs` runs from `prebuild`/`predev` and fails the
build on a pattern that could never match a real key (query strings, platform
prefixes, literal ids, wrong method/path shape). Add to the map when a feature
starts calling a new endpoint.

## Feature adoption

`/admin/usage/features` is the third cut of `usage_counters`: not "what did this
user do" (`/admin/usage`) but "which features get used, by how many people, and
is that changing". The math lives in `lib/admin/adoption.ts` and is pure so
`tests/adoption.test.ts` pins it; `lib/admin/adoption-data.ts` is the fetch.

Design decisions worth knowing before changing it:

- **Distinct users, not actions, are the headline.** One bulk edit of 1,000
  listings is one user. Actions and a per-user median are shown as secondary
  columns and never drive the default sort.
- **Three window kinds, one fold.** `AdoptionWindow.kind` says what the
  buckets are. `months`: runs of whole months (`?months=1|3|6|all`, anchored
  by `?to=YYYY-MM`); the 23 activity counters are month buckets and the daily
  verbs are summed into their month, so a day picker would promise precision
  the data does not have. `hours`: a custom UTC hour range
  (`?from=&to=` as hour keys) over the hour buckets from migration 016, with
  a per-hour sparkline. `window`: the trailing presets shared with the usage
  pages (`?range=5m` to `72h`), exact windows read from `usage_events`
  (migration 017) through `admin_list_usage_events`; the loader reshapes the
  totals into two synthetic buckets, `window` and `compare`, so the fold is
  unchanged. The fold treats `months` / `compareMonths` / `trendMonths` as
  opaque bucket keys (the names are historical); only the `months` kind
  slices `period_key` to a month. Never mix sources within one window.
- **The comparison window is the preceding run of equal length**, and is
  dropped entirely (no deltas) when it would reach past the span that has data
  (`USAGE_EPOCH` for months, `HOUR_EPOCH` / hour retention for hour ranges,
  `EVENTS_EPOCH` / event retention for trailing presets): a shorter baseline
  would make every delta look like growth. Events are kept 7 days, so the
  72-hour preset plus its comparison (6 days) is the longest events window.
- **The denominator is a choice** (`?base=`). `active` (default) is users who used
  any feature in the window, so it measures adoption among people who actually
  use the extension (opening a tab is not use, see "Three kinds of usage
  counter"); `paid` is non-free tiers with an active or trialing
  subscription; `all` is every account. The numerator is always restricted to
  the same set, so a share can never exceed 100%. `activeUsers` on the report is
  the honest count regardless of base.
- **Plan eligibility is display-only.** `GATES` in `adoption.ts` maps each
  counter to the `tier_limits` feature flag or limit key that gates it in the
  extension (from `checkFeature()` call sites and `METERED_DISPLAY`). The
  per-plan matrix greys out cells a plan cannot use instead of showing 0%, and
  the table shows the lowest standard tier that can use each feature. It reads
  the highest active version per tier, so a grandfathered user may differ. Keep
  the map in step when the extension gates something new.
- **Opens and prompts sit in their own table.** "Opened or seen", at the bottom,
  counts tabs opened, prompts seen and days active for every account whatever the
  base. Change is blank while the previous window has none of them, since they
  only started in December 2026.
- **The measurement floor.** Activity counters only started recording on
  26 Aug 2026 (extension 1.1.5, `ACTIVITY_COUNTERS_SINCE`). The page flags trend
  months up to and including that one so a flat zero reads as "not measured".
  Users on older builds still report nothing; there is no way to tell that apart
  from non-use in this data.
- **No rollup RPC yet.** Distinct users split by tier needs user ids anyway, so
  the page reads the same `admin_list_usage` rows as `/admin/usage`, bounded the
  same way (server-generated keys, widest: epoch to now). If that read gets slow,
  the follow-up is an `admin_feature_usage_rollup(p_period_keys)` RPC returning
  `(feature, month, tier_id, user_count, total_count)`, with the usual `REVOKE`
  plus `GRANT` pair.

The `/admin` overview carries a one-glance card (active users this month, top
three features, unused feature count) fed by the same loader with the default
window.

## Three kinds of usage counter

`usage_counters` holds three things that look alike and are not. All are written
through the same `increment_usage_counter` RPC, so they land in one table, but
they answer different questions. `usageSource()` in `lib/admin/usage-sources.ts`
tells them apart, and every count of feature use goes through it.

**Engagement** is looking, not using: `panel_open`, `tab_*`, `paywall_*`,
`upgrade_*`, `onboard_*` and `active_day`, sent by the extension since December
2026. It never counts as using a feature: not in the funnel, active users, top
features, Extension usage or the churn watch. It is shown on Feature adoption
under "Opened or seen", and raw in the user drawer. It does count as having the
extension installed (`extension_installed()`, 080). A new prefix in the extension
needs adding to `ENGAGEMENT_RE`, or it will read as a feature.

The other two are capped by different mechanisms and split across two modules:

| | Extension usage (`/admin/usage`) | Web usage (`/admin/usage/web`) |
| --- | --- | --- |
| Counters | `crosslist`, `relist`, `refresh`, `follow`, `unfollow` | `checkout_sessions`, `portal_sessions`, `delete_account_requests`, `shipping_label_emails`, `install_link_emails`, `email_change_requests` |
| Written by | The extension, per metered action | Web Edge Functions + the account UI |
| Cap source | The user's `tier_limits` row, so it varies by tier | A hardcoded constant in the calling function, identical for every tier |
| Period | Monthly or daily depending on the limit key | Always daily |
| A high number means | Approaching a plan limit: a billing / upgrade signal | Hit an abuse safety valve and was served a 429: a support / abuse signal |

Mixing them on one page actively misled: a web counter has no `tier_limits` key,
so `capForFeature()` returned null and the Cap column rendered **"unlimited"**
for the counters that are in fact the most tightly capped in the system (5-20 per
day). The Web usage page shows the real limit and a true percentage.

The web caps are mirrored in `lib/admin/usage-sources.ts`. There is no runtime
link between that table and the Edge Functions, so **changing a cap in a function
means changing it there too** or the console will report the old number.

Classification is by exception: anything not registered in `WEB_COUNTERS` is
treated as extension metering, so a new extension feature appears on the
Extension page automatically. A new web rate limit must be registered or it will
be misfiled, which is the deliberate trade-off (new product features are common;
new rate limits are rare and always involve a code change here anyway).

## Client Component props must be serializable

Every admin table is a Client Component rendered by a Server Component page, so
their props cross the RSC boundary and must be serializable. **A function prop
throws at request time and `npm run build` does NOT catch it** - the route
compiles, then 500s on the first real visit.

This bit the Web usage module: the page passed `labelFor={usageLabel}` to map
counter names to friendly labels. The fix is to pass a serializable flag
(`friendlyLabels`) and import the helper inside the client component instead.
`lib/admin/usage-sources.ts` has no imports and no server-only dependencies, so
the client can import it directly.

When adding a module, pass data (strings, numbers, booleans, plain objects and
arrays) and keep formatters, predicates and callbacks inside the client
component. Verifying a new admin route means loading it in a browser as a real
admin, not just a green build.

## Per-module security checklist

Every new module MUST satisfy all of these (no exceptions):

- [ ] Every write goes through an RLS policy that independently calls `public.is_admin()`.
- [ ] Every mutation calls `log_admin_action(...)` so it lands in the audit log.
- [ ] Destructive/irreversible actions call `requireReauth()` first and abort cleanly on cancel/failure.
- [ ] Any privileged read (e.g. across users) is a SECURITY DEFINER RPC that re-checks `is_admin()` itself - never assume the app gate.
- [ ] Every gate/policy goes through `is_admin()` (never a bare `admin_users` EXISTS), so it inherits the AAL2 (MFA) requirement from migration `003_support.sql` automatically.
- [ ] The module's data fetch is RLS-scoped and does not trust a prior gate.

## Granting admin

Admin is membership in `public.admin_users`. There are no client write policies, so grants happen only via the Supabase dashboard SQL editor (service role):

```sql
insert into public.admin_users (user_id)
values ('<the-user-uuid>')
on conflict do nothing;
```

Revoke by deleting the row. Keep the admin set small; every member has full read of all tickets and user emails. Grants/revokes are deliberate, manual, and traceable in the dashboard's SQL history.

## MFA (AAL2) enforcement

Implemented (was `TODO(admin-mfa)`). Every admin surface requires an AAL2 session: password login AND a verified TOTP code this session.

- **Database (the boundary):** `is_admin()` itself requires `auth.jwt()->>'aal' = 'aal2'` (migration `003_support.sql`). Every admin RLS policy and every admin SECURITY DEFINER RPC calls `is_admin()`, so this single function covers all of it, including the RPCs that bypass RLS.
- **Edge Functions:** `admin-change-plan`, `admin-delete-user` and `admin-list-payments` read the (already `getUser()`-validated) JWT's `aal` claim and return 403 `mfa_required` below AAL2. A stolen session token without the phone cannot change billing, delete accounts or read payment history.
- **App gates:** `proxy.ts` and `app/admin/layout.tsx` redirect non-AAL2 admin sessions to `/auth/mfa?next=<path>`. The membership check they run first uses the `admin_users` self-read policy, which intentionally stays AAL1-readable so the gates can tell admins apart and route them to the challenge instead of `/account`.
- **Enroll / challenge UI:** enroll lives in the Account > Security card (all users may enroll; see `docs/AUTH.md`); the challenge page is `/auth/mfa`.
- **Step-up reauth is TOTP now:** once a factor is enrolled, `requireReauth()` verifies a fresh 6-digit code (which also keeps the session at AAL2) instead of the password. The password path survives only as a pre-enrollment fallback - it must never be used by an enrolled admin because `signInWithPassword` mints a fresh AAL1 session.

**Deploy order (lockout warning, fresh projects):** the AAL2 requirement is baked into `is_admin()` (003_support.sql), so on a rebuilt project deploy the web app and enroll every admin via Account > Security BEFORE expecting the console to work - an un-enrolled admin is locked out until they enroll. Recovery of last resort: remove a lost factor in the Supabase dashboard (Authentication > Users > factors) - dashboard access does not depend on app MFA. Supabase TOTP has no backup codes; the dashboard is the backup.

## Related docs

- `docs/SUPPORT.md` - the support ticket lifecycle and the email/notification flow
- `docs/ARCHITECTURE.md` - the two-repo / one-Supabase picture
- `docs/ENTITLEMENTS.md` - `tier_limits` / `usage_counters` (candidate future modules)

## Endpoint self-test

Passive telemetry answers *"did something break overnight?"*. It covers every
endpoint but only sees what users happen to do, and needs enough traffic to be
conclusive. The self-test answers the complementary question, *"is it fixed
right now?"*, by having an admin drive the endpoints on demand from their own
logged-in browser session.

Runs are started **in the extension panel** (admin only), not here. This page
shows the history, under a collapsed "Self-test runs" section.

### How runs feed the feature status

Recent results are folded into the feature-status rollup on `/admin` and
`/admin/health` (`rollUpFeatures` in `lib/admin/feature-status.ts`), with
deliberately **asymmetric** rules, because the evidence is asymmetric: a run is
one controlled session, so a failure is strong evidence ("a known-good session
could not do this") while a pass is weak (it says nothing about users behind
other IPs, accounts or rollout buckets).

- A recent **failing** result escalates the feature: unknown / warn / broken
  all become **broken**; ok becomes **warn** (fleet traffic succeeding while
  the probe fails points at a partial or admin-side problem, not an outage
  call against the telemetry).
- A recent **passing** result only annotates the card ("Self-test passed
  \<time\>"). It never turns anything green - one healthy admin session must
  not outvote failing users. A pass shown on a red card is itself the finding:
  the outage is partial (IP / account / region-shaped), not total.
- Only failure outcomes count (`client_error`, `server_error`, `network`).
  `auth`, `blocked`, `no_tab`, `skipped`, `not_run` are session conditions and
  carry no signal.
- Signals **decay after 60 minutes** and only the latest finished run per
  platform is used (`loadRecentSelfTestSignals` in `lib/admin/selftest-data.ts`),
  so Tuesday's run can never speak for Wednesday.

### What a run covers

48 endpoints, classified in `src/utils/telemetry/selftest-endpoints.ts` in the
extension repo:

| Kind | Count | Run automatically? |
|---|---|---|
| `read` | 35 | yes |
| `spine` | 4 | yes - reversible writes |
| `throwaway` | 4 | opt-in only |
| `terminal` | 5 | never |

**Spine** is the shared write machinery: upload a photo, create a draft, delete
it. The draft is never completed, so nothing is ever visible to a buyer. Because
crosslist, relist, restocker and CSV import all run on the same spine,
exercising it once covers the write path of all four.

**Throwaway** creates a junk listing and destroys it. On Vinted the item is
briefly **published and buyer-visible**, because `POST /items/:id/delete` only
accepts published items - drafts use a different route. Runs that included it
are flagged in the table, since it changes what the numbers cost.

**Terminal** endpoints are the commit step, where testing and doing are the same
call: accepting a real buyer's offer, following a real user, editing a real
price, creating a real discount. These are never run and are recorded as
`not_run`, so a green run cannot be misread as full coverage.

Click a run to expand it: every endpoint it touched, with the outcome, HTTP
status, any skip reason, and how long the call took. Failures sort first.
Results are loaded with the runs rather than on click, so expanding costs no
round trip - ten runs is a few hundred rows in total.

### Reading the results

- **Failed** means the endpoint itself is broken: `client_error`,
  `server_error`, `network`.
- **Skipped** is not a warning. It means a dependency could not be resolved (the
  account has no listings, no sold order for a shipment id) or the endpoint is
  deliberately excluded. Silence about an endpoint we could not reach is not
  evidence it is broken.
- `auth`, `blocked` and `no_tab` count as skipped, not failed - same reasoning
  as passive telemetry, where treating DataDome pressure as an outage is the
  fastest way to make the whole system untrustworthy.

A green run means *the endpoints responded*, never *the feature works*. A 200
from the drafts endpoint says our payload shape is still accepted; it says
nothing about whether the resulting listing is correct. That is why results are
per endpoint and are never rolled up into a feature verdict.

### Why runs are per marketplace

Each platform needs its own live logged-in tab, so a combined run would report a
wall of `no_tab` results for whichever side is not open - noise that says
nothing about endpoint health. Splitting them also keeps the risk decision
separate, since the throwaway tier is buyer-visible on Vinted but not on Depop.

### Storage and privacy

Results live in `endpoint_selftest_runs` / `endpoint_selftest_results`
(migration `012_endpoint_selftest.sql`), **separate from `endpoint_health`**.
That table is deliberately anonymous, which is what keeps it out of GDPR scope;
a self-test row is inherently "admin X ran this at time T" and the attribution
is the point. So these carry `run_by`, cascade on account deletion, and have a
ROPA entry (`docs/GDPR.md`). Retention is 180 days.

Self-test traffic is also **excluded from `endpoint_health` at source** - the
extension suppresses counting for the duration of a run. Without that, a run
that deliberately probes a broken endpoint would inject failures into the
aggregates behind the public status page, making `/docs/status` look worse
during exactly the incident being investigated.

### Authorisation

The extension's `isCurrentUserAdmin()` is a bare `admin_users` lookup on the
client, so it does **not** inherit the AAL2/MFA requirement. That is deliberate
- the extension has no TOTP flow - which is why the real boundary is
server-side: `report-selftest` re-checks membership with the service role
against the id from the verified JWT, and it is write-only. Reading these rows
still requires AAL2, via `admin_selftest_runs()` / `admin_selftest_results()`.
