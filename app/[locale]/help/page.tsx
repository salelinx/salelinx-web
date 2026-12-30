import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { SupportCard } from '@/components/docs/SupportCard';
import { Icon, type IconName } from '@/components/Icon';
import { pageMetadata } from '@/lib/site';

const LABEL = 'text-sm font-medium';

const CARDS: Array<{ key: 'faq' | 'docs' | 'status'; href: string; icon: IconName }> = [
  { key: 'faq', href: '/help/faq', icon: 'message' },
  { key: 'docs', href: '/docs', icon: 'book' },
  { key: 'status', href: '/docs/status', icon: 'circle' },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Help' });
  return pageMetadata({
    locale,
    path: '/help',
    title: t('metaTitle'),
    description: t('metaDescription'),
  });
}

export default async function HelpPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Help');

  return (
    <main className="home-page mx-auto w-full max-w-4xl px-6 text-ink">
      <section className="pt-8 pb-10 sm:pt-14">
        <span className={`${LABEL} text-muted`}>{t('eyebrow')}</span>
        <h1 className="mt-3 max-w-3xl text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] rtl:tracking-normal sm:text-[3.5rem]">
          {t('title')}
        </h1>
        <p className="mt-4 max-w-2xl text-[1.0625rem] leading-normal text-muted sm:text-xl">
          {t('body')}
        </p>
      </section>

      <section className="pb-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {CARDS.map((card) => (
            <Link
              key={card.key}
              href={card.href}
              className="group flex flex-col gap-3 rounded-3xl bg-cream p-5 transition-colors hover:bg-white"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink/[0.06] text-ink/80">
                <Icon name={card.icon} className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-[650] tracking-[-0.025em] rtl:tracking-normal">
                  {t(`${card.key}CardTitle`)}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {t(`${card.key}CardBody`)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="pb-16">
        <SupportCard />
      </section>
    </main>
  );
}
