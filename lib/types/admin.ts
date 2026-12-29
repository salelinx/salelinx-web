// Shapes for the admin console modules (Users, Subscriptions, Usage, Audit
// log). These mirror the return types of the admin_* RPCs in migration
// 009_admin_console.sql (admin_set_user_subscription also returns an
// AdminSubscriptionRow).

// The platforms a linked account can belong to, matching the CHECK constraint
// on linked_accounts.platform (migration 001_core_schema.sql, widened to eBay
// by 040_ebay.sql).
export type LinkedPlatform = "depop" | "vinted" | "ebay";

// Row from admin_list_users(): one auth.users user joined to their current
// subscription (tier/status may be null when the user has no subscription row).
// is_admin flags membership in admin_users (display-only).
export type AdminUserRow = {
  user_id: string;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  tier_id: string | null;
  status: string | null;
  // Scheduled to cancel at period end but still entitled right now. This is
  // the churn signal worth acting on - a 'canceled' status is the aftermath.
  cancel_at_period_end: boolean;
  // When that cancellation lands, or when the period renews if none is
  // scheduled. Null for a user who has never subscribed.
  current_period_end: string | null;
  is_admin: boolean;
  // Which marketplaces this user has connected. Empty array (never null) for a
  // user who has linked nothing.
  linked_platforms: LinkedPlatform[];
  // Freshest device_sessions heartbeat across their extension installs, or null
  // if the extension has never checked in. A better liveness signal than
  // last_sign_in_at, which a long-lived refresh token leaves stale.
  last_device_seen_at: string | null;
  // Extension version reported by that same freshest install (migration
  // 015_device_session_version.sql), not a blend across their installs. Null
  // for an install on a build older than 015, or one that has never checked
  // in. Self-reported: display only.
  extension_version: string | null;
  // First-touch source from user metadata (lib/signup-source.ts). Null for
  // signups before migration 030, extension-only signups, or no cookie consent.
  signup_source: string | null;
  signup_campaign: string | null;
  signup_device: string | null;
  // Last country Vercel geolocated a signed-in visit to (migration 031).
  country: string | null;
  // From the same freshest install as extension_version (migration 035).
  user_agent: string | null;
  // The panel's theme, hero animations switch and language, which the extension
  // saves to user_settings (migration 045). Null until it has.
  theme: string | null;
  animations: boolean | null;
  panel_locale: string | null;
  // Issuer decline code of the latest failed payment (migration 047).
  decline_reason: string | null;
  // Sum of linked_accounts.followers (062); null until reported.
  followers: number | null;
};

// Row from admin_funnel_accounts() (migration 069): whether one account EVER
// reached each funnel step. No email; admin accounts are left out.
export type AdminFunnelAccount = {
  user_id: string;
  signed_up_at: string;
  confirmed: boolean;
  // First-touch source, campaign and device, as signup_source above.
  source: string | null;
  campaign: string | null;
  device: string | null;
  installed: boolean;
  linked: boolean;
  // Every usage_counters feature with a count, web counters included.
  features: string[];
  // First Stripe subscription (trial or paid) and first real payment.
  subscribed_at: string | null;
  first_paid_at: string | null;
  in_trial_now: boolean;
  paying_now: boolean;
};

// Row from admin_list_subscriptions(): a full subscriptions row.
// admin_list_deleted_accounts() (migration 043). No email: only its hash.
export type AdminDeletedAccount = {
  user_id: string;
  email_hash: string | null;
  signed_up_at: string;
  deleted_at: string;
  tier_id: string | null;
  status: string | null;
  country: string | null;
  signup_source: string | null;
  deleted_by_admin: boolean;
};

export type AdminSubscriptionRow = {
  id: string;
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  tier_id: string;
  tier_version: number;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
};

// One month of money as Stripe settled it, in minor units of the settlement currency.
export type AdminFinanceMonth = {
  gross: number;
  refunds: number;
  fees: number;
  net: number;
};

// One app store's subscriptions, in the same currency. Converted at Stripe's
// latest rates, before the store's commission.
export type AdminStoreFinance = {
  mrr: number;
  // Paying, but left out of mrr: no payment on record in a currency with a rate.
  unpriced: number;
  paying: number;
  trialing: number;
  by_month: { month: string; gross: number; refunds: number }[];
  all_time: { gross: number; refunds: number };
  // Kept in currencies with no rate, in no other figure.
  unconverted: { currency: string; amount: number }[];
};

