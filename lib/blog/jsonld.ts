import { SITE_URL, absoluteUrl, organizationNode } from '@/lib/site';
import { BLOG_COPY } from './copy';
import { AUTHORS, AUTHOR_SLUGS } from './posts';
import type { FaqItem } from './faq';
import type { AuthorId, BlogLocale, PostMetadata } from './types';

// Every URL here is the one the page canonicalizes to: English posts live at
// /blog/<slug> (the localized copies point there), French and German ones at
// /fr/blog/<slug> and /de/blog/<slug>.

export function postUrl(slug: string, locale: BlogLocale = 'en'): string {
  return absoluteUrl(locale, `/blog/${slug}`);
}

export function authorPath(author: AuthorId): string {
  return `/blog/authors/${AUTHOR_SLUGS[author]}`;
}

// One Person per author across languages: the @id is always the English
// author page, so the French and German pages describe the same person.
function personNode(author: AuthorId, locale: BlogLocale) {
  return {
    '@type': 'Person',
    '@id': `${absoluteUrl('en', authorPath(author))}#person`,
    name: AUTHORS[author],
    url: absoluteUrl(locale, authorPath(author)),
    worksFor: { '@id': `${SITE_URL}/#organization` },
  };
}

export function postJsonLd(
  meta: PostMetadata,
  faq: FaqItem[],
  locale: BlogLocale = 'en',
): Record<string, unknown> {
  const url = postUrl(meta.slug, locale);
  const blogUrl = absoluteUrl(locale, '/blog');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        headline: meta.title,
        description: meta.description,
        url,
        mainEntityOfPage: url,
        image: `${SITE_URL}/blog/photos/${meta.slug}.jpg`,
        inLanguage: locale,
        datePublished: meta.published,
        dateModified: meta.updated,
        author: personNode(meta.author, locale),
        publisher: { '@id': `${SITE_URL}/#organization` },
        isPartOf: { '@id': `${blogUrl}#blog` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: BLOG_COPY[locale].guides, item: blogUrl },
          { '@type': 'ListItem', position: 2, name: meta.title },
        ],
      },
      ...(faq.length
        ? [
            {
              '@type': 'FAQPage',
              '@id': `${url}#faq`,
              mainEntity: faq.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer },
              })),
            },
          ]
        : []),
      organizationNode(),
    ],
  };
}

export function blogJsonLd(posts: PostMetadata[], locale: BlogLocale = 'en'): Record<string, unknown> {
  const url = absoluteUrl(locale, '/blog');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${url}#blog`,
        name: `SaleLinx ${BLOG_COPY[locale].guides}`,
        url,
        inLanguage: locale,
        publisher: { '@id': `${SITE_URL}/#organization` },
        blogPost: posts.map((p) => ({
          '@type': 'BlogPosting',
          '@id': `${postUrl(p.slug, locale)}#article`,
          headline: p.title,
          url: postUrl(p.slug, locale),
          datePublished: p.published,
          dateModified: p.updated,
        })),
      },
      organizationNode(),
    ],
  };
}

// Google's profile page markup: a ProfilePage whose mainEntity is the person.
export function authorJsonLd(author: AuthorId, locale: BlogLocale): Record<string, unknown> {
  const url = absoluteUrl(locale, authorPath(author));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': `${url}#profile`,
        url,
        name: AUTHORS[author],
        inLanguage: locale,
        mainEntity: personNode(author, locale),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: BLOG_COPY[locale].guides,
            item: absoluteUrl(locale, '/blog'),
          },
          { '@type': 'ListItem', position: 2, name: AUTHORS[author] },
        ],
      },
      organizationNode(),
    ],
  };
}
