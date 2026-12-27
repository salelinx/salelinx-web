import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { pageMetadata } from '@/lib/site';

// Referral landing page - where /r/{code} sends a referred visitor after
// setting the slx_ref attribution cookie. Explains the deal they were
// promised (discounted first month) instead of dropping them on /features
// with no context. The discount itself is applied automatically at checkout
// via the cookie (see docs/REFERRALS.md), so this page has no client logic.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Invited' });
  return pageMetadata({
    locale,
    path: '/invited',
    title: t('metaTitle'),
    description: t('metaDescription'),
  });
}

const LABEL = 'text-sm font-medium';

export default async function InvitedPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Invited');

  const steps = [
    { num: '1', text: t('step1') },
    { num: '2', text: t('step2') },
    { num: '3', text: t('step3') },
  ];

  return (
    <main className="home-page text-ink">
      <section className="mx-auto w-full max-w-7xl px-6 pt-10 pb-16 text-center sm:pt-14">
        <span className={`${LABEL} text-muted`}>{t('eyebrow')}</span>
        <h1 className="mx-auto mt-3 max-w-4xl text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] rtl:tracking-normal sm:text-[3.5rem]">
          {t('title')}
        </h1>
        <p className="mx-auto mt-8 max-w-2xl text-lg text-muted">
          {t('description')}
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/auth/signup"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
          >
            {t('claimCta')}
          </Link>
          <Link
            href="/features"
            className="inline-flex h-12 items-center justify-center rounded-xl px-5 font-medium ring-1 ring-inset ring-ink/20 transition-colors hover:bg-white"
          >
            {t('exploreCta')}
          </Link>
        </div>
        <p className="mt-6 text-sm text-muted">{t('note')}</p>
        <p className="mt-2 text-xs text-muted">
          {t('termsNote')}{' '}
          <Link href="/legal/referral-terms" className="underline">
            {t('termsLink')}
          </Link>
        </p>
      </section>

      <section className="mx-auto w-full max-w-4xl px-6 pb-24">
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.num}
              className="rounded-3xl bg-cream p-6 text-start"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">
                {step.num}
              </span>
              <p className="mt-4 text-sm text-muted">
                {step.text}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
