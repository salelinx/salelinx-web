import { routing } from '@/i18n/routing';
import { SITE_URL, absoluteUrl, organizationNode } from '@/lib/site';
import { TRANSLATED_DOCS_LOCALES } from '@/lib/docs/manifest';
import type { ArticleMetadata } from '@/lib/docs/types';

// Structured-data builders for the docs pages, rendered as
// <script type="application/ld+json"> by the page components. URLs always
// use the canonical locale (untranslated locales canonicalize to the
// default-locale URL, mirroring pageMetadata's contentLocales behaviour), so
// the markup never describes a URL whose own tags point elsewhere.

export function docsCanonicalLocale(locale: string): string {
  return (TRANSLATED_DOCS_LOCALES as readonly string[]).includes(locale)
    ? locale
    : routing.defaultLocale;
}

// Lives in lib/site so graphs that do not touch the docs (pricing) can use it
// without pulling in the MDX manifest; re-exported for the existing imports.
export { organizationNode };

export function breadcrumbJsonLd(
  locale: string,
  trail: { name: string; path?: string }[],
): Record<string, unknown> {
  const canonicalLocale = docsCanonicalLocale(locale);
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      // The last crumb is the page itself; schema.org allows omitting item.
      ...(crumb.path ? { item: absoluteUrl(canonicalLocale, crumb.path) } : {}),
    })),
  };
}

export function articleJsonLd({
  locale,
  metadata,
  categoryTitle,
  docsLabel,
}: {
  locale: string;
  metadata: ArticleMetadata;
  categoryTitle: string;
  docsLabel: string;
}): Record<string, unknown> {
  const canonicalLocale = docsCanonicalLocale(locale);
  const path = `/docs/${metadata.category}/${metadata.slug}`;
  const url = absoluteUrl(canonicalLocale, path);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${url}#article`,
        headline: metadata.title,
        description: metadata.description,
        url,
        mainEntityOfPage: url,
        inLanguage: canonicalLocale,
        dateModified: metadata.updated,
        author: { '@id': `${SITE_URL}/#organization` },
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      breadcrumbJsonLd(locale, [
        { name: docsLabel, path: '/docs' },
        { name: categoryTitle, path: `/docs/${metadata.category}` },
        { name: metadata.title },
      ]),
      organizationNode(),
    ],
  };
}

export function categoryJsonLd({
  locale,
  categoryTitle,
  docsLabel,
  articles,
}: {
  locale: string;
  categoryTitle: string;
  docsLabel: string;
  articles: { name: string; path: string }[];
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbJsonLd(locale, [
        { name: docsLabel, path: '/docs' },
        { name: categoryTitle },
      ]),
      {
        '@type': 'ItemList',
        name: categoryTitle,
        itemListElement: articles.map((a, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: a.name,
          url: absoluteUrl(docsCanonicalLocale(locale), a.path),
        })),
      },
      organizationNode(),
    ],
  };
}
