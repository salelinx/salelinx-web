import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { SITE_URL, absoluteUrl } from "@/lib/site";
import { CATEGORIES } from "@/lib/docs/categories";
import {
  ARTICLE_MODULES_BY_LOCALE,
  TRANSLATED_DOCS_LOCALES,
} from "@/lib/docs/manifest";
import { TRANSLATED_CHANGELOG_LOCALES } from "@/lib/docs/changelog";
import { LANDING_PAGES, landingContentLocales } from "@/lib/landing/pages";
import { AUTHOR_SLUGS, BLOG_LOCALES, listPosts } from "@/lib/blog/posts";
import { TOOL_PAGES } from "@/lib/tools/pages";

// `locales` limits which language alternates an entry claims; it must match
// the contentLocales the page itself passes to pageMetadata. Untranslated
// locales (docs in ar/zh, the English-only legal pages) are left out so the
// sitemap never advertises an hreflang the page's own tags do not carry.
// A single-locale entry gets no alternates block at all.
//
// No lastModified on static paths: we do not track real edit dates for them,
// and stamping every entry with the build time teaches crawlers to ignore
// the field, including the genuine per-article dates below.
const STATIC_PATHS: {
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  locales?: readonly string[];
}[] = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/features", priority: 0.9, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.9, changeFrequency: "weekly" },
  { path: "/roadmap", priority: 0.7, changeFrequency: "weekly" },
  { path: "/help", priority: 0.6, changeFrequency: "monthly" },
  // The old /faq is a redirect stub; the FAQ itself lives at /help/faq.
  { path: "/help/faq", priority: 0.7, changeFrequency: "monthly" },
  { path: "/help/support", priority: 0.5, changeFrequency: "monthly" },
  { path: "/auth/signup", priority: 0.5, changeFrequency: "yearly" },
  { path: "/auth/login", priority: 0.3, changeFrequency: "yearly" },
  {
    path: "/docs",
    priority: 0.8,
    changeFrequency: "weekly",
    locales: TRANSLATED_DOCS_LOCALES,
  },
  {
    path: "/docs/changelog",
    priority: 0.6,
    changeFrequency: "weekly",
    locales: TRANSLATED_CHANGELOG_LOCALES,
  },
  { path: "/docs/status", priority: 0.5, changeFrequency: "daily" },
  // /blog, /fr/blog and /de/blog are each an index of that language's posts.
  { path: "/blog", priority: 0.7, changeFrequency: "weekly", locales: BLOG_LOCALES },
  { path: "/tools", priority: 0.7, changeFrequency: "monthly", locales: ["en"] },
  { path: "/affiliates", priority: 0.6, changeFrequency: "monthly", locales: ["en"] },
  {
    path: "/legal/privacy",
    priority: 0.3,
    changeFrequency: "yearly",
    locales: ["en"],
  },
  {
    path: "/legal/terms",
    priority: 0.3,
    changeFrequency: "yearly",
    locales: ["en"],
  },
  {
    path: "/legal/dpa",
    priority: 0.3,
    changeFrequency: "yearly",
    locales: ["en"],
  },
  {
    path: "/legal/referral-terms",
    priority: 0.3,
    changeFrequency: "yearly",
    locales: ["en"],
  },
  {
    path: "/legal/affiliate-terms",
    priority: 0.3,
    changeFrequency: "yearly",
    locales: ["en"],
  },
];

function alternatesFor(
  path: string,
  locales: readonly string[],
): { languages: Record<string, string> } | undefined {
  if (locales.length <= 1) return undefined;
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[locale] = absoluteUrl(locale, path);
  }
  return { languages };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  for (const { path, priority, changeFrequency, locales } of STATIC_PATHS) {
    entries.push({
      url: absoluteUrl(routing.defaultLocale, path),
      changeFrequency,
      priority,
      alternates: alternatesFor(path, locales ?? routing.locales),
    });
  }

  // English, plus French and German where the page is translated.
  for (const { slug } of LANDING_PAGES) {
    const path = `/features/${slug}`;
    entries.push({
      url: absoluteUrl(routing.defaultLocale, path),
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: alternatesFor(path, landingContentLocales(slug)),
    });
  }

  // English-only (UK fees and tax), like the landing pages: no alternates.
  for (const { slug } of TOOL_PAGES) {
    entries.push({
      url: absoluteUrl(routing.defaultLocale, `/tools/${slug}`),
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  // One language per post, so no alternates: the English posts at /blog/<slug>
  // and the French and German guides (their own posts, not translations) at
  // /fr/blog/<slug> and /de/blog/<slug>.
  for (const locale of BLOG_LOCALES) {
    for (const { metadata } of listPosts(locale)) {
      entries.push({
        url: absoluteUrl(locale, `/blog/${metadata.slug}`),
        lastModified: new Date(metadata.updated),
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
  }

  for (const slug of Object.values(AUTHOR_SLUGS)) {
    const path = `/blog/authors/${slug}`;
    entries.push({
      url: absoluteUrl(routing.defaultLocale, path),
      changeFrequency: "monthly",
      priority: 0.4,
      alternates: alternatesFor(path, BLOG_LOCALES),
    });
  }

  for (const { slug } of CATEGORIES) {
    const path = `/docs/${slug}`;
    entries.push({
      url: absoluteUrl(routing.defaultLocale, path),
      changeFrequency: "monthly",
      priority: 0.7,
      alternates: alternatesFor(path, TRANSLATED_DOCS_LOCALES),
    });
  }

  const articles = ARTICLE_MODULES_BY_LOCALE[routing.defaultLocale];
  for (const article of articles) {
    const { category, slug, updated } = article.metadata;
    const path = `/docs/${category}/${slug}`;
    entries.push({
      url: absoluteUrl(routing.defaultLocale, path),
      lastModified: updated ? new Date(updated) : now,
      changeFrequency: "monthly",
      priority: 0.6,
      alternates: alternatesFor(path, TRANSLATED_DOCS_LOCALES),
    });
  }

  // One <url> per language version: alternates alone leave them unlisted.
  return entries.flatMap((e) =>
    e.alternates?.languages
      ? Object.values(e.alternates.languages).map((url) => ({ ...e, url: url as string }))
      : [e],
  );
}

export const baseUrl = SITE_URL;