// admin-finance-stats response: money in minor units of `currency`, the
// Stripe account's settlement currency.
export type AdminFinanceStats = {
  currency: string;
  month: string;
  mrr: number;
  arr: number;
  // What running trials add to MRR at their plan's list price. Unpriced are
  // trials in a currency nothing has settled in yet, left out of the amount.
  trial_mrr: { amount: number; counted: number; unpriced: number };
  mrr_with_trials: number;
  arr_with_trials: number;
  arpu: number;
  mrr_by_tier: { tier: string; amount: number }[];
  this_month: AdminFinanceMonth;
  last_month: AdminFinanceMonth;
  by_month: ({ month: string } & AdminFinanceMonth)[];
  all_time: AdminFinanceMonth;
  this_year: AdminFinanceMonth;
  first_payment_at: string | null;
  // Stripe balance in the settlement currency, and the soonest payout on its way.
  balance: {
    available: number;
    pending: number;
    next_payout: { amount: number; arrives: string } | null;
  };
  // Paying subscriptions renewing in 30 days, at what their last renewal settled.
  renewals_30d: { count: number; amount: number };
  // Paying subscriptions set to end at their period end, and the MRR they take.
  setting_to_cancel: { count: number; mrr: number };
  trials_ending_30d: number;
  // Past-due subscriptions, oldest first. Amount is in the invoice's own currency.
  failing: {
    user_id: string | null;
    email: string | null;
    tier: string;
    amount: number;
    currency: string;
    since: string;
  }[];
  // Running trials set to cancel at trial end (left false, at = trial end),
  // then trials cancelled in the last 30 days (left true, at = when it ended).
  trials_leaving: {
    user_id: string | null;
    email: string | null;
    tier: string;
    at: string;
    left: boolean;
  }[];
  mrr_movement: {
    month: string;
    mrr: number;
    new: number;
    expansion: number;
    contraction: number;
    churned: number;
  }[];
  trials: {
    month: string;
    started: number;
    converted: number;
    running: number;
  }[];
  // Referral rewards granted as Stripe credit, per currency.
  referral_credits: { currency: string; amount: number; count: number }[];
  // Converted referrals still inside the hold before their reward.
  referrals_waiting: number;
  // In no other figure here. Null when the database read failed.
  stores: { apple: AdminStoreFinance; google: AdminStoreFinance } | null;
  paying: number;
  // Active but nothing settled: 100% coupons, comps, bills covered by credit.
  paid_nothing: number;
  trialing: number;
  past_due: number;
  // Null when the database read failed.
  new_paying: number | null;
  // Paying customers who left; trials that ended unpaid are trials_ended.
  cancelled: number;
  trials_ended: number;
  net_change: number | null;
  cancel_rate: number | null;
  generated_at: string;
};

// One successful payment from the admin-list-payments Edge Function (Stripe's
// paid invoices and store_payments). Amounts are minor units. user_id is null
// when the payment no longer maps to an account; email is Stripe's snapshot on
// the invoice, or the account's own for a store payment.
export type AdminPayment = {
  source: "stripe" | "apple" | "google";
  invoice_id: string;
  user_id: string | null;
  email: string | null;
  tier: string | null;
  reason: string | null;
  amount: number;
  currency: string;
  refunded: number;
  paid_at: string;
};

// Row from admin_list_usage(): one usage counter for one (user, feature, period).
export type AdminUsageRow = {
  user_id: string;
  feature: string;
  period_key: string;
  count: number;
  updated_at: string;
};

// One (user, feature) total from admin_list_usage_events() for a trailing
// window (migration 017_usage_events.sql). count is the summed delta,
// last_at the newest event in the window.
export type AdminUsageEventRow = {
  user_id: string;
  feature: string;
  count: number;
  last_at: string;
};

// One usage counter inside the admin_user_detail() bundle (no user_id; it is
// scoped to the one user the bundle is for).
export type AdminUserUsageEntry = {
  feature: string;
  period_key: string;
  count: number;
  updated_at: string;
};

// One linked marketplace account inside the admin_user_detail() bundle
// (linked_accounts, migration 001_core_schema.sql). platform_username is null
// on rows written before the extension started capturing it; without it a Depop
// profile cannot be linked (Depop URLs are keyed by username, not numeric id).
export type AdminLinkedAccount = {
  platform: LinkedPlatform;
  platform_user_id: string;
  platform_username: string | null;
  linked_at: string;
};

// One extension install inside the admin_user_detail() bundle (device_sessions,
// migration 008_device_sessions.sql). user_agent is self-reported by the
// extension: display only, never parsed for a decision.
export type AdminUserDevice = {
  device_id: string;
  user_agent: string | null;
  // Same trust level as user_agent: self-reported, display only. Null for an
  // install still on a build that predates migration
  // 015_device_session_version.sql.
  extension_version: string | null;
  created_at: string;
  last_seen_at: string;
};

// Synced-listing counts for one (platform, status) pair.
export type AdminListingBreakdown = {
  platform: LinkedPlatform;
  status: string;
  count: number;
};

