// The affiliate program's money rules (docs/AFFILIATES.md, migration 074).
//
// stripe-webhook records each commission line with the helpers in
// supabase/functions/_shared/affiliates.ts, and the console works out what is
// owed with lib/admin/affiliates.ts. Both are pinned here, along with the
// places the same numbers are written twice (the website's copy of the code
// shape, the discount, the rate and the hold).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  AFFILIATE_CODE_RE,
  AFFILIATE_COUPON,
  DEFAULT_COMMISSION_BP,
  affiliateCommission,
  affiliateReversal,
  commissionBase,
  commissionPercentToBp,
  invoiceTax,
  normaliseAffiliateCode,
  promotionCodeIds,
} from "../supabase/functions/_shared/affiliates";
import {
  AFFILIATE_DEFAULT_PERCENT,
  AFFILIATE_DISCOUNT_PERCENT,
  AFFILIATE_HOLD_DAYS,
  AFFILIATE_LINK_SHAPE,
  affiliateMonthlyEarning,
} from "@/lib/affiliates";
import { TIER_PRICES } from "@/lib/pricing";
import {
  affiliateLink,
  affiliateStatementCsv,
  affiliateTotals,
  customerNumbers,
  decimal,
  lineStatus,
  ratePercent,
  type AffiliateDetail,
  type AffiliateLine,
} from "@/lib/admin/affiliates";

const migration = readFileSync(
  new URL("../supabase/migrations/074_affiliates.sql", import.meta.url),
  "utf8",
);

describe("codes", () => {
  it("normalises what people type", () => {
    expect(normaliseAffiliateCode("jane20")).toBe("JANE20");
    expect(normaliseAffiliateCode(" Jane-20 ")).toBe("JANE20");
    expect(normaliseAffiliateCode("ab")).toBeNull();
    expect(normaliseAffiliateCode("A".repeat(21))).toBeNull();
    expect(normaliseAffiliateCode("---")).toBeNull();
    expect(normaliseAffiliateCode(42)).toBeNull();
  });

  it("agrees with the website's link shape and the database's check", () => {
    for (const code of ["JANE20", "abc", "A1B2C3D4E5F6G7H8I9J0"]) {
      expect(AFFILIATE_LINK_SHAPE.test(code)).toBe(true);
      expect(AFFILIATE_CODE_RE.test(code.toUpperCase())).toBe(true);
    }
    for (const code of ["ab", "JANE-20", "A".repeat(21)]) {
      expect(AFFILIATE_LINK_SHAPE.test(code)).toBe(false);
    }
    expect(migration).toContain("CHECK (code ~ '^[A-Z0-9]{3,20}$')");
  });
});

describe("rates", () => {
  it("reads a percentage into basis points", () => {
    expect(commissionPercentToBp("30")).toBe(3000);
    expect(commissionPercentToBp(27.5)).toBe(2750);
    expect(commissionPercentToBp("12.34")).toBe(1234);
    expect(commissionPercentToBp("12.345")).toBeNull();
    expect(commissionPercentToBp("0")).toBeNull();
    expect(commissionPercentToBp("101")).toBeNull();
    expect(commissionPercentToBp("")).toBeNull();
    expect(commissionPercentToBp("abc")).toBeNull();
  });

  it("says the same numbers everywhere they are written", () => {
    expect(DEFAULT_COMMISSION_BP).toBe(AFFILIATE_DEFAULT_PERCENT * 100);
    expect(migration).toContain(`commission_bp INTEGER NOT NULL DEFAULT ${DEFAULT_COMMISSION_BP}`);
    expect(AFFILIATE_COUPON.percent_off).toBe(AFFILIATE_DISCOUNT_PERCENT);
    expect(migration).toContain(`SELECT INTERVAL '${AFFILIATE_HOLD_DAYS} days';`);
  });

  it("discounts one paid month, trial or not", () => {
    // `once` would be spent on a trial's zero invoice.
    expect(AFFILIATE_COUPON.duration).toBe("repeating");
    expect(AFFILIATE_COUPON.duration_in_months).toBe(1);
  });
});

