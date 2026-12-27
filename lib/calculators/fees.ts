import { roundPence } from './money';

// Marketplace fee maths for UK sellers. Every rate here comes from the
// platform's own fee page, and the same figures are quoted (with sources) in
// the blog fee guides: content/blog/en/vinted-fees-uk.mdx, depop-fees-uk.mdx
// and ebay-fees-uk.mdx. When a platform changes its fees, update the guide,
// this file and FEES_CHECKED together. tests/calculators/fees.test.ts pins the
// worked examples those guides print.

export const FEES_CHECKED = '27 December 2026';

export type PlatformId = 'vinted' | 'depop' | 'ebay-private' | 'ebay-business' | 'etsy';

export const PLATFORM_ORDER: PlatformId[] = [
  'vinted',
  'ebay-private',
  'depop',
  'ebay-business',
  'etsy',
];

export type EbayCategoryId =
  | 'clothing'
  | 'trainers'
  | 'bags'
  | 'jewellery'
  | 'watches'
  | 'collectables'
  | 'books'
  | 'other';

type Tier = { upTo: number | null; rate: number };

export const EBAY_CATEGORIES: {
  id: EbayCategoryId;
  label: string;
  /** Short enough for the dropdown at its narrowest. */
  option: string;
  summary: string;
  tiers: Tier[];
}[] = [
  { id: 'clothing', label: 'Clothes, shoes and accessories', option: 'Clothing and shoes, 11.9%', summary: '11.9%', tiers: [{ upTo: null, rate: 0.119 }] },
  // Trainers drop to 7% on the whole sale once the item price is £100 or more;
  // handled in ebayFinalValueFee rather than as a tier.
  { id: 'trainers', label: 'Trainers', option: 'Trainers, 11.9% (7% from £100)', summary: '11.9%, or 7% from £100', tiers: [{ upTo: null, rate: 0.119 }] },
  {
    id: 'bags',
    label: "Women's bags and handbags",
    option: 'Handbags, 12.9% (7% over £800)',
    summary: '12.9% up to £800, then 7%',
    tiers: [
      { upTo: 800, rate: 0.129 },
      { upTo: null, rate: 0.07 },
    ],
  },
  {
    id: 'jewellery',
    label: 'Jewellery (not watches)',
    option: 'Jewellery, 14.9% (4% over £1,000)',
    summary: '14.9% up to £1,000, then 4%',
    tiers: [
      { upTo: 1000, rate: 0.149 },
      { upTo: null, rate: 0.04 },
    ],
  },
  {
    id: 'watches',
    label: 'Watches, parts and accessories',
    option: 'Watches, 12.9% (3% over £750)',
    summary: '12.9% up to £750, then 3%',
    tiers: [
      { upTo: 750, rate: 0.129 },
      { upTo: null, rate: 0.03 },
    ],
  },
  { id: 'collectables', label: 'Collectables and toys', option: 'Collectables and toys, 10.9%', summary: '10.9%', tiers: [{ upTo: null, rate: 0.109 }] },
  { id: 'books', label: 'Books, music and films', option: 'Books, music and films, 9.9%', summary: '9.9%', tiers: [{ upTo: null, rate: 0.099 }] },
  { id: 'other', label: 'Crafts, pet supplies and job lots', option: 'Crafts, pets, job lots, 12.9%', summary: '12.9%', tiers: [{ upTo: null, rate: 0.129 }] },
];

export interface FeeInputs {
  /** The price you list the item at. */
  price: number;
  /** What you paid for the item. 0 for something you already owned. */
  itemCost: number;
  /** Cost of the postage label. */
  postage: number;
  /** Buyer pays postage (the usual case) or you offer free postage. */
  buyerPaysPostage: boolean;
  /** Mailing bag, tissue, tape: anything else per item. */
  packaging: number;
  ebayCategory: EbayCategoryId;
  /** VAT-registered sellers reclaim the VAT eBay and Etsy add to fees. */
  vatRegistered: boolean;
  /** Depop: the buyer came through a boosted listing. */
  depopBoosted: boolean;
  /** eBay Promoted Listings general ad rate, 0 to 1. 0 means not promoted. */
  ebayAdRate: number;
  /** Etsy: the order came through an Etsy Offsite Ad. */
  etsyOffsiteAd: boolean;
}