// The listings roll-up inside the admin_user_detail() bundle. last_synced_at is
// an epoch-MILLISECONDS number written by the extension (0 or null both mean
// "never synced"); last_cloud_update_at is a server-side ISO timestamp of the
// last write to Supabase, so it is the trustworthy one of the pair.
export type AdminUserListings = {
  total: number;
  by_platform_status: AdminListingBreakdown[];
  last_synced_at: number | null;
  last_cloud_update_at: string | null;
};

// The JSONB bundle returned by admin_user_detail(): everything the Users detail
// drawer needs for one user in a single round-trip. `subscription` is the full
// subscriptions row or null; `is_admin` is the TARGET user's admin status
// (display-only).
export type AdminUserDetail = {
  user_id: string;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  subscription: AdminSubscriptionRow | null;
  usage: AdminUserUsageEntry[];
  ticket_count: number;
  is_admin: boolean;
  linked_accounts: AdminLinkedAccount[];
  // Capped at the 10 most recently active installs by the RPC.
  devices: AdminUserDevice[];
  listings: AdminUserListings;
  // Null when the user has never uploaded (no user_storage row), which is not
  // the same as zero bytes.
  storage_bytes: number | null;
};

// Row from admin_list_storage() (migration 009_admin_console.sql): one
// user_storage gauge row, the running byte total of the user's listing-images
// uploads (maintained by the storage.objects triggers from 004_storage_quota.sql).
export type AdminStorageRow = {
  user_id: string;
  bytes_used: number;
  updated_at: string;
};

// Row from public.admin_audit_log (migration 009_admin_console.sql). Read directly via the
// is_admin() SELECT policy, no RPC.
export type AdminAuditRow = {
  id: string;
  // Null when the admin who performed the action has since been deleted -
  // the row itself is kept indefinitely (docs/GDPR.md), only the actor link
  // is cleared.
  actor_id: string | null;
  action: string;
  target_table: string | null;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

// Row from admin_endpoint_health() (migration 010_endpoint_health.sql): one
// marketplace endpoint's call outcomes over the recent window, aggregated
// across all reporting installs. Anonymous by construction - endpoint_health
// carries no user_id, so there is no per-user drill-down here by design.
export type AdminEndpointHealthRow = {
  endpoint_key: string;
  platform: string;
  total_calls: number;
  failures: number;
  // Percent, one decimal. Null when total_calls is 0 (division guarded in SQL).
  failure_rate: number | null;
  // Same rate over the preceding baseline window, excluding the recent window.
  // Null when the endpoint has no history yet (new endpoint, or first days of
  // telemetry) - the UI must treat that as "no baseline", not as zero.
  baseline_rate: number | null;
  installs: number;
  top_status: number | null;
  last_seen: string;
};

// One subscription that ended or is set to end, from the
// admin-cancellation-stats Edge Function (/admin/finance/cancellations).
export type AdminCancellation = {
  // Stripe subscription id.
  id: string;
  // The account that owns the Stripe customer, null when none matches.
  user_id: string | null;
  // Stripe's copy of the customer's email, null once the customer is deleted.
  email: string | null;
  tier: string;
  // trial: asked to cancel inside the trial. paying: after paying, or with no
  // trial. failed: Stripe ended it because payment failed or was disputed.
  kind: "trial" | "paying" | "failed";
  // scheduled: still running, set to end. ended: already over.
  state: "scheduled" | "ended";
  // cancellation_details.feedback, the reason picked in the Customer Portal.
  // Null when none was picked, and always for a failed payment.
  reason: string | null;
  // The customer's own words. Personal data: never log or store it.
  comment: string | null;
  // When they asked to cancel (for a failed payment, when Stripe ended it).
  requested_at: string;
  // When it ended, or when it will.
  ends_at: string;
  // Whole days from the subscription's start to the request. Day 0 is the day
  // it started.
  day: number;
  // The last full-price payment, per month, in `currency` minor units. Null for
  // a trial and for anything that never paid.
  mrr: number | null;
};

export type AdminCancellationStats = {
  currency: string;
  // The oldest subscription's start: how far back "All time" reaches.
  since: string | null;
  rows: AdminCancellation[];
  // Every trial that is over, when it finished and whether it ever paid, so a
  // period can say what share of finished trials ended unpaid.
  trials_finished: { at: string; paid: boolean }[];
  generated_at: string;
};

// Row of uninstall_feedback (migration 013), readable by admins since 063.
// Anonymous by design: no user id, email or IP.
export type AdminUninstallFeedback = {
  id: string;
  created_at: string;
  reason: string;
  comment: string | null;
  version: string | null;
  locale: string | null;
};
