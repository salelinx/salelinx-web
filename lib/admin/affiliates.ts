// Shapes and pure helpers for /admin/finance/affiliates (migration 074,
// docs/AFFILIATES.md). No React, no Supabase, so tests/affiliates.test.ts can
// pin the money rules the console shows.

import { SITE_URL } from '@/lib/site';

/** One row of admin_list_affiliates(). Money in GBP minor units. */
export type AffiliateListRow = {
  id: string;
  name: string;
  contact_email: string | null;
  code: string;
  active: boolean;
  commission_bp: number;
  has_promotion_code: boolean;
  created_at: string;
  customers: number;
  paying: number;
  trialing: number;
  earned: number;
  owed: number;
  in_hold: number;
  paid: number;
  last_paid_on: string | null;
  other_currency_lines: number;
};

/** One commission line from admin_affiliate_detail(). */
export type AffiliateLine = {
  id: string;
  stripe_customer_id: string;
  tier_id: string | null;
  paid_at: string;
  matures_at: string;
  invoice_currency: string;
  amount_paid: number;
  tax_amount: number;
  currency: string;
  gross_amount: number;
  fee_amount: number;
  net_amount: number;
  base_amount: number;
  commission_bp: number;
  commission_amount: number;
  reversed_amount: number;
  paid_out: number;
  payout_ids: string[];
};

export type AffiliatePayout = {
  id: string;
  amount: number;
  currency: string;
  paid_on: string;
  reference: string | null;
  created_at: string;
  lines: number;
};

export type AffiliateDetail = {
  affiliate: {
    id: string;
    name: string;
    contact_email: string | null;
    code: string;
    active: boolean;
    commission_bp: number;
    has_promotion_code: boolean;
    notes: string | null;
    created_at: string;
    customers: number;
  };
  now: string;
  hold_days: number;
  lines: AffiliateLine[];
  payouts: AffiliatePayout[];
};

/** Payouts and totals are in GBP: Stripe settles this account in GBP. */
export const PAYOUT_CURRENCY = 'gbp';

/** The share link an affiliate hands out. */
export function affiliateLink(code: string, origin: string = SITE_URL): string {
  return `${origin.replace(/\/$/, '')}/p/${code}`;
}

/** "30%", "27.5%". */
export function ratePercent(bp: number): string {
  const pct = bp / 100;
  return `${Number.isInteger(pct) ? pct : Number(pct.toFixed(2))}%`;
}

/** What a line still owes after reversals and payouts; negative owes us. */
export function lineBalance(line: Pick<AffiliateLine, 'commission_amount' | 'reversed_amount' | 'paid_out'>): number {
  return line.commission_amount - line.reversed_amount - line.paid_out;
}

/** Past the hold at `now`. */
export function lineMatured(line: Pick<AffiliateLine, 'matures_at'>, now: number): boolean {
  return Date.parse(line.matures_at) <= now;
}

export type LineStatus =
  | 'in_hold'
  | 'owed'
  | 'paid'
  | 'reversed'
  | 'owes_back'
  | 'other_currency';

/**
 * Where a line stands, for its badge:
 *   reversed       refunded or charged back before it was paid, nothing due
 *   owes_back      taken back after it was paid; the next payout recovers it
 *   paid           fully covered by payouts
 *   owed           past the hold and not yet paid
 *   in_hold        inside the hold
 *   other_currency not in GBP, so no payout covers it (see the migration)
 */
export function lineStatus(line: AffiliateLine, now: number): LineStatus {
  if (line.currency !== PAYOUT_CURRENCY) return 'other_currency';
  const balance = lineBalance(line);
  if (balance < 0) return 'owes_back';
  if (balance === 0) {
    if (line.paid_out === 0 && line.reversed_amount > 0) return 'reversed';
    return 'paid';
  }
  return lineMatured(line, now) ? 'owed' : 'in_hold';
}

export const LINE_STATUS_LABEL: Record<LineStatus, string> = {
  in_hold: 'In hold',
  owed: 'Owed',
  paid: 'Paid',
  reversed: 'Refunded',
  owes_back: 'Owes back',
  other_currency: 'Not GBP',
};

export type AffiliateTotals = {
  // Commission less reversals, all time.
  earned: number;
  // Past the hold and unpaid: the next payout, exactly as
  // admin_record_affiliate_payout() will work it out.
  owed: number;
  // Inside the hold, unpaid.
  inHold: number;
  // Sum of payouts.
  paid: number;
  // When the earliest line in hold becomes owed, if any.
  nextMaturesAt: string | null;
};