export const DEFAULT_FEE_INPUTS: FeeInputs = {
  price: 20,
  itemCost: 5,
  postage: 3.5,
  buyerPaysPostage: true,
  packaging: 0.3,
  ebayCategory: 'clothing',
  vatRegistered: false,
  depopBoosted: false,
  ebayAdRate: 0,
  etsyOffsiteAd: false,
};

export interface FeeLine {
  label: string;
  amount: number;
  detail?: string;
}

export interface BuyerFee {
  /** The figure used for "buyer pays". For an estimate it is the typical one. */
  amount: number;
  kind: 'exact' | 'estimate' | 'upTo' | 'none';
  low?: number;
  high?: number;
  label: string;
  detail: string;
}

export interface PlatformResult {
  id: PlatformId;
  name: string;
  buyerFee: BuyerFee;
  /** Item price plus buyer fee, plus postage when the buyer pays it. */
  buyerPays: number;
  sellerFees: FeeLine[];
  totalFees: number;
  postageYouPay: number;
  /** Item price minus seller fees. Postage the buyer paid passes through. */
  received: number;
  /** What you keep from the sale before the item's own cost. */
  keep: number;
  /** keep minus what you paid for the item and packaging. */
  profit: number;
  /** profit as a share of the item price, or null at a £0 price. */
  margin: number | null;
  notes: string[];
}

export const PLATFORM_META: Record<
  PlatformId,
  { name: string; short: string; color: string; guide?: string; feePage: string }
> = {
  vinted: {
    name: 'Vinted',
    short: 'Vinted',
    color: '#09B1BA',
    guide: '/blog/vinted-fees-uk',
    feePage: 'https://www.vinted.co.uk/pricelist',
  },
  depop: {
    name: 'Depop',
    short: 'Depop',
    color: '#FF2300',
    guide: '/blog/depop-fees-uk',
    feePage:
      'https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges',
  },
  'ebay-private': {
    name: 'eBay, private seller',
    short: 'eBay private',
    color: '#0064D2',
    guide: '/blog/ebay-fees-uk',
    feePage: 'https://www.ebay.co.uk/help/selling/fees-credits-invoices/selling-fees?id=4364',
  },
  'ebay-business': {
    name: 'eBay, business seller',
    short: 'eBay business',
    color: '#5B8DEF',
    guide: '/blog/ebay-fees-uk',
    feePage:
      'https://www.ebay.co.uk/help/selling/fees-credits-invoices/business-selling-fees?id=4809',
  },
  etsy: {
    name: 'Etsy',
    short: 'Etsy',
    color: '#F1641E',
    feePage: 'https://help.etsy.com/hc/en-gb/articles/360035902374-Etsy-Fee-Basics',
  },
};

function tiered(amount: number, tiers: Tier[]): number {
  let fee = 0;
  let floor = 0;
  for (const tier of tiers) {
    const ceiling = tier.upTo ?? Infinity;
    if (amount <= floor) break;
    fee += (Math.min(amount, ceiling) - floor) * tier.rate;
    floor = ceiling;
  }
  return fee;
}

/** eBay's Buyer Protection fee on a UK private seller's item. */
export function ebayBuyerProtectionFee(price: number): number {
  if (price <= 0) return 0;
  return roundPence(
    0.1 +
      tiered(price, [
        { upTo: 20, rate: 0.07 },
        { upTo: 300, rate: 0.04 },
        { upTo: 4000, rate: 0.02 },
        { upTo: null, rate: 0 },
      ]),
  );
}

export function ebayFinalValueFee(
  category: EbayCategoryId,
  saleTotal: number,
  itemPrice: number,
): { amount: number; rateLabel: string } {
  const cat = EBAY_CATEGORIES.find((c) => c.id === category) ?? EBAY_CATEGORIES[0];
  if (category === 'trainers' && itemPrice >= 100) {
    return { amount: roundPence(saleTotal * 0.07), rateLabel: '7%' };
  }
  return { amount: roundPence(tiered(saleTotal, cat.tiers)), rateLabel: cat.summary };
}

