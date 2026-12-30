'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { deviceOf, type Device } from '@/lib/device';
import { APP_STORE_URL, PLAY_STORE_URL } from '@/lib/site';
import { trackAppStoreClick } from '@/lib/tracking';

const LOGO = 'h-[1.15em] w-[1.15em] shrink-0 overflow-visible';

function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" className={LOGO} fill="currentColor" aria-hidden="true">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

function PlayLogo() {
  return (
    <svg viewBox="0 0 28.99 31.99" className={LOGO} aria-hidden="true">
      <path fill="#EA4335" d="M13.54 15.28.12 29.34a3.66 3.66 0 0 0 5.33 2.16l15.1-8.6Z" />
      <path fill="#FBBC04" d="m27.11 12.89-6.53-3.74-7.35 6.45 7.38 7.28 6.48-3.7a3.54 3.54 0 0 0 1.5-4.79 3.62 3.62 0 0 0-1.5-1.5z" />
      <path fill="#4285F4" d="M.12 2.66a3.57 3.57 0 0 0-.12.92v24.84a3.57 3.57 0 0 0 .12.92L14 15.64Z" />
      <path fill="#34A853" d="m13.64 16 6.94-6.85L5.5.51A3.73 3.73 0 0 0 3.63 0 3.64 3.64 0 0 0 .12 2.65Z" />
    </svg>
  );
}

export function GooglePlayButton({
  label = 'Google Play',
  className,
}: {
  label?: ReactNode;
  className: string;
}) {
  return (
    <a
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackAppStoreClick('google_play')}
      className={className}
    >
      <PlayLogo />
      {label}
    </a>
  );
}

export function AppStoreButton({
  label = 'App Store',
  className,
}: {
  label?: ReactNode;
  className: string;
}) {
  return (
    <a
      href={APP_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackAppStoreClick('app_store')}
      className={className}
    >
      <AppleLogo />
      {label}
    </a>
  );
}

const noop = () => () => {};

export function useDevice(): Device {
  return useSyncExternalStore(
    noop,
    () => deviceOf(navigator.userAgent, navigator.maxTouchPoints),
    () => 'desktop',
  );
}

export function DeviceInstallButton({ label, className }: { label: string; className: string }) {
  const device = useDevice();
  const known = useSyncExternalStore(noop, () => true, () => false);
  if (device === 'android') return <GooglePlayButton className={className} />;
  if (device === 'ios') return <AppStoreButton className={className} />;
  // The server cannot tell a phone, so a touch screen sees no Chrome button until the browser has.
  return <InstallExtensionButton label={label} className={known ? className : `${className} pointer-coarse:invisible`} />;
}

export function OtherInstallLogos({
  chromeLabel,
  className,
}: {
  chromeLabel: string;
  className: string;
}) {
  const device = useDevice();
  const hidden = (text: string) => <span className="sr-only">{text}</span>;
  // Sized by eye: the Apple mark's leaf and the solid Play triangle read as different sizes at one height.
  return (
    <>
      {device !== 'desktop' && (
        <InstallExtensionButton label={hidden(chromeLabel)} className={`${className} [&_svg]:size-4`} />
      )}
      {device !== 'ios' && (
        <AppStoreButton label={hidden('App Store')} className={`${className} [&_svg]:size-[18px] [&_svg]:-translate-y-px`} />
      )}
      {device !== 'android' && (
        <GooglePlayButton label={hidden('Google Play')} className={`${className} [&_svg]:size-[15px]`} />
      )}
    </>
  );
}
