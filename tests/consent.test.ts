// The consent cookie carries per-category choices, and the legacy
// analytics-only values must never be read as consent for the newer ads
// category: consent given for one purpose does not stretch to another.
import { describe, expect, it } from 'vitest';
import {
  hasLinkToken,
  isConsentWallExempt,
  needsChoice,
  parseConsentValue,
  serializeConsent,
  statsUrl,
} from '@/lib/consent';

describe('consent cookie parsing', () => {
  it('parses the per-category format', () => {
    expect(parseConsentValue('analytics=granted&ads=denied')).toEqual({
      analytics: 'granted',
      ads: 'denied',
    });
    expect(parseConsentValue('ads=granted')).toEqual({
      analytics: null,
      ads: 'granted',
    });
  });

  it('treats legacy bare values as an analytics-only answer', () => {
    expect(parseConsentValue('granted')).toEqual({ analytics: 'granted', ads: null });
    expect(parseConsentValue('denied')).toEqual({ analytics: 'denied', ads: null });
  });

  it('ignores garbage', () => {
    expect(parseConsentValue('ads=yes&x=granted&analytics')).toEqual({
      analytics: null,
      ads: null,
    });
    expect(parseConsentValue(undefined)).toEqual({ analytics: null, ads: null });
  });

  it('round-trips, omitting unanswered categories', () => {
    const state = { analytics: 'granted', ads: null } as const;
    expect(serializeConsent(state)).toBe('analytics=granted');
    expect(parseConsentValue(serializeConsent(state))).toEqual(state);
  });
});

describe('needsChoice', () => {
  const both = { analytics: true, ads: true };

  it('opens the banner only while an active category is unanswered', () => {
    expect(needsChoice({ analytics: null, ads: null }, both)).toBe(true);
    expect(needsChoice({ analytics: 'denied', ads: 'granted' }, both)).toBe(false);
  });

  it('re-asks a legacy analytics-only chooser once ads activates', () => {
    const legacy = parseConsentValue('granted');
    expect(needsChoice(legacy, { analytics: true, ads: false })).toBe(false);
    expect(needsChoice(legacy, both)).toBe(true);
  });

  it('never blocks on an inactive category', () => {
    expect(
      needsChoice({ analytics: null, ads: null }, { analytics: false, ads: false }),
    ).toBe(false);
  });
});

describe('statsUrl', () => {
  it('never reports auth or admin pages, in any locale', () => {
    expect(statsUrl('https://salelinx.com/auth/confirm?token_hash=abc')).toBeNull();
    expect(statsUrl('https://salelinx.com/fr/auth/reset')).toBeNull();
    expect(statsUrl('https://salelinx.com/admin/users')).toBeNull();
  });

  it('keeps only utm params', () => {
    expect(statsUrl('https://salelinx.com/pricing?utm_source=yt&code=SECRET&utm_medium=video')).toBe(
      'https://salelinx.com/pricing?utm_source=yt&utm_medium=video',
    );
    expect(statsUrl('https://salelinx.com/de/features?email=a%40b.com')).toBe(
      'https://salelinx.com/de/features',
    );
  });

  it('does not mistake a page that starts with auth for the auth section', () => {
    expect(statsUrl('https://salelinx.com/authors')).toBe('https://salelinx.com/authors');
  });
});

describe('hasLinkToken', () => {
  it('spots the emailed one-time links and nothing else', () => {
    expect(hasLinkToken('https://salelinx.com/auth/confirm?type=signup&token_hash=abc')).toBe(true);
    expect(hasLinkToken('https://salelinx.com/fr/account/delete-confirm?token=abc')).toBe(true);
    expect(hasLinkToken('https://salelinx.com/auth/signup?utm_source=meta_ads&fbclid=x')).toBe(false);
  });
});

describe('isConsentWallExempt', () => {
  it('leaves the legal pages readable before a choice is made', () => {
    expect(isConsentWallExempt('/legal/privacy')).toBe(true);
    expect(isConsentWallExempt('/legal')).toBe(true);
  });

  it('blocks everywhere else', () => {
    expect(isConsentWallExempt('/')).toBe(false);
    expect(isConsentWallExempt('/legalese')).toBe(false);
  });
});