// Vinted publishes a range, not a formula. 5% + 70p is what our own listings
// showed at £25 and £56 (checked 30 October 2026); the range is the price list's.
const VINTED_TYPICAL = { rate: 0.05, fixed: 0.7 };
const VINTED_LOW = { rate: 0.03, fixed: 0.3 };
const VINTED_HIGH = { rate: 0.08, fixed: 0.8 };

function vinted(i: FeeInputs): Omit<PlatformResult, 'keep' | 'profit' | 'margin' | 'totalFees' | 'received'> {
  const typical = i.price > 0 ? roundPence(i.price * VINTED_TYPICAL.rate + VINTED_TYPICAL.fixed) : 0;
  const notes: string[] = [];
  if (!i.buyerPaysPostage) {
    notes.push('Vinted buyers always pay postage, so free postage is not an option there.');
  }
  return {
    id: 'vinted',
    name: PLATFORM_META.vinted.name,
    buyerFee: {
      amount: typical,
      kind: 'estimate',
      low: i.price > 0 ? roundPence(i.price * VINTED_LOW.rate + VINTED_LOW.fixed) : 0,
      high: i.price > 0 ? roundPence(i.price * VINTED_HIGH.rate + VINTED_HIGH.fixed) : 0,
      label: 'Vinted fee, paid by the buyer',
      detail:
        'Vinted says it is usually 3% to 8% plus £0.30 to £0.80 and depends on the item. We show 5% plus £0.70, what our own listings were charged.',
    },
    buyerPays: roundPence(i.price + typical + i.postage),
    sellerFees: [],
    postageYouPay: 0,
    notes,
  };
}

function depop(i: FeeInputs): Omit<PlatformResult, 'keep' | 'profit' | 'margin' | 'totalFees' | 'received'> {
  const postageInSale = i.buyerPaysPostage ? i.postage : 0;
  const base = i.price + postageInSale;
  const sellerFees: FeeLine[] = [];
  if (i.price > 0) {
    sellerFees.push({
      label: 'Payment processing',
      amount: roundPence(base * 0.029 + 0.3),
      detail: postageInSale > 0 ? '2.9% + £0.30, on the item and postage' : '2.9% + £0.30',
    });
  }
  if (i.depopBoosted && i.price > 0) {
    sellerFees.push({
      label: 'Boosting fee',
      amount: roundPence(i.price * 0.12),
      detail: '12% of the item price, only when the buyer came through a boost. Depop also charges it on postage you arrange yourself, which is not included here.',
    });
  }
  const maxBuyerFee = i.price > 0 ? roundPence(i.price * 0.05 + 1) : 0;
  return {
    id: 'depop',
    name: PLATFORM_META.depop.name,
    buyerFee: {
      amount: maxBuyerFee,
      kind: 'upTo',
      high: maxBuyerFee,
      label: 'Marketplace fee, paid by the buyer',
      detail: 'Depop charges UK buyers up to 5% plus up to £1. We show the maximum.',
    },
    buyerPays: roundPence(i.price + maxBuyerFee + postageInSale),
    sellerFees,
    postageYouPay: i.buyerPaysPostage ? 0 : i.postage,
    notes: [],
  };
}

function ebayAdLine(i: FeeInputs, saleTotal: number): FeeLine | null {
  if (i.ebayAdRate <= 0 || i.price <= 0) return null;
  return {
    label: 'Promoted Listings ad fee',
    amount: roundPence(saleTotal * i.ebayAdRate),
    detail: `${+(i.ebayAdRate * 100).toFixed(1)}% of the total, only if the sale came through the ad`,
  };
}

