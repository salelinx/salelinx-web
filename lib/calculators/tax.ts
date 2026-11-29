import { roundPence } from './money';

// UK tax on reselling profit for a sole trader. Covers Income Tax (England,
// Wales and Northern Ireland, or Scotland) and Class 4 National Insurance,
// with the trading allowance compared against actual costs. It leaves out
// Student Loan repayments, Marriage Allowance, pension relief, Gift Aid,
// savings and dividends, and assumes any other income is taxed through PAYE
// with a standard tax code. The page says so next to the result.
//
// Figures are per tax year from GOV.UK (sources in TAX_SOURCES), checked on
// TAX_CHECKED. The Personal Allowance, basic rate limit and Class 4 limits are
// frozen to 5 April 2031 (Budget November 2025). 2027 to 2028 reuses the 2026
// to 2027 rates because Budget 2026 changed none for trading income; Scotland
// sets its own 2027 to 2028 bands later, so those are marked provisional.
// When a new tax year's rates are confirmed, add it to TAX_YEARS and update
// tests/calculators/tax.test.ts.

export const TAX_CHECKED = '29 November 2026';

export type TaxYearId = '2025-26' | '2026-27' | '2027-28';
export type Region = 'ruk' | 'scotland';

interface Band {
  /** Upper edge of the band in taxable income (after Personal Allowance). */
  upTo: number | null;
  rate: number;
  name: string;
}

export interface TaxYear {
  id: TaxYearId;
  label: string;
  short: string;
  tradingAllowance: number;
  /** false while a figure is announced but not yet law. */
  allowanceInLaw: boolean;
  personalAllowance: number;
  taperFrom: number;
  bands: Record<Region, Band[]>;
  /** true when the Scottish bands are carried over from an earlier year. */
  scottishProvisional: boolean;
  class4: { lower: number; upper: number; main: number; additional: number };
  smallProfitsThreshold: number;
  /** Voluntary Class 2 National Insurance, per week. */
  class2Weekly: number;
  registerBy: string;
  fileAndPayBy: string;
  secondPaymentOnAccount: string;
}

const RUK_BANDS: Band[] = [
  { upTo: 37_700, rate: 0.2, name: 'Basic rate' },
  { upTo: 125_140, rate: 0.4, name: 'Higher rate' },
  { upTo: null, rate: 0.45, name: 'Additional rate' },
];

// Scottish bands are set in pounds of gross income on gov.scot; these are the
// same edges expressed in taxable income (gross minus the £12,570 allowance).
const SCOTLAND_2025_26: Band[] = [
  { upTo: 2_827, rate: 0.19, name: 'Starter rate' },
  { upTo: 14_921, rate: 0.2, name: 'Basic rate' },
  { upTo: 31_092, rate: 0.21, name: 'Intermediate rate' },
  { upTo: 62_430, rate: 0.42, name: 'Higher rate' },
  { upTo: 125_140, rate: 0.45, name: 'Advanced rate' },
  { upTo: null, rate: 0.48, name: 'Top rate' },
];

// gov.uk/scottish-income-tax, checked 29 November 2026: starter to £16,537,
// basic to £29,526, the rest unchanged from 2025 to 2026.
const SCOTLAND_2026_27: Band[] = [
  { upTo: 3_967, rate: 0.19, name: 'Starter rate' },
  { upTo: 16_956, rate: 0.2, name: 'Basic rate' },
  { upTo: 31_092, rate: 0.21, name: 'Intermediate rate' },
  { upTo: 62_430, rate: 0.42, name: 'Higher rate' },
  { upTo: 125_140, rate: 0.45, name: 'Advanced rate' },
  { upTo: null, rate: 0.48, name: 'Top rate' },
];

const CLASS4 = { lower: 12_570, upper: 50_270, main: 0.06, additional: 0.02 };

export const TAX_YEARS: TaxYear[] = [
  {
    id: '2025-26',
    label: '6 April 2025 to 5 April 2026',
    short: '2025 to 2026',
    tradingAllowance: 1_000,
    allowanceInLaw: true,
    personalAllowance: 12_570,
    taperFrom: 100_000,
    bands: { ruk: RUK_BANDS, scotland: SCOTLAND_2025_26 },
    scottishProvisional: false,
    class4: CLASS4,
    smallProfitsThreshold: 6_845,
    class2Weekly: 3.5,
    registerBy: '5 October 2026',
    fileAndPayBy: '31 January 2027',
    secondPaymentOnAccount: '31 July 2027',
  },
  {
    id: '2026-27',
    label: '6 April 2026 to 5 April 2027',
    short: '2026 to 2027',
    tradingAllowance: 1_000,
    allowanceInLaw: true,
    personalAllowance: 12_570,
    taperFrom: 100_000,
    bands: { ruk: RUK_BANDS, scotland: SCOTLAND_2026_27 },
    scottishProvisional: false,
    class4: CLASS4,
    smallProfitsThreshold: 7_105,
    class2Weekly: 3.65,
    registerBy: '5 October 2027',
    fileAndPayBy: '31 January 2028',
    secondPaymentOnAccount: '31 July 2028',
  },
  {
    id: '2027-28',
    label: '6 April 2027 to 5 April 2028',
    short: '2027 to 2028',
    tradingAllowance: 3_000,
    allowanceInLaw: false,
    personalAllowance: 12_570,
    taperFrom: 100_000,
    bands: { ruk: RUK_BANDS, scotland: SCOTLAND_2026_27 },
    scottishProvisional: true,
    class4: CLASS4,
    smallProfitsThreshold: 7_355,
    class2Weekly: 3.8,
    registerBy: '5 October 2028',
    fileAndPayBy: '31 January 2029',
    secondPaymentOnAccount: '31 July 2029',
  },
];

