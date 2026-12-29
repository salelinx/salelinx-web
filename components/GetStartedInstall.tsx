'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { createBrowserClient } from '@/lib/supabase/client';
import { DeviceInstallButton, useDevice } from '@/components/AppButtons';
import { YouTubeVideo } from '@/components/YouTubeVideo';
import { ShopBlocks } from '@/components/home/ShopBlocks';

// Touch-first devices cannot install Chrome extensions. iOS and Android get the app instead.
const TOUCH = '(hover: none) and (pointer: coarse)';
const SENT_KEY = 'slx_install_link_sent';

function subscribe(onChange: () => void) {
  const m = matchMedia(TOUCH);
  m.addEventListener('change', onChange);
  return () => m.removeEventListener('change', onChange);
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
  const isTouch = useSyncExternalStore(subscribe, () => matchMedia(TOUCH).matches, () => false);
  const device = useDevice();
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  function send() {
    setStatus('sending');
    emailInstallLink(locale).then((ok) => setStatus(ok ? 'sent' : 'error'));
  }

  // Sent once per browser session without asking, so a reload does not resend.
  useEffect(() => {
    if (!isTouch || device !== 'desktop') return;
    try {
      if (sessionStorage.getItem(SENT_KEY)) return;
      sessionStorage.setItem(SENT_KEY, '1');
    } catch {}
    emailInstallLink(locale).then((ok) => setStatus(ok ? 'sent' : 'error'));
  }, [isTouch, device, locale]);

  const video = (
    <div className="relative order-last -mx-6 mt-8 self-stretch px-6 pb-14 sm:pb-16">
      <ShopBlocks className="absolute inset-x-0 bottom-0 top-1/3" cell="items-end pb-5 sm:pb-7" unit="3px" />
      <YouTubeVideo id="ovqbY6k1EvU" label="Play video" className="relative mx-auto max-w-lg rounded-2xl" />
    </div>
  );

  if (!isTouch || device !== 'desktop') {
    return (
      <>
        <p className="mt-3 text-lg text-muted">{t(device === 'desktop' ? 'subtitle' : 'appSubtitle')}</p>
        {video}
        <DeviceInstallButton label={t('addToChrome')} className={buttonClassName} />
        {device !== 'desktop' && (
          <>
            <button
              type="button"
              onClick={send}
              disabled={status === 'sending'}
              className="mt-6 text-sm text-muted underline underline-offset-2 hover:text-ink disabled:opacity-60"
            >
              {status === 'sending'
                ? t('phoneSending')
                : t(status === 'sent' ? 'phoneResend' : 'emailComputerLink')}
            </button>
            {status === 'sent' && <p className="mt-3 text-sm text-emerald-700">{t('phoneSent')}</p>}
            {status === 'error' && <p className="mt-3 text-sm text-red-600">{t('phoneError')}</p>}
          </>
        )}
      </>
    );
  }

  return (
    <>
      <p className="mt-3 text-lg text-muted">{t('phoneSubtitle')}</p>
      {video}
      {status === 'sent' && (
        <p className="mt-6 text-sm text-emerald-700">{t('phoneSent')}</p>
      )}
      {status === 'error' && <p className="mt-6 text-sm text-red-600">{t('phoneError')}</p>}
      <button
        type="button"
        onClick={send}
        disabled={status === 'sending'}
        className={`${buttonClassName} disabled:opacity-60`}
      >
        {status === 'sending'
          ? t('phoneSending')
          : t(status === 'sent' ? 'phoneResend' : 'phoneEmailLink')}
      </button>
    </>
  );
}
