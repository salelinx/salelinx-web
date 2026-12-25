'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { createBrowserClient } from '@/lib/supabase/client';
import { ChromeLogo, InstallExtensionButton } from '@/components/InstallExtensionButton';
import { YouTubeVideo } from '@/components/YouTubeVideo';
import { AppStoreButton, GooglePlayButton, useDevice } from '@/components/AppButtons';

function MailIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="shrink-0 text-zinc-400"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

async function emailInstallLink(locale: string): Promise<boolean> {
  const {
    data: { session },
  } = await createBrowserClient().auth.getSession();
  if (!session) return false;
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-install-link`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ locale }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

export function GetStartedInstall({ buttonClassName }: { buttonClassName: string }) {
  const t = useTranslations('GetStarted');
  const locale = useLocale();
  const device = useDevice();
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  function send() {
    setStatus('sending');
    emailInstallLink(locale).then((ok) => setStatus(ok ? 'sent' : 'error'));
  }

  if (device === 'desktop') {
    return (
      <>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">{t('subtitle')}</p>
        <YouTubeVideo id="ovqbY6k1EvU" label="Play video" className="mt-8 rounded-xl" />
        <InstallExtensionButton label={t('addToChrome')} className={buttonClassName} />
        <Link
          href="/account"
          className="mt-6 text-sm text-zinc-500 underline underline-offset-2 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          {t('toAccount')}
        </Link>
      </>
    );
  }

  const appButtonClassName = `${buttonClassName} justify-center`;

  return (
    <>
      <div className="flex flex-col gap-3">
        {device === 'android' ? (
          <GooglePlayButton label={t('getAndroidApp')} className={appButtonClassName} />
        ) : (
          <AppStoreButton label={t('getIphoneApp')} className={appButtonClassName} />
        )}
        <button
          type="button"
          onClick={send}
          disabled={status === 'sending' || status === 'sent'}
          aria-label={`${t('alsoOnLaptop')}: ${t('phoneEmailLink')}`}
          className="inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-black/15 bg-white px-7 py-3.5 text-base font-medium transition hover:bg-zinc-50 disabled:opacity-60 dark:border-white/20 dark:bg-transparent dark:hover:bg-white/10 [&_svg]:h-5 [&_svg]:w-5"
        >
          <ChromeLogo />
          {t('alsoOnLaptop')}
          <MailIcon />
        </button>
      </div>
      <div role="status" className="mt-4 min-h-5 text-sm">
        {status === 'sent' && (
          <p className="text-emerald-600 dark:text-emerald-400">✓ {t('phoneSent')}</p>
        )}
        {status === 'error' && <p className="text-red-600">{t('phoneError')}</p>}
      </div>
    </>
  );
}
