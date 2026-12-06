// deno-lint-ignore-file
// Affiliate program arithmetic and parsing, shared by stripe-webhook (records
// commission lines), admin-affiliates (creates codes) and the tests.
//
// Pure on purpose: no Stripe import, no Deno.env, so tests/affiliates.test.ts
// can load it under Node. See docs/AFFILIATES.md for the program itself.

/** What a code looks like once normalised: upper case letters and digits. */
export const AFFILIATE_CODE_RE = /^[A-Z0-9]{3,20}$/;

/** 30% of what Stripe settled after its fee, in basis points. */
export const DEFAULT_COMMISSION_BP = 3000;

/**
 * The one coupon every affiliate's promotion code points at: 20% off the
 * first month. `repeating` for one month rather than `once`, so it lands on
 * the first PAID invoice whether or not the plan starts with a free trial: a
 * `once` coupon would be spent on the trial's zero invoice. A monthly plan
 * bills once inside the month, so it is exactly one discounted payment.
 * admin-affiliates creates it on first use, like trial-nudge's win-back coupon.
 */
export const AFFILIATE_COUPON = {
  id: "affiliate-20-first-month",
  percent_off: 20,
  duration: "repeating" as const,
  duration_in_months: 1,
  // Shown to the customer on Checkout and the invoice.
  name: "Partner code: 20% off your first month",
};

/**
 * A typed code as stored: spaces, dashes and other punctuation dropped, upper
 * cased. Null when what is left is not a valid code.
 */
export function normaliseAffiliateCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return AFFILIATE_CODE_RE.test(code) ? code : null;
}

/**
 * A commission rate typed as a percentage ("30", "27.5") to basis points.
 * Null for anything outside 0.01% to 100% or with more than two decimals.
 */
export function commissionPercentToBp(raw: unknown): number | null {
  const n = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
  if (!Number.isFinite(n)) return null;
  const bp = Math.round(n * 100);
  if (Math.abs(bp - n * 100) > 1e-6) return null;
  if (bp < 1 || bp > 10000) return null;
  return bp;
}

/**
 * The part of what Stripe settled that commission is paid on, in the
 * settlement currency.
 *
 * `net` is the balance transaction's net: the payment converted to GBP, less
 * Stripe's fee. If the invoice carried tax (VAT), that tax is ours to pay on,
 * not revenue, so its share comes off in proportion: the tax is in the
 * invoice's currency and `net` is not, and a ratio needs no exchange rate.
 * Today no invoice carries tax and this returns `net`.
 */
export function commissionBase(net: number, amountPaid: number, tax: number): number {
  const n = Math.max(0, Math.trunc(net || 0));
  const paid = Math.max(0, Math.trunc(amountPaid || 0));
  const t = Math.max(0, Math.trunc(tax || 0));
  if (n === 0 || paid === 0 || t === 0) return n;
  if (t >= paid) return 0;
  return Math.round((n * (paid - t)) / paid);
}

/** The commission on a base, rounded to the nearest minor unit. */
export function affiliateCommission(base: number, bp: number): number {
  const b = Math.max(0, Math.trunc(base || 0));
  const rate = Math.min(10000, Math.max(0, Math.trunc(bp || 0)));
  return Math.round((b * rate) / 10000);
}

/**
 * How much of a commission a refund or chargeback takes back: the same share
 * of it as the share of the charge that went back. `chargeAmount` and
 * `reversedChargeAmount` are both in the charge's currency, so no exchange
 * rate is needed. Never more than the commission, never negative.
 */
export function affiliateReversal(
  commission: number,
  chargeAmount: number,
  reversedChargeAmount: number,
): number {
  const c = Math.max(0, Math.trunc(commission || 0));
  const total = Math.max(0, Math.trunc(chargeAmount || 0));
  const back = Math.max(0, Math.trunc(reversedChargeAmount || 0));
  if (c === 0 || back === 0) return 0;
  if (total === 0 || back >= total) return c;
  return Math.min(c, Math.round((c * back) / total));
}

/** The tax on an invoice, from whichever field this API version fills. */
export function invoiceTax(invoice: unknown): number {
  const inv = (invoice ?? {}) as {
    tax?: unknown;
    total_tax_amounts?: unknown;
    total_taxes?: unknown;
  };
  if (typeof inv.tax === "number") return inv.tax;
  for (const list of [inv.total_tax_amounts, inv.total_taxes]) {
    if (Array.isArray(list)) {
      return list.reduce(
        (sum: number, t: { amount?: unknown }) =>
          sum + (typeof t?.amount === "number" ? t.amount : 0),
        0,
      );
    }
  }
  return 0;
}

const promoIdOf = (ref: unknown): string | null => {
  if (typeof ref === "string" && ref.startsWith("promo_")) return ref;
  if (ref && typeof ref === "object") {
    const id = (ref as { id?: unknown }).id;
    if (typeof id === "string" && id.startsWith("promo_")) return id;
  }
  return null;
};

/**
 * Every promotion code id applied, from any mix of Checkout Session,
 * Subscription and Discount shapes. Structural for the same reason as
 * stripe-invoice.ts: which fields are filled depends on the API version and
 * on what was expanded, so it reads all the places one can be:
 *   - session.discounts[].promotion_code
 *   - session.total_details.breakdown.discounts[].discount.promotion_code
 *   - subscription.discount.promotion_code (acacia)
 *   - subscription.discounts[] when expanded to Discount objects
 */
export function promotionCodeIds(...sources: unknown[]): string[] {
  const found = new Set<string>();
  const add = (ref: unknown) => {
    const id = promoIdOf(ref);
    if (id) found.add(id);
  };
  const fromDiscount = (d: unknown) => {
    if (d && typeof d === "object") add((d as { promotion_code?: unknown }).promotion_code);
  };
  for (const src of sources) {
    if (!src || typeof src !== "object") continue;
    const s = src as {
      discounts?: unknown;
      discount?: unknown;
      total_details?: { breakdown?: { discounts?: unknown } | null } | null;
    };
    if (Array.isArray(s.discounts)) s.discounts.forEach(fromDiscount);
    fromDiscount(s.discount);
    const breakdown = s.total_details?.breakdown?.discounts;
    if (Array.isArray(breakdown)) {
      for (const b of breakdown) fromDiscount((b as { discount?: unknown })?.discount);
    }
  }
  return [...found];
}
