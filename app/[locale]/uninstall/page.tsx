import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { pageMetadata } from '@/lib/site';
import { UninstallSurvey } from '@/components/UninstallSurvey';

// Landing page for chrome.runtime.setUninstallURL - Chrome opens it the
// moment someone removes the extension. Kept out of the sitemap (app/
// sitemap.ts is opt-in) and noindexed below: nobody should find their way
// here except through an uninstall.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Uninstall' });
  return {
    ...pageMetadata({
      locale,
      path: '/uninstall',
      title: t('metaTitle'),
      description: t('metaDescription'),
    }),
    robots: { index: false, follow: false },
  };
}

export default async function UninstallPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Uninstall');

  return (
    <main className="home-page mx-auto flex min-h-[70vh] w-full max-w-xl flex-col justify-center gap-6 px-6 py-16 text-ink">
      <div>
        <h1 className="text-3xl font-[650] tracking-[-0.03em] rtl:tracking-normal">{t('title')}</h1>
        <p className="mt-3 text-muted">
          {t('subtitle')}
        </p>
      </div>

      <UninstallSurvey />

      <p className="text-sm text-muted">
        {t('privacyNote')}{' '}
        <Link
          href="/legal/privacy"
          className="underline underline-offset-2 hover:text-ink/80"
        >
          {t('privacyLink')}
        </Link>
      </p>

      <p className="text-sm text-muted">
        {t('reinstallHint')}{' '}
        <Link
          href="/help"
          className="underline underline-offset-2 hover:text-ink/80"
        >
          {t('helpLink')}
        </Link>
      </p>
    </main>
  );
}
