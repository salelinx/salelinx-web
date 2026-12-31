import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Breadcrumbs } from '@/components/docs/Breadcrumbs';
import { DocsSidebar } from '@/components/docs/DocsSidebar';
import { PrevNextPager } from '@/components/docs/PrevNextPager';
import { groupOf } from '@/lib/docs/categories';
import { formatChangelogDate } from '@/lib/docs/changelog';
import {
  getArticle,
  getPrevNext,
  listAllArticles,
} from '@/lib/docs/getArticle';
import type { CategorySlug } from '@/lib/docs/types';
import type { Locale } from '@/lib/i18n/locales';
import { routing } from '@/i18n/routing';
import { articleJsonLd } from '@/lib/docs/jsonld';
import { TRANSLATED_DOCS_LOCALES } from '@/lib/docs/manifest';
import { pageMetadata } from '@/lib/site';

// Only the pages generateStaticParams lists exist. Rendering an unknown slug
// on demand reached notFound() in a static route, and next-intl then read the
// request headers, which Next refuses at runtime: every mistyped or retired
// URL answered 500 instead of 404, and crawlers back off from a site that
// returns server errors.
export const dynamicParams = false;

export function generateStaticParams() {
  // Articles share slugs across locales (metadata is identical shape),
  // so one locale's list is enough to enumerate category/slug pairs.
  return listAllArticles(routing.defaultLocale).map((m) => ({
    category: m.metadata.category,
    slug: m.metadata.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; category: string; slug: string }>;
}) {
  const { locale, category, slug } = await params;
  const article = getArticle(locale as Locale, category as CategorySlug, slug);
  if (!article) {
    const t = await getTranslations({ locale, namespace: 'Docs' });
    return { title: t('metaTitle') };
  }
  return pageMetadata({
    locale,
    path: `/docs/${category}/${slug}`,
    title: `${article.metadata.title} | SaleLinx Docs`,
    absoluteTitle: true,
    description: article.metadata.description,
    contentLocales: TRANSLATED_DOCS_LOCALES,
    // opengraph-image.tsx in this segment generates the per-article image.
    segmentOgImage: true,
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; category: string; slug: string }>;
}) {
  const { locale, category, slug } = await params;
  const article = getArticle(locale as Locale, category as CategorySlug, slug);
  if (!article) notFound();

  const t = await getTranslations();
  const MDX = article.default;
  const { prev, next } = getPrevNext(locale as Locale, article.metadata);
  const group = groupOf(slug);
  const jsonLd = articleJsonLd({
    locale,
    metadata: article.metadata,
    docsLabel: t('Docs.breadcrumbDocs'),
  });

  return (
    <main className="home-page mx-auto w-full max-w-6xl px-6 py-12 text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="flex flex-col gap-10 lg:flex-row lg:gap-12">
        <article className="min-w-0 flex-1 lg:max-w-3xl">
          <Breadcrumbs
            trail={[
              { label: t('Docs.breadcrumbDocs'), href: '/docs' },
              { label: t(group.title), href: `/docs#${group.id}` },
              { label: article.metadata.title },
            ]}
          />
          <p className="mt-6 text-sm font-medium text-muted">
            {t('Docs.articleUpdated', {
              date: formatChangelogDate(article.metadata.updated, locale as Locale),
            })}
          </p>
          <div className="mt-2">
            <MDX />
          </div>
          <PrevNextPager prev={prev} next={next} />
        </article>
        <DocsSidebar activeSlug={slug} />
      </div>
    </main>
  );
}
