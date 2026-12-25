'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { deviceOf, type Device } from '@/lib/device';
import { APP_STORE_URL, PLAY_STORE_URL } from '@/lib/site';
import { trackAppStoreClick } from '@/lib/tracking';

const LOGO = 'h-[1.15em] w-[1.15em] shrink-0';

function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" className={LOGO} fill="currentColor" aria-hidden="true">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

function PlayLogo() {
  return (
    <svg viewBox="0 0 24 24" className={LOGO} aria-hidden="true">
      <path fill="#4285F4" d="M1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924z" />
      <path fill="#34A853" d="M13.544 10.989l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973z" />
      <path fill="#FBBC04" d="M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594z" />
      <path fill="#EA4335" d="M13.544 13.056l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z" />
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

export function useDevice(serverDevice: Device = 'desktop'): Device {
  return useSyncExternalStore(
    noop,
    () => deviceOf(navigator.userAgent, navigator.maxTouchPoints),
    () => serverDevice,
  );
}

export function DeviceInstallButton({
  label,
  className,
  serverDevice,
}: {
  label: string;
  className: string;
  serverDevice?: Device;
}) {
  const device = useDevice(serverDevice);
  if (device === 'android') return <GooglePlayButton className={className} />;
  if (device === 'ios') return <AppStoreButton className={className} />;
  return <InstallExtensionButton label={label} className={className} />;
}

export function OtherInstallLogos({
  chromeLabel,
  className,
  serverDevice,
}: {
  chromeLabel: string;
  className: string;
  serverDevice: Device;
}) {
  const device = useDevice(serverDevice);
  const hidden = (text: string) => <span className="sr-only">{text}</span>;
  return (
    <>
      {device !== 'desktop' && (
        <InstallExtensionButton label={hidden(chromeLabel)} className={className} />
      )}
      {device !== 'ios' && <AppStoreButton label={hidden('App Store')} className={className} />}
      {device !== 'android' && (
        <GooglePlayButton label={hidden('Google Play')} className={className} />
      )}
    </>
  );
}
