import { TIER_ORDER } from "@/lib/admin/tiers";

// The plan an account is on now, for the admin console (Overview plan counts,
// Users Tier column, filter and sort). One of:
//
// - a tier id, while the newest subscription is active, trialing or past_due.
//   past_due stays on its tier: Stripe is retrying the card and the plan keeps
//   working inside the grace window (migration 020). One that never paid, or
//   is past the window, has really lost it, but the roster row does not carry
//   first_paid_at, so it counts under its tier until Stripe ends it.
// - Free: no live plan, and the extension has been open on this account while
//   it had none. The extension gives such an account Basic (5 crosslists and
//   5 relists a month, docs/ENTITLEMENTS.md), so it is using SaleLinx free.
// - None: no live plan and no extension use since it had none. Either it
//   signed up and never opened the extension, or its plan or trial ended and
//   it has not been back.
//
// "Extension open" is the freshest device_sessions heartbeat
// (last_device_seen_at), the same install signal the Funnel uses. After a
// canceled subscription only a heartbeat later than its current_period_end
// counts. Stripe keeps that date when a subscription is canceled straight
// away, so use in the rest of that period shows as None until it passes.
export const FREE_PLAN = "free";
export const NO_PLAN = "none";

const ON_PLAN_STATUSES = ["active", "trialing", "past_due"];

export type PlanInput = {
  tier_id: string | null;
  status: string | null;
  current_period_end: string | null;
  last_device_seen_at: string | null;
};

export function accountPlan(row: PlanInput): string {
  if (row.tier_id && row.status && ON_PLAN_STATUSES.includes(row.status)) {
    return row.tier_id;
  }
  return usedWithoutPlan(row) ? FREE_PLAN : NO_PLAN;
}

function usedWithoutPlan(row: PlanInput): boolean {
  if (!row.last_device_seen_at) return false;
  // No subscription, an abandoned checkout (incomplete, never had access), or
  // an ended one with no end date: any use was without a plan.
  if (row.status !== "canceled" || !row.current_period_end) return true;
  return (
    Date.parse(row.last_device_seen_at) > Date.parse(row.current_period_end)
  );
}

export function isPlanless(plan: string): boolean {
  return plan === FREE_PLAN || plan === NO_PLAN;
}

// Capitalises here rather than in CSS, so custom tier ids keep their case
// after the first letter.
export function planLabel(plan: string): string {
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

// Where a plan sits on the ladder: None, Free, the standard tiers in
// TIER_ORDER, then custom tier ids.
export function planRank(plan: string): number {
  if (plan === NO_PLAN) return -2;
  if (plan === FREE_PLAN) return -1;
  const i = TIER_ORDER.indexOf(plan);
  return i === -1 ? TIER_ORDER.length : i;
}

// One count per plan in ladder order, custom tier ids alphabetically.
export function countAccountsByPlan(rows: PlanInput[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const plan = accountPlan(row);
    counts.set(plan, (counts.get(plan) ?? 0) + 1);
  }
  return [...counts].sort(
    (a, b) => planRank(a[0]) - planRank(b[0]) || a[0].localeCompare(b[0]),
  );
}
