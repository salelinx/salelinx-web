import type { FeeInputs, PlatformResult } from './fees';
import { roundPence } from './money';
import { calculateTax, type Region, type TaxResult, type TaxYearId } from './tax';

// Turns one sale into a year of the same sale, so the fee calculator can show
// what the tax on it would be. Sales are everything buyers paid you, which
// includes postage they paid you on every platform except Vinted (Vinted
// takes the postage itself and hands you a label). That postage then comes
// back off as the label's cost, so it moves sales, not profit: it matters for
// whether you are over the trading allowance.

export interface YearProjection {
  sales: number;
  costs: number;
  profit: number;
  tax: TaxResult;
  /** Tax to set aside from each sale, spread evenly. */
  perSale: number;
}

export function projectYear(
  sale: PlatformResult,
  inputs: FeeInputs,
  options: { perMonth: number; otherIncome: number; region: Region; year: TaxYearId },
): YearProjection {
  const count = Math.max(0, Math.round(options.perMonth)) * 12;
  const postageIn = inputs.buyerPaysPostage && sale.id !== 'vinted' ? inputs.postage : 0;
  const sales = roundPence((inputs.price + postageIn) * count);
  const costsPerSale =
    sale.totalFees + sale.postageYouPay + postageIn + inputs.itemCost + inputs.packaging;
  const costs = roundPence(costsPerSale * count);
  const tax = calculateTax({
    selling: 'trading',
    year: options.year,
    region: options.region,
    sales,
    costs,
    otherIncome: options.otherIncome,
  });
  return {
    sales,
    costs,
    profit: roundPence(sales - costs),
    tax,
    perSale: count > 0 ? roundPence(tax.total / count) : 0,
  };
}