describe("commission", () => {
  it("is 30% of what Stripe settled after its fee", () => {
    // £7.99 Starter: Stripe UK card fee 1.5% + 20p = 32p, net 767.
    const base = commissionBase(767, 799, 0);
    expect(base).toBe(767);
    expect(affiliateCommission(base, 3000)).toBe(230);
    // With the 20% first-month discount: £6.39, fee 30p, net 609.
    expect(affiliateCommission(commissionBase(609, 639, 0), 3000)).toBe(183);
  });

  it("shows the same earnings on /affiliates", () => {
    expect(affiliateMonthlyEarning(TIER_PRICES.starter.gbp)).toBe("£2.30");
    expect(affiliateMonthlyEarning(TIER_PRICES.pro.gbp)).toBe("£4.37");
    expect(affiliateMonthlyEarning(TIER_PRICES.business.gbp)).toBe("£7.33");
  });

  it("leaves the VAT share out of the base", () => {
    // £9.59 paid of which £1.60 VAT; 900 settled after the fee.
    expect(commissionBase(900, 959, 160)).toBe(Math.round((900 * 799) / 959));
    expect(commissionBase(900, 959, 959)).toBe(0);
    expect(commissionBase(900, 0, 0)).toBe(900);
  });

  it("never goes negative or above the rate", () => {
    expect(affiliateCommission(-50, 3000)).toBe(0);
    expect(affiliateCommission(1000, 20000)).toBe(1000);
    expect(affiliateCommission(1000, 0)).toBe(0);
  });

  it("reads tax from either API version's field", () => {
    expect(invoiceTax({ tax: 160 })).toBe(160);
    expect(invoiceTax({ total_tax_amounts: [{ amount: 100 }, { amount: 60 }] })).toBe(160);
    expect(invoiceTax({ total_taxes: [{ amount: 40 }] })).toBe(40);
    expect(invoiceTax({})).toBe(0);
    expect(invoiceTax(null)).toBe(0);
  });
});

describe("reversals", () => {
  it("take back the refunded share", () => {
    expect(affiliateReversal(230, 799, 799)).toBe(230);
    expect(affiliateReversal(230, 799, 400)).toBe(Math.round((230 * 400) / 799));
    expect(affiliateReversal(230, 799, 0)).toBe(0);
  });

  it("never take back more than the commission", () => {
    expect(affiliateReversal(230, 799, 5000)).toBe(230);
    expect(affiliateReversal(230, 0, 10)).toBe(230);
    expect(affiliateReversal(0, 799, 799)).toBe(0);
  });
});

describe("promotionCodeIds", () => {
  it("finds the code on any shape it can arrive in", () => {
    expect(promotionCodeIds({ discounts: [{ coupon: "c", promotion_code: "promo_a" }] })).toEqual(["promo_a"]);
    expect(
      promotionCodeIds({
        total_details: { breakdown: { discounts: [{ amount: 160, discount: { promotion_code: "promo_b" } }] } },
      }),
    ).toEqual(["promo_b"]);
    expect(promotionCodeIds({ discount: { promotion_code: { id: "promo_c" } } })).toEqual(["promo_c"]);
  });

  it("dedupes across sources and ignores what is not a promotion code", () => {
    const session = { discounts: [{ promotion_code: "promo_a" }, { coupon: "referral" }] };
    const subscription = { discount: { promotion_code: "promo_a" }, discounts: ["di_123"] };
    expect(promotionCodeIds(session, subscription, null, "x")).toEqual(["promo_a"]);
    expect(promotionCodeIds({})).toEqual([]);
  });
});

function line(over: Partial<AffiliateLine>): AffiliateLine {
  return {
    id: "l1",
    stripe_customer_id: "cus_A",
    tier_id: "starter",
    paid_at: "2026-10-01T10:00:00Z",
    matures_at: "2026-10-31T10:00:00Z",
    invoice_currency: "gbp",
    amount_paid: 799,
    tax_amount: 0,
    currency: "gbp",
    gross_amount: 799,
    fee_amount: 32,
    net_amount: 767,
    base_amount: 767,
    commission_bp: 3000,
    commission_amount: 230,
    reversed_amount: 0,
    paid_out: 0,
    payout_ids: [],
    ...over,
  };
}

const NOW = Date.parse("2026-11-15T00:00:00Z");