function ebayPrivate(i: FeeInputs): Omit<PlatformResult, 'keep' | 'profit' | 'margin' | 'totalFees' | 'received'> {
  const postageInSale = i.buyerPaysPostage ? i.postage : 0;
  const fee = ebayBuyerProtectionFee(i.price);
  const sellerFees: FeeLine[] = [];
  const ad = ebayAdLine(i, i.price + postageInSale);
  if (ad) sellerFees.push(ad);
  return {
    id: 'ebay-private',
    name: PLATFORM_META['ebay-private'].name,
    buyerFee: {
      amount: fee,
      kind: 'exact',
      label: 'Buyer Protection fee, paid by the buyer',
      detail: '£0.10, plus 7% of the price up to £20, 4% from £20 to £300 and 2% from £300 to £4,000.',
    },
    buyerPays: roundPence(i.price + fee + postageInSale),
    sellerFees,
    postageYouPay: i.buyerPaysPostage ? 0 : i.postage,
    notes: [],
  };
}

function ebayBusiness(i: FeeInputs): Omit<PlatformResult, 'keep' | 'profit' | 'margin' | 'totalFees' | 'received'> {
  const postageInSale = i.buyerPaysPostage ? i.postage : 0;
  const total = i.price + postageInSale;
  const sellerFees: FeeLine[] = [];
  if (i.price > 0) {
    const fvf = ebayFinalValueFee(i.ebayCategory, total, i.price);
    sellerFees.push({
      label: 'Final value fee',
      amount: fvf.amount,
      detail: postageInSale > 0 ? `${fvf.rateLabel} of the total, postage included` : `${fvf.rateLabel} of the total`,
    });
    sellerFees.push({
      label: 'Regulatory operating fee',
      amount: roundPence(total * 0.0035),
      detail: '0.35% of the total',
    });
    sellerFees.push({
      label: 'Per-order fee',
      amount: total <= 10 ? 0.3 : 0.4,
      detail: total <= 10 ? '£0.30 on orders of £10 or less' : '£0.40 on orders over £10',
    });
    const ad = ebayAdLine(i, total);
    if (ad) sellerFees.push(ad);
    if (!i.vatRegistered) {
      const net = sellerFees.reduce((s, f) => s + f.amount, 0);
      sellerFees.push({
        label: 'VAT on fees',
        amount: roundPence(net * 0.2),
        detail: '20%, which you reclaim if you are VAT registered',
      });
    }
  }
  return {
    id: 'ebay-business',
    name: PLATFORM_META['ebay-business'].name,
    buyerFee: {
      amount: 0,
      kind: 'none',
      label: 'No buyer fee',
      detail: 'Buyers pay no Buyer Protection fee on items from business sellers.',
    },
    buyerPays: roundPence(total),
    sellerFees,
    postageYouPay: i.buyerPaysPostage ? 0 : i.postage,
    notes: [],
  };
}

// Etsy prices the listing fee and the Offsite Ads cap in US dollars ($0.20 and
// $100) and converts them, so their pound values are approximate. Etsy's main
// fees page refuses automated reads; the rates below are from its Help
// articles (fees, payment processing, Offsite Ads, Regulatory Operating Fee),
// checked 29 November 2026. The UK Regulatory Operating Fee is 0.48%.
const ETSY_USD_TO_GBP = 0.8;
export const ETSY_LISTING_FEE_GBP = roundPence(0.2 * ETSY_USD_TO_GBP);
export const ETSY_FEES_CHECKED = '29 November 2026';

