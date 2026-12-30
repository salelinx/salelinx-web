import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { pageMetadata } from '@/lib/site';
import { BrandWordmark } from '@/components/BrandWordmark';

// Getting-started page the extension opens on first install (onInstalled,
// reason === 'install'). The panel only exists inside Depop/Vinted/eBay tabs, so
// without this a fresh install is silence: nothing on screen changes and the
// user has no idea where the product lives. Same treatment as /uninstall:
// noindexed and out of the sitemap, reachable only through the install.

const CHIP = 'inline-flex h-12 items-center rounded-xl bg-cream px-6 transition-colors hover:bg-white';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Welcome' });
  return {
    ...pageMetadata({
      locale,
      path: '/welcome',
      title: t('metaTitle'),
      description: t('metaDescription'),
    }),
    robots: { index: false, follow: false },
  };
}

export default async function WelcomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Welcome');

  const steps = [
    { num: '1', title: t('step1Title'), text: t('step1Text') },
    { num: '2', title: t('step2Title'), text: t('step2Text') },
    { num: '3', title: t('step3Title'), text: t('step3Text') },
  ];

  return (
    <main className="home-page mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col justify-center gap-8 px-4 py-12 text-ink sm:px-6 sm:py-16">
      <div>
        <p className="font-medium text-emerald-700">{t('eyebrow')}</p>
        <h1 className="mt-2 text-[2.25rem] font-[650] leading-tight tracking-[-0.03em] sm:text-5xl rtl:tracking-normal">
          {t('title')}
        </h1>
        <p className="mt-3 text-lg text-muted">{t('subtitle')}</p>
      </div>

      <ol className="flex flex-col gap-6 rounded-3xl bg-cream p-6 sm:rounded-[30px] sm:p-10">
        {steps.map((s) => (
          <li key={s.num} className="flex gap-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">
              {s.num}
            </span>
            <div>
              <p className="text-lg font-semibold">{s.title}</p>
              <p className="mt-0.5 text-muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* Logo chips, not text buttons: the brand wordmarks in their own
          colours are how sellers recognise the two marketplaces at a glance.
          The action stays in the accessible name via aria-label. */}
      <div className="flex flex-wrap items-center gap-3">
        <a
          href="https://www.depop.com"
          aria-label={t('openDepop')}
          title={t('openDepop')}
          className={CHIP}
        >
          <BrandWordmark brand="depop" variant="wordmark" height="1.05rem" />
        </a>
        <a
          href="https://www.vinted.co.uk"
          aria-label={t('openVinted')}
          title={t('openVinted')}
          className={CHIP}
        >
          <BrandWordmark brand="vinted" variant="wordmark" height="1.35rem" />
        </a>
        <a
          href="https://www.ebay.co.uk"
          aria-label={t('openEbay')}
          title={t('openEbay')}
          className={CHIP}
        >
          <BrandWordmark brand="ebay" variant="wordmark" height="1.3rem" />
        </a>
        <Link
          href="/docs"
          className="ms-1 text-sm text-muted underline underline-offset-2 hover:text-ink"
        >
          {t('docsLink')}
        </Link>
      </div>
    </main>
  );
}
