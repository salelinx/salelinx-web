import { describe, expect, it } from 'vitest';
import { DEFAULT_FEE_INPUTS, calculatePlatform } from '@/lib/calculators/fees';
import { projectYear } from '@/lib/calculators/project';

describe('projectYear', () => {
  const inputs = { ...DEFAULT_FEE_INPUTS, price: 20, itemCost: 5, packaging: 0.3 };

  it('multiplies one Vinted sale out to a year', () => {
    const sale = calculatePlatform('vinted', inputs);
    const p = projectYear(sale, inputs, { perMonth: 20, otherIncome: 28_000, region: 'ruk', year: '2026-27' });
    expect(p.sales).toBe(4_800);
    expect(p.costs).toBe(1_272);
    // Costs beat the £1,000 allowance: £3,528 taxed at 20%.
    expect(p.tax.deduction).toBe('costs');
    expect(p.tax.total).toBeCloseTo(705.6);
    expect(p.perSale).toBe(2.94);
  });

  it('counts Depop fees, and the label the buyer paid for, as costs', () => {
    const sale = calculatePlatform('depop', inputs);
    const p = projectYear(sale, inputs, { perMonth: 10, otherIncome: 0, region: 'ruk', year: '2026-27' });
    expect(p.sales).toBe(2_820);
    expect(p.costs).toBe(Math.round((sale.totalFees + 5.3 + 3.5) * 120 * 100) / 100);
  });

  it('counts postage the buyer paid you towards the trading allowance', () => {
    // 4 a month at £20 is £960, under £1,000; with £3.50 postage it is £1,128.
    const sale = calculatePlatform('depop', inputs);
    const p = projectYear(sale, inputs, { perMonth: 4, otherIncome: 28_000, region: 'ruk', year: '2026-27' });
    expect(p.sales).toBe(1_128);
    expect(p.tax.mustRegister).toBe(true);
  });

  it('owes nothing when the year stays under the allowance', () => {
    const sale = calculatePlatform('vinted', inputs);
    const p = projectYear(sale, inputs, { perMonth: 4, otherIncome: 28_000, region: 'ruk', year: '2026-27' });
    expect(p.sales).toBe(960);
    expect(p.tax.status).toBe('under-allowance');
    expect(p.perSale).toBe(0);
  });
});
