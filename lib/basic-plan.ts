/**
 * Basic, the free plan: what a signed-in account gets with no trial or paid
 * subscription (extension 1.3.0 onwards). My Listings and Analytics, plus
 * these allowances.
 *
 * Basic has no row in tier_limits, so the website cannot read these like the
 * paid plans' caps. The real values live in the extension (`LOCKED_OUT` in
 * `src/utils/cloud/subscription.ts`) and, for crosslists, in the server gate
 * (`BASIC_CROSSLISTS_PER_MONTH` in `supabase/functions/_shared/crosslist-gate.ts`).
 * Every page that shows Basic's allowances reads them from here, and
 * tests/crosslist-gate.test.ts fails if the crosslist figure drifts from the
 * gate. Nothing on the server checks the others, so keep them in step with
 * the extension by hand.
 */
export const BASIC_LIMITS = {
  crosslists_per_month: 5,
  relists_per_month: 5,
  refreshes_per_day: 50,
  follows_per_day: 50,
  unfollows_per_day: 50,
  support_response_days: 7,
} as const;
