import { describe, expect, it } from 'vitest';
import { accountPlan, countAccountsByPlan, planLabel } from '@/lib/admin/account-plan';

describe('accountPlan', () => {
  it('puts accounts with no subscription on Basic', () => {
    expect(accountPlan({ tier_id: null, status: null })).toBe('basic');
  });

  it('puts ended plans and trials on Basic', () => {
    expect(accountPlan({ tier_id: 'trial', status: 'canceled' })).toBe('basic');
    expect(accountPlan({ tier_id: 'pro', status: 'canceled' })).toBe('basic');
    expect(accountPlan({ tier_id: 'starter', status: 'incomplete' })).toBe('basic');
  });

  it('keeps live and retrying subscriptions on their tier', () => {
    expect(accountPlan({ tier_id: 'trial', status: 'trialing' })).toBe('trial');
    expect(accountPlan({ tier_id: 'pro', status: 'active' })).toBe('pro');
    expect(accountPlan({ tier_id: 'business', status: 'past_due' })).toBe('business');
  });
});

describe('countAccountsByPlan', () => {
  it('counts every account once, Basic first, then the tier ladder, then custom tiers', () => {
    const rows = [
      { tier_id: 'pro', status: 'active' },
      { tier_id: null, status: null },
      { tier_id: 'pro_custom_acme', status: 'active' },
      { tier_id: 'trial', status: 'trialing' },
      { tier_id: 'trial', status: 'canceled' },
      { tier_id: 'starter', status: 'active' },
    ];
    expect(countAccountsByPlan(rows)).toEqual([
      ['basic', 2],
      ['trial', 1],
      ['starter', 1],
      ['pro', 1],
      ['pro_custom_acme', 1],
    ]);
  });
});

describe('planLabel', () => {
  it('names Basic as the free plan and capitalises tiers', () => {
    expect(planLabel('basic')).toBe('Basic (free)');
    expect(planLabel('starter')).toBe('Starter');
  });
});
