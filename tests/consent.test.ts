// The consent cookie carries per-category choices, and the legacy
// analytics-only values must never be read as consent for the newer ads
// category: consent given for one purpose does not stretch to another.
import { describe, expect, it } from 'vitest';
import {
  EMPTY_CONSENT,
  hasLinkToken,
  isConsentWallExempt,
  needsChoice,
  parseConsentValue,
  serializeConsent,
  statsUrl,
} from '@/lib/consent';

describe('consent cookie parsing', () => {
  it('parses the per-category format', () => {
    expect(parseConsentValue('analytics=granted&ads=denied&meta=granted')).toEqual({
      analytics: 'granted',
      ads: 'denied',
      meta: 'granted',
    });
    expect(parseConsentValue('ads=granted')).toEqual({ ...EMPTY_CONSENT, ads: 'granted' });
  });

  it('treats legacy bare values as an analytics-only answer', () => {
    expect(parseConsentValue('granted')).toEqual({ ...EMPTY_CONSENT, analytics: 'granted' });
    expect(parseConsentValue('denied')).toEqual({ ...EMPTY_CONSENT, analytics: 'denied' });
  });

  it('ignores garbage', () => {
    expect(parseConsentValue('ads=yes&x=granted&analytics')).toEqual(EMPTY_CONSENT);
    expect(parseConsentValue(undefined)).toEqual(EMPTY_CONSENT);
  });

  it('round-trips, omitting unanswered categories', () => {
    const state = { analytics: 'granted', ads: null, meta: 'denied' } as const;
    expect(serializeConsent(state)).toBe('analytics=granted&meta=denied');
    expect(parseConsentValue(serializeConsent(state))).toEqual(state);
  });
});

describe('needsChoice', () => {
  const google = { analytics: true, ads: true, meta: false };

  it('opens the banner only while an active category is unanswered', () => {
    expect(needsChoice(EMPTY_CONSENT, google)).toBe(true);
    expect(needsChoice({ analytics: 'denied', ads: 'granted', meta: null }, google)).toBe(false);
  });

  it('re-asks a legacy analytics-only chooser once ads activates', () => {
    const legacy = parseConsentValue('granted');
    expect(needsChoice(legacy, { ...google, ads: false })).toBe(false);
    expect(needsChoice(legacy, google)).toBe(true);
  });

  it('re-asks someone who answered for Google once Meta activates', () => {
    const answered = parseConsentValue('analytics=granted&ads=granted');
    expect(needsChoice(answered, { ...google, meta: true })).toBe(true);
  });

  it('never blocks on an inactive category', () => {
    expect(needsChoice(EMPTY_CONSENT, { analytics: false, ads: false, meta: false })).toBe(false);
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