export const CURRENT_TAX_YEAR: TaxYearId = '2026-27';

export function getTaxYear(id: TaxYearId): TaxYear {
  return TAX_YEARS.find((y) => y.id === id) ?? TAX_YEARS[1];
}

export interface TaxInputs {
  /** 'own' = clearing out your own things; 'trading' = buying or making to sell. */
  selling: 'own' | 'trading';
  year: TaxYearId;
  region: Region;
  /** Everything buyers paid you this tax year, across every platform. */
  sales: number;
  /** Stock, postage, packaging and platform fees for the same year. */
  costs: number;
  /** Salary, pension or other income before tax, for the whole year. */
  otherIncome: number;
}

export const DEFAULT_TAX_INPUTS: TaxInputs = {
  selling: 'trading',
  year: CURRENT_TAX_YEAR,
  region: 'ruk',
  sales: 6_000,
  costs: 2_200,
  otherIncome: 28_000,
};

export function personalAllowanceFor(year: TaxYear, totalIncome: number): number {
  const reduction = Math.max(0, (totalIncome - year.taperFrom) / 2);
  return Math.max(0, year.personalAllowance - reduction);
}

export interface BandSlice {
  name: string;
  rate: number;
  amount: number;
  tax: number;
}

/** Income Tax on a year's total non-savings income, with the band slices. */
export function incomeTax(
  year: TaxYear,
  region: Region,
  totalIncome: number,
): { tax: number; slices: BandSlice[]; allowance: number } {
  const allowance = personalAllowanceFor(year, totalIncome);
  const taxable = Math.max(0, totalIncome - allowance);
  const slices: BandSlice[] = [];
  let floor = 0;
  for (const band of year.bands[region]) {
    const ceiling = band.upTo ?? Infinity;
    if (taxable <= floor) break;
    const amount = Math.min(taxable, ceiling) - floor;
    slices.push({ name: band.name, rate: band.rate, amount, tax: amount * band.rate });
    floor = ceiling;
  }
  return { tax: slices.reduce((s, b) => s + b.tax, 0), slices, allowance };
}

export function class4Nic(year: TaxYear, profit: number): { total: number; main: number; additional: number } {
  const { lower, upper, main, additional } = year.class4;
  const mainPart = Math.max(0, Math.min(profit, upper) - lower) * main;
  const addPart = Math.max(0, profit - upper) * additional;
  return { total: mainPart + addPart, main: mainPart, additional: addPart };
}

/**
 * The Income Tax the extra profit costs: tax on everything minus tax on the
 * other income alone. The slices are only the part of each band the profit
 * lands in, which is what the breakdown shows.
 */
function marginalIncomeTax(year: TaxYear, region: Region, other: number, profit: number) {
  const without = incomeTax(year, region, other);
  const withProfit = incomeTax(year, region, other + profit);
  const slices: BandSlice[] = [];
  for (const slice of withProfit.slices) {
    const before = without.slices.find((s) => s.name === slice.name);
    const amount = slice.amount - (before?.amount ?? 0);
    if (amount > 0.004) slices.push({ ...slice, amount, tax: amount * slice.rate });
  }
  const allowanceLost = without.allowance - withProfit.allowance;
  return {
    tax: withProfit.tax - without.tax,
    taxOnOther: without.tax,
    slices,
    allowanceLost,
  };
}

export type Deduction = 'allowance' | 'costs';

export interface TaxResult {
  status: 'own-things' | 'under-allowance' | 'loss' | 'taxable';
  year: TaxYear;
  /** Profit after costs, before any allowance. */
  profit: number;
  deduction: Deduction | null;
  deductionAmount: number;
  /** How much more tax the other deduction would cost. 0 if equal. */
  deductionSaving: number;
  taxableProfit: number;
  incomeTax: number;
  slices: BandSlice[];
  allowanceLost: number;
  class4: number;
  class4Main: number;
  class4Additional: number;
  /** Income Tax plus Class 4 on the reselling. What to set aside. */
  total: number;
  /** Share of the profit (after costs) that goes in tax. */
  shareOfProfit: number;
  mustRegister: boolean;
  paymentsOnAccount: { due: boolean; each: number; firstBill: number };
  /** Profit below the Small Profits Threshold: no automatic NI credit. */
  belowSmallProfits: boolean;
  mtdFrom: string | null;
  overVatThreshold: boolean;
}

