import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TAX_INPUTS,
  type TaxInputs,
  calculateTax,
  class4Nic,
  getTaxYear,
  incomeTax,
} from '@/lib/calculators/tax';

const inputs = (over: Partial<TaxInputs>): TaxInputs => ({
  ...DEFAULT_TAX_INPUTS,
  otherIncome: 0,
  ...over,
});

describe('trading allowance or costs', () => {
  // The two sellers in content/blog/en/self-assessment-for-online-sellers.mdx.
  it('Seller A (£2,400 sales, £700 costs) claims the allowance: £1,400 taxable', () => {
    const r = calculateTax(inputs({ sales: 2_400, costs: 700 }));
    expect(r.deduction).toBe('allowance');
    expect(r.taxableProfit).toBe(1_400);
  });

  it('Seller B (£2,400 sales, £1,500 costs) claims costs: £900 taxable', () => {
    const r = calculateTax(inputs({ sales: 2_400, costs: 1_500 }));
    expect(r.deduction).toBe('costs');
    expect(r.taxableProfit).toBe(900);
  });

  // The two sellers in content/blog/en/side-hustle-tax-3000-trading-allowance.mdx.
  it('from 2027-28, £2,800 of sales is under the £3,000 allowance', () => {
    const r = calculateTax(inputs({ year: '2027-28', sales: 2_800, costs: 1_200 }));
    expect(r.status).toBe('under-allowance');
    expect(r.mustRegister).toBe(false);
  });

  it('from 2027-28, £3,400 of sales and £1,800 costs leaves £400 taxable', () => {
    const r = calculateTax(inputs({ year: '2027-28', sales: 3_400, costs: 1_800 }));
    expect(r.deduction).toBe('allowance');
    expect(r.taxableProfit).toBe(400);
  });

  it('counts the allowance against sales, not profit', () => {
    // £1,300 of sales with £600 of costs: profit £700, but over the £1,000 line.
    const r = calculateTax(inputs({ sales: 1_300, costs: 600 }));
    expect(r.mustRegister).toBe(true);
    expect(r.taxableProfit).toBe(300);
  });

  it('reports a loss when costs exceed sales', () => {
    const r = calculateTax(inputs({ sales: 1_500, costs: 2_000 }));
    expect(r.status).toBe('loss');
    expect(r.total).toBe(0);
  });

  it('owes nothing on your own things', () => {
    const r = calculateTax(inputs({ selling: 'own', sales: 9_000 }));
    expect(r.status).toBe('own-things');
    expect(r.total).toBe(0);
  });
});

describe('Income Tax, England, Wales and Northern Ireland', () => {
  const year = getTaxYear('2026-27');

  it('stays inside the basic rate band', () => {
    const r = calculateTax(inputs({ sales: 12_000, costs: 2_000, otherIncome: 28_000 }));
    expect(r.incomeTax).toBe(2_000);
    expect(r.class4).toBe(0);
  });

  it('splits profit across basic and higher rate', () => {
    const r = calculateTax(inputs({ sales: 12_000, costs: 2_000, otherIncome: 45_000 }));
    expect(r.incomeTax).toBe(2_946);
    expect(r.slices.map((s) => [s.name, Math.round(s.amount)])).toEqual([
      ['Basic rate', 5_270],
      ['Higher rate', 4_730],
    ]);
  });

  it('withdraws the Personal Allowance above £100,000', () => {
    expect(incomeTax(year, 'ruk', 110_000).allowance).toBe(7_570);
    const r = calculateTax(inputs({ sales: 20_000, costs: 5_000, otherIncome: 95_000 }));
    expect(r.allowanceLost).toBe(5_000);
    expect(r.incomeTax).toBe(8_000);
  });

  it('charges Class 4 at 6% then 2%', () => {
    expect(class4Nic(year, 20_000).total).toBeCloseTo(445.8);
    expect(class4Nic(year, 60_000).total).toBeCloseTo(37_700 * 0.06 + 9_730 * 0.02);
    expect(class4Nic(year, 12_000).total).toBe(0);
  });
});

describe('payments on account', () => {
  it('adds half the bill again when nothing is taxed through PAYE', () => {
    const r = calculateTax(inputs({ sales: 30_000, costs: 10_000 }));
    expect(r.incomeTax).toBe(1_486);
    expect(r.class4).toBe(445.8);
    expect(r.total).toBe(1_931.8);
    expect(r.paymentsOnAccount).toEqual({ due: true, each: 965.9, firstBill: 2_897.7 });
  });

  it('is not due when 80% or more of your tax is collected through PAYE', () => {
    const r = calculateTax(inputs({ sales: 8_000, costs: 2_000, otherIncome: 60_000 }));
    expect(r.total).toBeGreaterThanOrEqual(1_000);
    expect(r.paymentsOnAccount.due).toBe(false);
  });

  it('is not due on a bill under £1,000', () => {
    const r = calculateTax(inputs({ sales: 4_000, costs: 1_000, otherIncome: 28_000 }));
    expect(r.total).toBeLessThan(1_000);
    expect(r.paymentsOnAccount.due).toBe(false);
  });
});

describe('Scotland', () => {
  it('uses the 2026-27 starter and basic bands', () => {
    // £20,000 profit, no other income: £7,430 taxable.
    const r = calculateTax(inputs({ region: 'scotland', sales: 25_000, costs: 5_000 }));
    expect(r.slices.map((s) => s.name)).toEqual(['Starter rate', 'Basic rate']);
    expect(r.incomeTax).toBe(1_446.33);
  });

  it('reaches the 42% higher rate above £43,662', () => {
    const r = calculateTax(inputs({ region: 'scotland', sales: 12_000, costs: 2_000, otherIncome: 40_000 }));
    expect(r.slices.map((s) => [s.name, Math.round(s.amount)])).toEqual([
      ['Intermediate rate', 3_662],
      ['Higher rate', 6_338],
    ]);
  });
});

describe('rounding', () => {
  it('sets aside exactly the Income Tax plus National Insurance it shows', () => {
    const cases: Partial<TaxInputs>[] = [
      { region: 'scotland', sales: 13_594.69, costs: 0, otherIncome: 28_000 },
      { sales: 33_333.33, costs: 1_111.11, otherIncome: 41_234.56 },
      { sales: 77_777.77, costs: 3_333.33, otherIncome: 99_999.99 },
    ];
    for (const c of cases) {
      const r = calculateTax(inputs(c));
      expect(r.total).toBe(Math.round((r.incomeTax + r.class4) * 100) / 100);
    }
  });

  it('owes nothing when the profit fits inside the Personal Allowance', () => {
    const r = calculateTax(inputs({ sales: 6_000, costs: 1_000, otherIncome: 0 }));
    expect(r.status).toBe('taxable');
    expect(r.mustRegister).toBe(true);
    expect(r.total).toBe(0);
  });
});
