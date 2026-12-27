import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { pageMetadata } from '@/lib/site';
import { BUTTON } from '@/components/home/FinalCta';
import { GetStartedInstall } from '@/components/GetStartedInstall';
import { AuthPreviewSwitcher } from '@/components/auth/AuthPreview';

// Where website signups land. Extension signups never come here, they already
// have it installed.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'GetStarted' });
  return {
    ...pageMetadata({
      locale,
      path: '/get-started',
      title: t('metaTitle'),
      description: t('subtitle'),
    }),
    robots: { index: false, follow: false },
  };
}

export default async function GetStartedPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('GetStarted');

  return (
    <main className="home-page mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center px-6 py-16 text-center text-ink">
      <h1 className="text-[2.25rem] font-[650] leading-tight tracking-[-0.03em] sm:text-5xl rtl:tracking-normal">
        {t('title')}
      </h1>
      <GetStartedInstall buttonClassName={`${BUTTON} mt-8 bg-ink text-white hover:bg-ink/85 max-sm:w-full [&_svg]:size-5`} />

      <Link
        href="/account"
        className="mt-6 text-sm text-muted underline underline-offset-2 hover:text-ink"
      >
        {t('toAccount')}
      </Link>
      {process.env.NODE_ENV !== 'production' && <AuthPreviewSwitcher />}
    </main>
  );
}