describe("line status", () => {
  it("follows the hold, payouts and reversals", () => {
    expect(lineStatus(line({}), NOW)).toBe("owed");
    expect(lineStatus(line({ matures_at: "2026-11-20T00:00:00Z" }), NOW)).toBe("in_hold");
    expect(lineStatus(line({ paid_out: 230 }), NOW)).toBe("paid");
    expect(lineStatus(line({ reversed_amount: 230 }), NOW)).toBe("reversed");
    expect(lineStatus(line({ paid_out: 230, reversed_amount: 230 }), NOW)).toBe("owes_back");
    expect(lineStatus(line({ currency: "eur" }), NOW)).toBe("other_currency");
  });
});

describe("totals", () => {
  it("split into owed and in hold, with a refund after payout coming off", () => {
    const lines = [
      line({ id: "a", paid_out: 230 }),
      line({ id: "b", reversed_amount: 230, paid_out: 230 }),
      line({ id: "c" }),
      line({ id: "d", paid_at: "2026-11-01T00:00:00Z", matures_at: "2026-12-01T00:00:00Z" }),
      line({ id: "e", currency: "eur" }),
    ];
    const payouts = [
      { id: "p", amount: 460, currency: "gbp", paid_on: "2026-11-01", reference: null, created_at: "", lines: 2 },
    ];
    const t = affiliateTotals(lines, payouts, NOW);
    expect(t.owed).toBe(230 - 230);
    expect(t.inHold).toBe(230);
    expect(t.earned).toBe(230 + 0 + 230 + 230);
    expect(t.paid).toBe(460);
    expect(t.nextMaturesAt).toBe("2026-12-01T00:00:00Z");
  });
});

describe("statement", () => {
  const detail: AffiliateDetail = {
    affiliate: {
      id: "x",
      name: "Jane Example",
      contact_email: "jane@example.com",
      code: "JANE20",
      active: true,
      commission_bp: 3000,
      has_promotion_code: true,
      notes: null,
      created_at: "2026-09-01T00:00:00Z",
      customers: 2,
    },
    now: "2026-11-15T00:00:00Z",
    hold_days: 30,
    lines: [
      line({ id: "2", stripe_customer_id: "cus_B", paid_at: "2026-10-05T00:00:00Z" }),
      line({ id: "1", stripe_customer_id: "cus_A", paid_at: "2026-10-01T00:00:00Z", reversed_amount: 230 }),
      line({ id: "3", stripe_customer_id: "cus_A", paid_at: "2026-11-01T00:00:00Z", matures_at: "2026-12-01T00:00:00Z" }),
    ],
    payouts: [],
  };

  it("numbers customers by first payment", () => {
    const n = customerNumbers(detail.lines);
    expect(n.get("cus_A")).toBe(1);
    expect(n.get("cus_B")).toBe(2);
  });

  it("never names a customer or carries a Stripe id", () => {
    const csv = affiliateStatementCsv(detail, NOW);
    expect(csv).not.toMatch(/cus_|in_|ch_|@/);
    const rows = csv.trim().split("\r\n");
    expect(rows).toHaveLength(4);
    expect(rows[1]).toContain("2026-10-01,Customer 1,starter,7.99,GBP,7.67,30%,2.30,2.30,0.00,Refunded");
    expect(rows[2]).toContain("Customer 2");
    expect(rows[3]).toContain("In hold,2026-12-01");
  });

  it("writes amounts as plain decimals", () => {
    expect(decimal(0)).toBe("0.00");
    expect(decimal(5)).toBe("0.05");
    expect(decimal(1234)).toBe("12.34");
    expect(decimal(-230)).toBe("-2.30");
  });
});

describe("display", () => {
  it("formats rates and links", () => {
    expect(ratePercent(3000)).toBe("30%");
    expect(ratePercent(2750)).toBe("27.5%");
    expect(affiliateLink("JANE20", "https://salelinx.com/")).toBe("https://salelinx.com/p/JANE20");
  });
});

describe("migration 074", () => {
  it("refuses to pay a line twice or reverse more than it earned", () => {
    expect(migration).toContain("stripe_invoice_id TEXT NOT NULL UNIQUE");
    expect(migration).toContain("CHECK (reversed_amount BETWEEN 0 AND commission_amount)");
  });

  it("keeps commission records when a customer deletes their account", () => {
    expect(migration).toMatch(/affiliate_commissions[\s\S]*user_id UUID REFERENCES auth\.users\(id\) ON DELETE SET NULL/);
    expect(migration).toMatch(/affiliate_customers \([\s\S]*?user_id UUID NOT NULL REFERENCES auth\.users\(id\) ON DELETE CASCADE/);
  });
});
