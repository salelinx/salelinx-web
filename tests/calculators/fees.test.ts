import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FEE_INPUTS,
  type FeeInputs,
  calculatePlatform,
  comparePlatforms,
  ebayBuyerProtectionFee,
  priceToKeep,
} from '@/lib/calculators/fees';

// Worked examples printed in the blog fee guides (content/blog/en/*-fees-uk.mdx).
// If one of these fails, the calculator and the guide disagree: fix whichever
// is out of date against the platform's own fee page.

const noPostage = (over: Partial<FeeInputs> = {}): FeeInputs => ({
  ...DEFAULT_FEE_INPUTS,
  itemCost: 0,
  packaging: 0,
  postage: 0,
  buyerPaysPostage: true,
  ...over,
});

describe('eBay Buyer Protection fee', () => {
  it.each([
    [5, 0.45],
    [10, 0.8],
    [20, 1.5],
    [50, 2.7],
    [56, 2.94],
    [100, 4.7],
    [4000, 86.7],
    [9000, 86.7],
  ])('£%d item costs the buyer £%d', (price, fee) => {
    expect(ebayBuyerProtectionFee(price)).toBe(fee);
  });

  it('is nothing on a £0 item', () => {
    expect(ebayBuyerProtectionFee(0)).toBe(0);
  });

  it('is paid by the buyer, so a private seller keeps the full price', () => {
    const r = calculatePlatform('ebay-private', noPostage({ price: 20 }));
    expect(r.keep).toBe(20);
    expect(r.buyerPays).toBe(21.5);
  });
});

describe('Depop', () => {
  it.each([
    [10, 0.59, 9.41, 8.21],
    [20, 0.88, 19.12, 16.72],
    [50, 1.75, 48.25, 42.25],
    [100, 3.2, 96.8, 84.8],
  ])('£%d: processing £%d, keep £%d, boosted £%d', (price, processing, keep, boosted) => {
    const r = calculatePlatform('depop', noPostage({ price }));
    expect(r.sellerFees[0].amount).toBe(processing);
    expect(r.keep).toBe(keep);
    expect(calculatePlatform('depop', noPostage({ price, depopBoosted: true })).keep).toBe(boosted);
  });

  it('charges processing on postage the buyer pays', () => {
    const r = calculatePlatform('depop', noPostage({ price: 20, postage: 3.5 }));
    // 2.9% of £23.50 + 30p
    expect(r.sellerFees[0].amount).toBe(0.98);
  });

  it('takes free postage out of your money', () => {
    const r = calculatePlatform('depop', noPostage({ price: 20, postage: 3.5, buyerPaysPostage: false }));
    expect(r.postageYouPay).toBe(3.5);
    expect(r.keep).toBe(15.62);
  });
});

describe('Vinted', () => {
  it('charges the seller nothing', () => {
    const r = calculatePlatform('vinted', noPostage({ price: 20 }));
    expect(r.totalFees).toBe(0);
    expect(r.keep).toBe(20);
  });

  it('matches the buyer totals seen on our own listings (5% + 70p)', () => {
    expect(calculatePlatform('vinted', noPostage({ price: 25 })).buyerPays).toBe(26.95);
    expect(calculatePlatform('vinted', noPostage({ price: 56 })).buyerPays).toBe(59.5);
  });

  it('gives the published range at £20', () => {
    const fee = calculatePlatform('vinted', noPostage({ price: 20 })).buyerFee;
    expect(fee.low).toBe(0.9);
    expect(fee.high).toBe(2.4);
  });

  it('never makes the seller pay postage', () => {
    const r = calculatePlatform('vinted', noPostage({ price: 20, postage: 3.5, buyerPaysPostage: false }));
    expect(r.postageYouPay).toBe(0);
    expect(r.notes.length).toBe(1);
  });
});

describe('eBay business seller', () => {
  it('works through the £20 jacket with £3.50 postage', () => {
    const r = calculatePlatform(
      'ebay-business',
      noPostage({ price: 20, postage: 3.5, vatRegistered: true }),
    );
    const byLabel = Object.fromEntries(r.sellerFees.map((f) => [f.label, f.amount]));
    expect(byLabel['Final value fee']).toBe(2.8);
    expect(byLabel['Regulatory operating fee']).toBe(0.08);
    expect(byLabel['Per-order fee']).toBe(0.4);
    expect(r.totalFees).toBe(3.28);
  });

  it('keeps £17.15 on £20 before VAT on fees', () => {
    expect(calculatePlatform('ebay-business', noPostage({ price: 20, vatRegistered: true })).keep).toBe(17.15);
  });

  it('adds 20% VAT on fees for sellers who are not VAT registered', () => {
    const r = calculatePlatform('ebay-business', noPostage({ price: 20, postage: 3.5 }));
    expect(r.sellerFees.at(-1)?.label).toBe('VAT on fees');
    expect(r.totalFees).toBe(3.94);
  });

  it('uses the 30p per-order fee at £10 or less', () => {
    const r = calculatePlatform('ebay-business', noPostage({ price: 10, vatRegistered: true }));
    expect(r.sellerFees.find((f) => f.label === 'Per-order fee')?.amount).toBe(0.3);
  });

  it('drops trainers to 7% from £100', () => {
    const fvf = (price: number) =>
      calculatePlatform('ebay-business', noPostage({ price, ebayCategory: 'trainers', vatRegistered: true }))
        .sellerFees[0].amount;
    expect(fvf(99)).toBe(11.78);
    expect(fvf(100)).toBe(7);
  });

  it('tiers handbags at £800', () => {
    const r = calculatePlatform('ebay-business', noPostage({ price: 1000, ebayCategory: 'bags', vatRegistered: true }));
    // 12.9% of £800 + 7% of £200
    expect(r.sellerFees[0].amount).toBe(117.2);
  });
});

