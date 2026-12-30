import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { DocsSearch } from '@/components/docs/DocsSearch';
import { SupportCard } from '@/components/docs/SupportCard';
import { WhatsNewStrip } from '@/components/docs/WhatsNewStrip';
import { Icon } from '@/components/Icon';
import { GUIDE_GROUPS } from '@/lib/docs/categories';
import { listAllArticles } from '@/lib/docs/getArticle';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/lib/i18n/locales';
import { TRANSLATED_DOCS_LOCALES } from '@/lib/docs/manifest';
import { MARKETPLACE_LABELS } from '@/lib/docs/status';
import { pageMetadata } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Docs' });
  // The docs index lists article titles from the manifest, which fall back to
  // English for ar/zh, so it follows the articles' translated-locales list.
  return pageMetadata({
    locale,
    path: '/docs',
    title: t('metaTitle'),
    description: t('metaDescription'),
    contentLocales: TRANSLATED_DOCS_LOCALES,
  });
}

export default async function DocsHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const articles = listAllArticles(locale as Locale).map((m) => m.metadata);

  return (
    <main className="home-page mx-auto w-full max-w-6xl px-6 text-ink">
      <section className="pt-8 pb-10 sm:pt-14">
        <span className="text-sm font-medium text-muted">{t('Docs.eyebrow')}</span>
        <h1 className="mt-3 max-w-3xl text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] rtl:tracking-normal sm:text-[3.5rem]">
          {t('Docs.heroTitle')}
        </h1>
        <p className="mt-4 max-w-2xl text-pretty text-[1.0625rem] leading-normal text-muted sm:text-xl">
          {t.rich('Docs.heroBody', {
            faq: (chunks) => (
              <Link href="/help/faq" className="underline underline-offset-4">
                {chunks}
              </Link>
            ),
          })}
        </p>

        <div className="mt-8 max-w-3xl">
          <DocsSearch />
        </div>
      </section>

      <section className="grid gap-4 pb-16 lg:grid-cols-2">
        {GUIDE_GROUPS.map((group, i) => (
          <div
            key={group.id}
            id={group.id}
            className={`scroll-mt-24 rounded-3xl bg-cream p-5 sm:rounded-[30px] sm:p-8 ${i === 0 ? 'lg:col-span-2' : ''}`}
          >
            <h2 className="text-2xl font-[650] tracking-[-0.025em] rtl:tracking-normal">
              {t(group.title)}
            </h2>
            <ul className={`mt-4 grid gap-x-8 gap-y-1 ${i === 0 ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`}>
              {articles
                .filter((a) => a.slug in group.guides)
                .map((a) => {
                  const { icon, blurb } = group.guides[a.slug];
                  const only = a.marketplaces ?? [];
                  return (
                    <li key={a.slug}>
                      <Link
                        href={`/docs/${a.category}/${a.slug}`}
                        className="-mx-3 flex h-full items-start gap-4 rounded-2xl p-3 transition-colors hover:bg-white"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink/[0.06] text-ink/80">
                          <Icon name={icon} />
                        </span>
                        <span>
                          <span className="flex flex-wrap items-baseline gap-x-2">
                            <span className="font-semibold">{a.title}</span>
                            {only.length < 3 ? (
                              <span className="text-xs text-muted">
                                {only.map((m) => MARKETPLACE_LABELS[m]).join(', ')}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-pretty text-sm text-muted">
                            {t(blurb)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </section>

      <section className="border-t border-ink/10 py-16">
        <WhatsNewStrip />
      </section>

      <section className="pb-16">
        <SupportCard />
      </section>
    </main>
  );
}