function mtdStart(year: TaxYearId, turnover: number): string | null {
  // Qualifying income is turnover before costs. Thresholds by year from GOV.UK.
  if (year === '2025-26' && turnover > 30_000) return '6 April 2027';
  if (year === '2026-27' && turnover > 20_000) return '6 April 2028';
  if (year === '2027-28' && turnover > 20_000) return '6 April 2029';
  return null;
}

export function calculateTax(inputs: TaxInputs): TaxResult {
  const year = getTaxYear(inputs.year);
  const sales = Math.max(0, inputs.sales);
  const costs = Math.max(0, inputs.costs);
  const other = Math.max(0, inputs.otherIncome);
  const profit = sales - costs;

  const empty = {
    year,
    profit,
    deduction: null,
    deductionAmount: 0,
    deductionSaving: 0,
    taxableProfit: 0,
    incomeTax: 0,
    slices: [],
    allowanceLost: 0,
    class4: 0,
    class4Main: 0,
    class4Additional: 0,
    total: 0,
    shareOfProfit: 0,
    paymentsOnAccount: { due: false, each: 0, firstBill: 0 },
    belowSmallProfits: false,
    mtdFrom: null,
    overVatThreshold: false,
  } satisfies Omit<TaxResult, 'status' | 'mustRegister'>;

  if (inputs.selling === 'own') {
    return { ...empty, status: 'own-things', mustRegister: false };
  }
  if (sales <= year.tradingAllowance) {
    return { ...empty, status: 'under-allowance', mustRegister: false };
  }

  const taxFor = (taxable: number) => {
    const it = marginalIncomeTax(year, inputs.region, other, taxable);
    const ni = class4Nic(year, taxable);
    // Rounded part by part, so "set aside" always equals the two lines above it.
    return { it, ni, total: roundPence(it.tax) + roundPence(ni.total) };
  };

  const viaAllowance = Math.max(0, sales - year.tradingAllowance);
  const viaCosts = Math.max(0, sales - costs);
  const deduction: Deduction = viaAllowance <= viaCosts ? 'allowance' : 'costs';
  const taxableProfit = deduction === 'allowance' ? viaAllowance : viaCosts;
  const chosen = taxFor(taxableProfit);
  const alternative = taxFor(deduction === 'allowance' ? viaCosts : viaAllowance);

  const total = chosen.total;
  const base = {
    ...empty,
    deduction,
    deductionAmount: deduction === 'allowance' ? year.tradingAllowance : costs,
    deductionSaving: roundPence(Math.max(0, alternative.total - total)),
    taxableProfit,
    incomeTax: roundPence(chosen.it.tax),
    slices: chosen.it.slices,
    allowanceLost: chosen.it.allowanceLost,
    class4: roundPence(chosen.ni.total),
    class4Main: roundPence(chosen.ni.main),
    class4Additional: roundPence(chosen.ni.additional),
    total: roundPence(total),
    shareOfProfit: profit > 0 ? total / profit : 0,
    belowSmallProfits: taxableProfit < year.smallProfitsThreshold,
    mtdFrom: mtdStart(year.id, sales),
    overVatThreshold: sales > 90_000,
  };

  // Payments on account: due when the Self Assessment bill is £1,000 or more
  // and less than 80% of the year's total tax was collected through PAYE.
  const saBill = total;
  const allTax = chosen.it.taxOnOther + total;
  const poaDue = saBill >= 1_000 && (allTax === 0 || chosen.it.taxOnOther / allTax < 0.8);
  const each = poaDue ? roundPence(saBill / 2) : 0;

  return {
    ...base,
    status: profit <= 0 && taxableProfit === 0 ? 'loss' : 'taxable',
    mustRegister: true,
    paymentsOnAccount: {
      due: poaDue,
      each,
      firstBill: roundPence(saBill + each),
    },
  };
}

export const TAX_SOURCES = {
  incomeTax: 'https://www.gov.uk/income-tax-rates',
  scottish: 'https://www.gov.uk/scottish-income-tax',
  class4: 'https://www.gov.uk/self-employed-national-insurance-rates',
  tradingAllowance: 'https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income',
  allowanceRise:
    'https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance',
  platforms: 'https://www.gov.uk/guidance/selling-goods-or-services-on-a-digital-platform',
  checker:
    'https://www.gov.uk/guidance/check-if-you-need-to-tell-hmrc-about-your-income-from-online-platforms',
  paymentsOnAccount: 'https://www.gov.uk/understand-self-assessment-bill/payments-on-account',
  register: 'https://www.gov.uk/register-for-self-assessment',
  mtd: 'https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax',
} as const;
