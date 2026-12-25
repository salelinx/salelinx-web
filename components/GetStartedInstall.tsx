'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { createBrowserClient } from '@/lib/supabase/client';
import { ChromeLogo, InstallExtensionButton } from '@/components/InstallExtensionButton';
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
        <Link
          href="/account"
          className="mt-6 text-sm text-zinc-500 underline underline-offset-2 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          {t('toAccount')}
        </Link>
      </>
    );
  }

  return (
    <>
      <p className="mt-3 text-zinc-600 dark:text-zinc-400">{t('appSubtitle')}</p>
      {device === 'android' ? (
        <GooglePlayButton label={t('getAndroidApp')} className={buttonClassName} />
      ) : (
        <AppStoreButton label={t('getIphoneApp')} className={buttonClassName} />
      )}
      <div
        role="status"
        className="mt-10 flex w-full max-w-xs flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-black/10 pt-6 text-sm text-zinc-600 dark:border-white/10 dark:text-zinc-400"
      >
        <ChromeLogo />
        {status === 'sent' ? (
          <span className="text-emerald-600 dark:text-emerald-400">{t('phoneSent')}</span>
        ) : (
          <>
            <span>{t('alsoOnLaptop')}</span>
            <button
              type="button"
              onClick={send}
              disabled={status === 'sending'}
              className="font-medium text-black underline underline-offset-2 disabled:opacity-60 dark:text-white"
            >
              {t('phoneEmailLink')}
            </button>
          </>
        )}
      </div>
      {status === 'error' && <p className="mt-3 text-sm text-red-600">{t('phoneError')}</p>}
    </>
  );
}
