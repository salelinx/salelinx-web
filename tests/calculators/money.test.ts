import { describe, expect, it } from 'vitest';
import { parseMoney } from '@/lib/calculators/money';

describe('parseMoney', () => {
  it.each([
    ['20', 20],
    ['£1,250.50', 1250.5],
    ['1,250', 1250],
    ['1,250,000', 1_250_000],
    ['12.', 12],
    ['.5', 0.5],
    ['', 0],
    ['.', 0],
    ['abc', 0],
    // A decimal comma, as an iOS keypad in a comma locale types it.
    ['12,50', 12.5],
    ['3,5', 3.5],
  ])('reads %j as %d', (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it('caps absurd values', () => {
    expect(parseMoney('999999999999')).toBe(10_000_000);
  });
});
