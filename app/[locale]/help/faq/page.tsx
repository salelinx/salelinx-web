import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { FAQList } from '@/components/faq/FAQList';
import { SupportCard } from '@/components/docs/SupportCard';
import { Icon } from '@/components/Icon';
import { getFaqGroups } from '@/lib/faq';
import { faqJsonLd } from '@/lib/faq/jsonld';
import type { Locale } from '@/lib/i18n/locales';
import { pageMetadata } from '@/lib/site';

const LABEL = 'text-sm font-medium';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Faq' });
  return pageMetadata({
    locale,
    path: '/help/faq',
    title: t('metaTitle'),
    description: t('metaDescription'),
  });
}

export default async function FAQPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Faq');
  const groups = getFaqGroups(locale as Locale);

  const jsonLd = faqJsonLd({ locale, items: groups.flatMap((g) => g.items) });

  return (
    <main className="home-page mx-auto w-full max-w-4xl px-6 text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="pt-8 pb-10 sm:pt-14">
        <span className={`${LABEL} text-muted`}>{t('eyebrow')}</span>
        <h1 className="mt-3 max-w-3xl text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] rtl:tracking-normal sm:text-[3.5rem]">
          {t('title')}
        </h1>
        <p className="mt-4 max-w-2xl text-[1.0625rem] leading-normal text-muted sm:text-xl">
          {t.rich('body', {
            docs: (chunks) => (
              <Link href="/docs" className="underline underline-offset-4">
                {chunks}
              </Link>
            ),
          })}
        </p>

        <nav className="mt-8 flex flex-wrap gap-2">
          {groups.map((g) => (
            <a
              key={g.slug}
              href={`#${g.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-cream px-4 py-1.5 text-sm text-ink/80 transition-colors hover:bg-white"
            >
              {g.title}
              <span className="text-xs text-muted">{g.items.length}</span>
            </a>
          ))}
        </nav>
      </section>

      <section className="pb-16">
        <FAQList groups={groups} />
      </section>

      <section className="border-t border-ink/10 py-16">
        <SupportCard />
      </section>

      <section className="border-t border-ink/10 py-10">
        <Link
          href="/docs"
          className="inline-flex items-center gap-2 text-sm text-ink/80 hover:text-ink"
        >
          <Icon name="book" className="h-4 w-4" />
          {t('docsLink')}
          <Icon name="arrow-right" className="h-4 w-4" />
        </Link>
      </section>
    </main>
  );
}
