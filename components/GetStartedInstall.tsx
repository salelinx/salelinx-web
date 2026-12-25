'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { createBrowserClient } from '@/lib/supabase/client';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { YouTubeVideo } from '@/components/YouTubeVideo';
import { AppStoreButton, GooglePlayButton, useDevice } from '@/components/AppButtons';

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
      </>
    );
  }

  return (
    <>
      <p className="mt-3 text-zinc-600 dark:text-zinc-400">
        {t('appSubtitle')}
      </p>
      {device === 'android' ? (
        <GooglePlayButton label={t('getAndroidApp')} className={buttonClassName} />
      ) : (
        <AppStoreButton label={t('getIphoneApp')} className={buttonClassName} />
      )}
      <p className="mt-10 text-sm text-zinc-600 dark:text-zinc-400">{t('alsoOnComputer')}</p>
      {status === 'sent' && (
        <p className="mt-4 text-sm text-emerald-600 dark:text-emerald-400">{t('phoneSent')}</p>
      )}
      {status === 'error' && <p className="mt-4 text-sm text-red-600">{t('phoneError')}</p>}
      <button
        type="button"
        onClick={send}
        disabled={status === 'sending'}
        className="mt-3 text-sm underline underline-offset-2 disabled:opacity-60"
      >
        {status === 'sending'
          ? t('phoneSending')
          : t(status === 'sent' ? 'phoneResend' : 'phoneEmailLink')}
      </button>
    </>
  );
}
