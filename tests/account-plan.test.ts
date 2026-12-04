import { describe, expect, it } from 'vitest';
import {
  accountPlan,
  countAccountsByPlan,
  planLabel,
  type PlanInput,
} from '@/lib/admin/account-plan';

const row = (r: Partial<PlanInput>): PlanInput => ({
  tier_id: null,
  status: null,
  current_period_end: null,
  last_device_seen_at: null,
  ...r,
});

describe('accountPlan', () => {
  it('keeps live and retrying subscriptions on their tier', () => {
    expect(accountPlan(row({ tier_id: 'trial', status: 'trialing' }))).toBe('trial');
    expect(accountPlan(row({ tier_id: 'pro', status: 'active' }))).toBe('pro');
    expect(accountPlan(row({ tier_id: 'business', status: 'past_due' }))).toBe('business');
  });

  it('is None for an account that never subscribed and never opened the extension', () => {
    expect(accountPlan(row({}))).toBe('none');
  });

  it('is Free for an account that never subscribed but has used the extension', () => {
    expect(accountPlan(row({ last_device_seen_at: '2026-12-01T10:00:00Z' }))).toBe('free');
  });

  it('is Free after an abandoned checkout once the extension has been used', () => {
    expect(
      accountPlan(row({ tier_id: 'starter', status: 'incomplete', last_device_seen_at: '2026-12-01T10:00:00Z' })),
    ).toBe('free');
  });

  it('is Free only when the extension was used after the plan ended', () => {
    const ended = { tier_id: 'trial', status: 'canceled', current_period_end: '2026-11-20T00:00:00Z' };
    expect(accountPlan(row({ ...ended, last_device_seen_at: '2026-11-25T00:00:00Z' }))).toBe('free');
    expect(accountPlan(row({ ...ended, last_device_seen_at: '2026-11-19T00:00:00Z' }))).toBe('none');
    expect(accountPlan(row(ended))).toBe('none');
  });

  it('counts any use when an ended subscription has no end date', () => {
    expect(
      accountPlan(row({ tier_id: 'pro', status: 'canceled', last_device_seen_at: '2026-12-01T10:00:00Z' })),
    ).toBe('free');
  });
});

describe('countAccountsByPlan', () => {
  it('counts every account once: None, Free, the tier ladder, then custom tiers', () => {
    const rows = [
      row({ tier_id: 'pro', status: 'active' }),
      row({}),
      row({ last_device_seen_at: '2026-12-01T10:00:00Z' }),
      row({ tier_id: 'pro_custom_acme', status: 'active' }),
      row({ tier_id: 'trial', status: 'trialing' }),
      row({ tier_id: 'trial', status: 'canceled', current_period_end: '2026-11-20T00:00:00Z' }),
      row({ tier_id: 'starter', status: 'active' }),
    ];
    expect(countAccountsByPlan(rows)).toEqual([
      ['none', 2],
      ['free', 1],
      ['trial', 1],
      ['starter', 1],
      ['pro', 1],
      ['pro_custom_acme', 1],
    ]);
  });
});

describe('planLabel', () => {
  it('capitalises the first letter only', () => {
    expect(planLabel('free')).toBe('Free');
    expect(planLabel('none')).toBe('None');
    expect(planLabel('pro_custom_acme')).toBe('Pro_custom_acme');
  });
});
