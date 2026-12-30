// Cookie-consent model shared by components/CookieConsent.tsx and its tests.
// Pure functions only: everything that touches document/window stays in the
// component.
//
// Three optional categories exist. "analytics" is Google Analytics; "ads" is
// the Google Ads conversion tag that measures whether our own ads on Google
// brought a visitor here (we advertise SaleLinx on Google; we never show ads
// on salelinx.com); "meta" is the Meta Pixel, separate because Meta may also
// use it to choose the ads a visitor sees. Each category is only "active" when
// its env var is set, and a visitor must answer for every active category.

import { routing } from '@/i18n/routing';

export type Consent = 'granted' | 'denied';

const CATEGORIES = ['analytics', 'ads', 'meta'] as const;
export type ConsentCategory = (typeof CATEGORIES)[number];

export type ConsentState = Record<ConsentCategory, Consent | null>;

export const EMPTY_CONSENT: ConsentState = { analytics: null, ads: null, meta: null };

// Serialized as `analytics=granted&ads=denied` in the slx_consent cookie.
// Only answered categories are written, so a visitor who was never asked
// about ads (the category was inactive, or they chose under the older
// analytics-only banner) stays null and is asked when it becomes active.
// The pre-ads banner wrote the bare values `granted` / `denied`; those parse
// as an analytics-only answer for the same reason.
export function parseConsentValue(raw: string | undefined): ConsentState {
  if (!raw) return EMPTY_CONSENT;
  if (raw === 'granted' || raw === 'denied') {
    return { ...EMPTY_CONSENT, analytics: raw };
  }
  const state: ConsentState = { ...EMPTY_CONSENT };
  for (const part of raw.split('&')) {
    const [key, value] = part.split('=');
    const category = CATEGORIES.find((c) => c === key);
    if (category && (value === 'granted' || value === 'denied')) state[category] = value;
  }
  return state;
}

export function serializeConsent(state: ConsentState): string {
  return CATEGORIES.filter((c) => state[c])
    .map((c) => `${c}=${state[c]}`)
    .join('&');
}

// True when some active category has no stored answer yet, i.e. the banner
// must open. A visitor who accepted analytics under the old banner and then
// sees the ads category activate is asked again: consent given for one
// purpose does not stretch to a new one.
export function needsChoice(
  state: ConsentState,
  active: Record<ConsentCategory, boolean>,
): boolean {
  return CATEGORIES.some((c) => active[c] && state[c] === null);
}

// The cookie wall leaves the legal pages readable: the banner links to the
// privacy policy, and a visitor has to be able to read it before answering.
// Takes the locale-less pathname from next-intl's usePathname.
export function isConsentWallExempt(pathname: string): boolean {
  return pathname === '/legal' || pathname.startsWith('/legal/');
}

// Vercel Web Analytics is outside the categories above: it sets no cookies
// and keeps only aggregate counts, so it runs under PECR's statistical
// purposes exception (Data (Use and Access) Act 2025) with an opt-out instead
// of consent. The opt-out lives in localStorage under this key.
export const STATS_OPT_OUT_KEY = 'slx_stats_optout';

const LOCALE_PREFIX = new RegExp(`^/(?:${routing.locales.join('|')})(?=/|$)`);

// The URL a page view is reported under, or null to drop it. Auth links carry
// one-time tokens, so those pages and the admin console are never sent, and
// only utm_ params survive from any query string.
export function statsUrl(url: string): string | null {
  const u = new URL(url);
  const path = u.pathname.replace(LOCALE_PREFIX, '') || '/';
  if (/^\/(?:auth|admin)(?:\/|$)/.test(path)) return null;
  u.search = new URLSearchParams(
    [...u.searchParams].filter(([key]) => key.startsWith('utm_')),
  ).toString();
  return u.toString();
}

// Emailed links carry a one-time secret in one of these.
export function hasLinkToken(url: string): boolean {
  return /[?&]token(_hash)?=/.test(url);
}