function etsy(i: FeeInputs): Omit<PlatformResult, 'keep' | 'profit' | 'margin' | 'totalFees' | 'received'> {
  const postageInSale = i.buyerPaysPostage ? i.postage : 0;
  const total = i.price + postageInSale;
  const sellerFees: FeeLine[] = [];
  if (i.price > 0) {
    sellerFees.push({
      label: 'Listing fee',
      amount: ETSY_LISTING_FEE_GBP,
      detail: '$0.20 per listing, about £0.16',
    });
    sellerFees.push({
      label: 'Transaction fee',
      amount: roundPence(total * 0.065),
      detail: postageInSale > 0 ? '6.5% of the item and postage' : '6.5% of the item',
    });
    sellerFees.push({
      label: 'Payment processing',
      amount: roundPence(total * 0.04 + 0.2),
      detail: '4% + £0.20 of the order total',
    });
    sellerFees.push({
      label: 'Regulatory operating fee',
      amount: roundPence(total * 0.0048),
      detail: '0.48% of the item and postage',
    });
    if (i.etsyOffsiteAd) {
      sellerFees.push({
        label: 'Offsite Ads fee',
        amount: roundPence(Math.min(total * 0.15, 100 * ETSY_USD_TO_GBP)),
        detail: '15% of the order total, capped at $100, only when the sale came through an Etsy ad',
      });
    }
    if (!i.vatRegistered) {
      // Etsy collects UK VAT on seller fees unless the shop has a VAT ID.
      const net = sellerFees.reduce((s, f) => s + f.amount, 0);
      sellerFees.push({
        label: 'VAT on fees',
        amount: roundPence(net * 0.2),
        detail: '20%, which you reclaim if you are VAT registered',
      });
    }
  }
  return {
    id: 'etsy',
    name: PLATFORM_META.etsy.name,
    buyerFee: {
      amount: 0,
      kind: 'none',
      label: 'No buyer fee',
      detail: 'Etsy does not add a fee to the buyer’s price.',
    },
    buyerPays: roundPence(total),
    sellerFees,
    postageYouPay: i.buyerPaysPostage ? 0 : i.postage,
    notes: [],
  };
}

const BUILDERS: Record<
  PlatformId,
  (i: FeeInputs) => Omit<PlatformResult, 'keep' | 'profit' | 'margin' | 'totalFees' | 'received'>
> = {
  vinted,
  depop,
  'ebay-private': ebayPrivate,
  'ebay-business': ebayBusiness,
  etsy,
};

export function calculatePlatform(id: PlatformId, inputs: FeeInputs): PlatformResult {
  const base = BUILDERS[id](inputs);
  const totalFees = roundPence(base.sellerFees.reduce((s, f) => s + f.amount, 0));
  const received = roundPence(inputs.price - totalFees);
  const keep = roundPence(received - base.postageYouPay);
  const profit = roundPence(keep - inputs.itemCost - inputs.packaging);
  return {
    ...base,
    totalFees,
    received,
    keep,
    profit,
    margin: inputs.price > 0 ? profit / inputs.price : null,
  };
}

/** Every platform, best "keep" first. Ties keep PLATFORM_ORDER. */
export function comparePlatforms(
  inputs: FeeInputs,
  ids: PlatformId[] = PLATFORM_ORDER,
): PlatformResult[] {
  return ids
    .map((id, order) => ({ order, result: calculatePlatform(id, inputs) }))
    .sort((a, b) => b.result.keep - a.result.keep || a.order - b.order)
    .map((r) => r.result);
}

/**
 * The lowest list price (to the penny) at which `id` leaves you `target` after
 * fees and postage. keep() rises with price almost everywhere, but not quite:
 * eBay's per-order fee steps from 30p to 40p at a £10 total, and rounding each
 * fee line to the penny wobbles it. So a bisection finds a price that works,
 * then a scan of the pound below it finds any cheaper one past a dip (a dip
 * is never more than about 15p of keep, well inside a pound of price).
 */
export function priceToKeep(id: PlatformId, target: number, inputs: FeeInputs): number {
  const keepAt = (price: number) => calculatePlatform(id, { ...inputs, price }).keep;
  if (target <= 0) return 0;
  let lo = 0;
  let hi = Math.max(1, target * 2 + inputs.postage + 5);
  while (keepAt(hi) < target && hi < 10_000_000) hi *= 2;
  for (let n = 0; n < 60; n++) {
    const mid = (lo + hi) / 2;
    if (keepAt(mid) >= target) hi = mid;
    else lo = mid;
  }
  let price = Math.ceil(roundPence(hi) * 100) / 100;
  for (let n = 0; n < 5 && keepAt(price) < target; n++) price = roundPence(price + 0.01);
  const floor = Math.max(0.01, roundPence(price - 1));
  for (let p = roundPence(price - 0.01); p >= floor; p = roundPence(p - 0.01)) {
    if (keepAt(p) >= target) price = p;
  }
  return price;
}
