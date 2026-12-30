'use client';

import { useSyncExternalStore } from 'react';

const SCREENS = [
  ['Sign up', '/auth/signup'],
  ['Sign up: check your email', '/auth/signup?show=done'],
  ['Confirm email', '/auth/confirm?token_hash=preview'],
  ['Confirm: no link', '/auth/confirm'],
  ['Get started', '/get-started'],
  ['Sign in', '/auth/login'],
  ['Two-step code', '/auth/mfa?show=ready'],
  ['Two-step: not set up', '/auth/mfa?show=notEnrolled'],
  ['Forgot password', '/auth/forgot-password'],
  ['Forgot: check your email', '/auth/forgot-password?show=done'],
  ['Confirm password reset', '/auth/confirm?token_hash=preview&type=recovery'],
  ['New password', '/auth/reset-password?show=present'],
  ['New password: no session', '/auth/reset-password?show=missing'],
  ['Link expired', '/auth/link-error?error_code=otp_expired'],
  ['Link error', '/auth/link-error?error_code=access_denied'],
];

const BANNERS = [
  ['Home: referral discount', '/?show=referral#pricing'],
  ['Home: partner discount', '/?show=partner#pricing'],
  ['Pricing: referral discount', '/pricing?show=referral'],
  ['Pricing: partner discount', '/pricing?show=partner'],
  ['Account: referral discount', '/account?show=referral'],
  ['Account: partner discount', '/account?show=partner'],
  ['Account: verify email', '/account?show=verify'],
];

const subscribeToNothing = () => () => {};

function useUrl() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => window.location.pathname + window.location.search,
    () => '',
  );
}

export function useAuthPreview() {
  const url = useUrl();
  if (process.env.NODE_ENV === 'production') return null;
  return new URLSearchParams(url.split('?')[1]).get('show');
}

function Switcher({ title, screens }: { title: string; screens: string[][] }) {
  const url = useUrl();
  return (
    <details open className="fixed bottom-16 left-4 z-50 w-60 rounded-2xl bg-ink p-3 text-start text-sm text-white">
      <summary className="cursor-pointer font-medium">{title} (dev only)</summary>
      <ul className="mt-2">
        {screens.map(([label, href]) => (
          <li key={href}>
            <a
              href={href}
              className={`block rounded-lg px-2 py-1 hover:bg-white/15 ${url.endsWith(href.split('#')[0]) ? 'bg-white/15' : 'text-white/70'}`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function AuthPreviewSwitcher() {
  return <Switcher title="Auth screens" screens={SCREENS} />;
}

export function BannerPreviewSwitcher() {
  const show = useAuthPreview();
  if (!show || !['referral', 'partner', 'verify'].includes(show)) return null;
  return <Switcher title="Banners" screens={BANNERS} />;
}
