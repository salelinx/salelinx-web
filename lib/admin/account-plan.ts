import { TIER_ORDER } from "@/lib/admin/tiers";

// The plan an account is on now, for the admin console. Basic is the free
// plan: it has no tier_limits row (docs/ENTITLEMENTS.md), so it never appears
// as a tier_id. An account is on Basic when it has no subscription at all, or
// when its newest one has ended (canceled, incomplete).
//
// past_due stays on its tier: Stripe is retrying the card and the plan keeps
// working inside the grace window (migration 020). One that never paid, or is
// past the window, is really on Basic, but the roster row does not carry
// first_paid_at, so it is counted under its tier until Stripe ends it.
export const BASIC_PLAN = "basic";

const ON_PLAN_STATUSES = ["active", "trialing", "past_due"];

export function accountPlan(row: {
  tier_id: string | null;
  status: string | null;
}): string {
  return row.tier_id && row.status && ON_PLAN_STATUSES.includes(row.status)
    ? row.tier_id
    : BASIC_PLAN;
}

// "(free)" stays lower case, so this capitalises rather than CSS.
export function planLabel(plan: string): string {
  if (plan === BASIC_PLAN) return "Basic (free)";
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

// One count per plan, ordered as a ladder: Basic, then the standard tiers in
// TIER_ORDER, then custom tier ids alphabetically.
export function countAccountsByPlan(
  rows: { tier_id: string | null; status: string | null }[],
): [string, number][] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const plan = accountPlan(row);
    counts.set(plan, (counts.get(plan) ?? 0) + 1);
  }
  const rank = (plan: string) => {
    if (plan === BASIC_PLAN) return -1;
    const i = TIER_ORDER.indexOf(plan);
    return i === -1 ? TIER_ORDER.length : i;
  };
  return [...counts].sort(
    (a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]),
  );
}