describe('comparePlatforms', () => {
  it('ranks by what you keep, ties in the default order', () => {
    const ids = comparePlatforms(noPostage({ price: 20 })).map((r) => r.id);
    expect(ids.slice(0, 2)).toEqual(['vinted', 'ebay-private']);
    expect(ids.indexOf('depop')).toBeLessThan(ids.indexOf('ebay-business'));
  });

  it('subtracts item cost and packaging for profit', () => {
    const r = calculatePlatform('vinted', { ...DEFAULT_FEE_INPUTS, price: 20, itemCost: 5, packaging: 0.3 });
    expect(r.profit).toBe(14.7);
    expect(r.margin).toBeCloseTo(0.735);
  });
});

describe('priceToKeep', () => {
  it('finds the Depop price that keeps £20', () => {
    const inputs = noPostage();
    const price = priceToKeep('depop', 20, inputs);
    expect(calculatePlatform('depop', { ...inputs, price }).keep).toBeGreaterThanOrEqual(20);
    expect(calculatePlatform('depop', { ...inputs, price: price - 0.01 }).keep).toBeLessThan(20);
    expect(price).toBe(20.91);
  });

  it('is the target itself where there are no seller fees', () => {
    expect(priceToKeep('vinted', 20, noPostage())).toBe(20);
  });

  it('handles tiered eBay business fees', () => {
    const inputs = noPostage({ ebayCategory: 'bags' });
    const price = priceToKeep('ebay-business', 900, inputs);
    expect(calculatePlatform('ebay-business', { ...inputs, price }).keep).toBeGreaterThanOrEqual(900);
    expect(calculatePlatform('ebay-business', { ...inputs, price: price - 0.01 }).keep).toBeLessThan(900);
  });
});

describe('Etsy', () => {
  it('charges listing, transaction, processing and regulatory fees', () => {
    const r = calculatePlatform('etsy', noPostage({ price: 20, postage: 3.5, vatRegistered: true }));
    expect(r.sellerFees.map((f) => f.amount)).toEqual([0.16, 1.53, 1.14, 0.11]);
    expect(r.totalFees).toBe(2.94);
  });

  it('adds VAT on all fees when not VAT registered', () => {
    const r = calculatePlatform('etsy', noPostage({ price: 20, postage: 3.5 }));
    expect(r.sellerFees.at(-1)).toMatchObject({ label: 'VAT on fees', amount: 0.59 });
  });
});

describe('priceToKeep across the eBay per-order step', () => {
  it('finds the price below the £10 total where the 30p fee still applies', () => {
    // With £3.50 postage, £6.47 is a £9.97 order (30p per-order fee) and keeps
    // £4.65; above £10 the 40p fee means it takes until £6.62 to get there.
    const inputs = noPostage({ postage: 3.5, vatRegistered: false });
    expect(priceToKeep('ebay-business', 4.65, inputs)).toBe(6.47);
  });

  it('is never beaten by a cheaper penny price on any platform', () => {
    const settings = [noPostage(), noPostage({ postage: 3.5, vatRegistered: false }), noPostage({ postage: 3.5, buyerPaysPostage: false })];
    for (const inputs of settings) {
      for (const id of ['depop', 'ebay-business', 'etsy'] as const) {
        for (let target = 1; target <= 14; target += 0.53) {
          const price = priceToKeep(id, target, inputs);
          expect(calculatePlatform(id, { ...inputs, price }).keep).toBeGreaterThanOrEqual(target);
          for (let cents = 1; cents < Math.round(price * 100); cents++) {
            expect(calculatePlatform(id, { ...inputs, price: cents / 100 }).keep).toBeLessThan(target);
          }
        }
      }
    }
  });
});

describe('what-buyers-pay-vs-what-you-keep guide', () => {
  const guide = readFileSync('content/blog/en/what-buyers-pay-vs-what-you-keep.mdx', 'utf8');
  const gbp = (n: number) => `£${Number.isInteger(n) ? n : n.toFixed(2)}`;
  const row = (cells: string[]) => `[${cells.map((c) => `'${c}'`).join(', ')}],`;
  const ids = ['vinted', 'depop', 'ebay-private', 'ebay-business'] as const;

  it.each([5, 10, 15, 20, 30, 50, 75, 100, 150, 200])('prints the calculator rows for £%d', (price) => {
    const [vinted, depop, ebay, business] = ids.map((id) => calculatePlatform(id, noPostage({ price })));
    const { low, high } = vinted.buyerFee!;
    const range = `(${gbp(price + low)} to ${gbp(price + high)})`;

    expect(guide).toContain(
      row([
        gbp(price),
        `${gbp(vinted.buyerPays)} ${range}`,
        ...[depop, ebay, business].map((r) => gbp(r.buyerPays)),
      ]),
    );
    expect(guide).toContain(row([price, ...[vinted, depop, ebay, business].map((r) => r.keep)].map(gbp)));
  });

  it.each([10, 20, 50, 100])('prints what is left of a £%d budget', (budget) => {
    const keep = ids.map((id) => {
      let pence = budget * 100;
      while (calculatePlatform(id, noPostage({ price: pence / 100 })).buyerPays > budget) pence -= 1;
      return calculatePlatform(id, noPostage({ price: pence / 100 })).keep;
    });
    expect(guide).toContain(row([budget, ...keep].map(gbp)));
  });

  it('prints the price that keeps £20', () => {
    expect(guide).toContain(`**Depop:** ${gbp(priceToKeep('depop', 20, noPostage()))}.`);
    expect(guide).toContain(`**eBay as a business:** ${gbp(priceToKeep('ebay-business', 20, noPostage()))}.`);
  });
});
