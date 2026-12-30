import type { Locale } from '@/lib/i18n/locales';
import { GUIDE_ORDER } from './categories';
import { ARTICLE_MODULES_BY_LOCALE } from './manifest';
import type { ArticleMetadata, ArticleModule, CategorySlug } from './types';

function modulesFor(locale: Locale): ArticleModule[] {
  return ARTICLE_MODULES_BY_LOCALE[locale] ?? ARTICLE_MODULES_BY_LOCALE.en;
}

export function listAllArticles(locale: Locale): ArticleModule[] {
  return [...modulesFor(locale)].sort(
    (a, b) =>
      GUIDE_ORDER.indexOf(a.metadata.slug) - GUIDE_ORDER.indexOf(b.metadata.slug),
  );
}

export function getArticle(
  locale: Locale,
  category: CategorySlug,
  slug: string,
): ArticleModule | undefined {
  return modulesFor(locale).find(
    (m) => m.metadata.category === category && m.metadata.slug === slug,
  );
}

export function getPrevNext(
  locale: Locale,
  meta: ArticleMetadata,
): {
  prev?: ArticleMetadata;
  next?: ArticleMetadata;
} {
  const all = listAllArticles(locale).map((m) => m.metadata);
  const i = all.findIndex((m) => m.slug === meta.slug);
  return { prev: all[i - 1], next: all[i + 1] };
}
