import { hasLinkToken } from '@/lib/consent';

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  disablePushState: boolean;
  allowDuplicatePageViews: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

let granted = false;

// Only components/CookieConsent.tsx may call this.
export function setMetaConsent(allow: boolean) {
  granted = allow;
  window.fbq?.('consent', allow ? 'grant' : 'revoke');
  if (allow) return;
  try {
    localStorage.removeItem('multiFbc');
    localStorage.removeItem('fbcEbpOrigin');
  } catch {}
}

function loadPixel(id: string): Fbq {
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.queue = [];
  // Its own page views would report links that carry a token.
  fbq.disablePushState = true;
  // Without this it sends one PageView per page load and drops the rest.
  fbq.allowDuplicatePageViews = true;
  window.fbq = window._fbq = fbq;

  // Stops it collecting button clicks and page metadata.
  fbq('set', 'autoConfig', false, id);
  fbq('init', id);

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(script);
  return fbq;
}

export function metaEvent(name: 'PageView' | 'CompleteRegistration' | 'StartTrial') {
  // Checked here because fbq holds events while revoked and sends them on a later grant.
  if (!PIXEL_ID || !granted) return;
  // The pixel reports both of these in full.
  if (hasLinkToken(location.href) || hasLinkToken(document.referrer)) return;
  (window.fbq ?? loadPixel(PIXEL_ID))('track', name);
}
