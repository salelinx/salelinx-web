// The affiliate program's numbers and shapes on the website side. The Edge
// Functions have their own copy in supabase/functions/_shared/affiliates.ts
// (Deno cannot import from here); tests/affiliates.test.ts checks the two
// agree. See docs/AFFILIATES.md.

/** A code as stored and as /p/CODE accepts it, before upper-casing. */
export const AFFILIATE_LINK_SHAPE = /^[A-Za-z0-9]{3,20}$/;

/** What the partner discount takes off the customer's first month. */
export const AFFILIATE_DISCOUNT_PERCENT = 20;

/** Days after a payment before its commission is owed. Migration 074's affiliate_hold(). */
export const AFFILIATE_HOLD_DAYS = 30;

/** The default share, as a percentage of what Stripe settled after its fee. */
export const AFFILIATE_DEFAULT_PERCENT = 30;

/** Stripe's UK card fee is 1.5% + 20p. */
export function affiliateMonthlyEarning(price: string): string {
  const pence = Math.round(Number(price.slice(1)) * 100);
  const net = pence - Math.round(pence * 0.015 + 20);
  return `£${(Math.round((net * AFFILIATE_DEFAULT_PERCENT) / 100) / 100).toFixed(2)}`;
}