/** The tiles on an affiliate's page, from its lines and payouts. */
export function affiliateTotals(
  lines: readonly AffiliateLine[],
  payouts: readonly AffiliatePayout[],
  now: number,
): AffiliateTotals {
  let earned = 0;
  let owed = 0;
  let inHold = 0;
  let nextMaturesAt: string | null = null;
  for (const line of lines) {
    if (line.currency !== PAYOUT_CURRENCY) continue;
    earned += line.commission_amount - line.reversed_amount;
    const balance = lineBalance(line);
    if (lineMatured(line, now)) {
      owed += balance;
    } else {
      inHold += balance;
      if (balance > 0 && (!nextMaturesAt || Date.parse(line.matures_at) < Date.parse(nextMaturesAt))) {
        nextMaturesAt = line.matures_at;
      }
    }
  }
  const paid = payouts.reduce((sum, p) => sum + p.amount, 0);
  return { earned, owed, inHold, paid, nextMaturesAt };
}

/**
 * "Customer 1", "Customer 2"... numbered by first payment, so a statement can
 * show which payments came from the same customer without saying who they
 * are. Affiliates never learn their customers' identities.
 */
export function customerNumbers(lines: readonly Pick<AffiliateLine, 'stripe_customer_id' | 'paid_at'>[]): Map<string, number> {
  const order = [...lines].sort((a, b) => Date.parse(a.paid_at) - Date.parse(b.paid_at));
  const numbers = new Map<string, number>();
  for (const line of order) {
    if (!numbers.has(line.stripe_customer_id)) numbers.set(line.stripe_customer_id, numbers.size + 1);
  }
  return numbers;
}

/** Minor units to "12.34", for CSV. */
export function decimal(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function csvText(value: string | null): string {
  if (value === null) return '';
  // A leading =, +, - or @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * An affiliate's statement as CSV, safe to send them: dates, plans, amounts
 * and numbered customers, never a name, email or Stripe id. Amounts are plain
 * decimals (numbers are written as they are, so a negative reads as one).
 */
export function affiliateStatementCsv(detail: AffiliateDetail, now: number): string {
  const numbers = customerNumbers(detail.lines);
  const header = [
    'paid_on',
    'customer',
    'plan',
    'customer_paid',
    'customer_currency',
    'received_after_stripe_fee_gbp',
    'commission_rate',
    'commission_gbp',
    'taken_back_gbp',
    'paid_to_you_gbp',
    'status',
    'owed_from',
  ];
  const rows = [...detail.lines]
    .sort((a, b) => Date.parse(a.paid_at) - Date.parse(b.paid_at))
    .map((line) =>
      [
        csvText(line.paid_at.slice(0, 10)),
        csvText(`Customer ${numbers.get(line.stripe_customer_id) ?? '?'}`),
        csvText(line.tier_id),
        decimal(line.amount_paid),
        csvText(line.invoice_currency.toUpperCase()),
        decimal(line.base_amount),
        csvText(ratePercent(line.commission_bp)),
        decimal(line.commission_amount),
        decimal(line.reversed_amount),
        decimal(line.paid_out),
        csvText(LINE_STATUS_LABEL[lineStatus(line, now)]),
        csvText(line.matures_at.slice(0, 10)),
      ].join(','),
    );
  return [header.join(','), ...rows].join('\r\n') + '\r\n';
}

/** Today as YYYY-MM-DD in the viewer's own time zone, for the payout date. */
export function todayInput(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const ERRORS: Record<string, string> = {
  code_taken: 'That code is already in use, here or in Stripe. Pick another.',
  invalid_name: 'Give a name between 1 and 100 characters.',
  invalid_email: 'That email address does not look right.',
  invalid_code: 'Codes are 3 to 20 letters and digits.',
  invalid_rate: 'The rate is a percentage between 0.01 and 100.',
  invalid_notes: 'Notes are 1000 characters at most.',
  stripe_failed: 'Stripe did not accept the change. Nothing was saved; try again.',
  insert_failed: 'The affiliate could not be saved. Nothing was created in Stripe.',
  nothing_owed: 'Nothing is owed right now.',
  amount_changed: 'The amount owed changed while the page was open. It has been refreshed; check it and record again.',
  invalid_date: 'Pick the date the money was sent, within the last year.',
  invalid_reference: 'The reference is 200 characters at most.',
  not_found: 'That record no longer exists.',
  mfa_required: 'Sign in again with your authenticator code.',
  'not authorized': 'This session is not allowed to do that. Sign in again with your authenticator code.',
};

export function affiliateErrorText(code: string | undefined | null): string {
  if (!code) return 'Something went wrong.';
  return ERRORS[code] ?? code;
}
