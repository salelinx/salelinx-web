// Shared money helpers for the calculators. Fees are worked out in pounds and
// rounded to the penny line by line, the way the marketplaces show them.

export function roundPence(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampMoney(value: number, max = 10_000_000): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(value, max);
}

const GBP = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const GBP_WHOLE = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatGbp(value: number): string {
  // Avoid "-£0.00" when a rounded value is a negative zero.
  const v = Object.is(roundPence(value), -0) ? 0 : roundPence(value);
  return GBP.format(v);
}

export function formatGbpWhole(value: number): string {
  return GBP_WHOLE.format(Math.round(value));
}

export function formatPercent(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits).replace(/\.0+$/, '')}%`;
}

// Parses what a person types into a money field: "£1,250.50", "1250.5", "".
// A comma followed by one or two digits at the end, with no point anywhere, is
// a decimal comma ("12,50" from a keypad set to a comma locale); any other
// comma separates thousands ("1,250").
export function parseMoney(input: string): number {
  let text = input.replace(/[£\s]/g, '');
  if (!text.includes('.') && /,\d{1,2}$/.test(text)) {
    const at = text.lastIndexOf(',');
    text = `${text.slice(0, at).replace(/,/g, '')}.${text.slice(at + 1)}`;
  }
  const cleaned = text.replace(/,/g, '');
  if (cleaned === '' || cleaned === '.') return 0;
  const n = Number(cleaned);
  return clampMoney(n);
}
