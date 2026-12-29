import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { pageMetadata } from '@/lib/site';
import { BUTTON } from '@/components/home/FinalCta';
import { EmailConfirmedNote } from '@/components/EmailConfirmedNote';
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
    <main className="home-page flex items-center py-8 text-ink lg:min-h-[calc(100svh-4.75rem)]">
      <div className="mx-auto flex w-[calc(100%-2rem)] max-w-5xl flex-col items-center overflow-hidden rounded-3xl bg-cream px-6 pt-10 text-center sm:rounded-[30px] sm:pt-12">
        <Suspense>
          <EmailConfirmedNote />
        </Suspense>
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
      </div>
      {process.env.NODE_ENV !== 'production' && <AuthPreviewSwitcher />}
    </main>
  );
}
