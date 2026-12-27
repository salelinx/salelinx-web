import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Breadcrumbs } from '@/components/docs/Breadcrumbs';
import { PostCard } from '@/components/blog/PostCard';
import { BLOG_COPY } from '@/lib/blog/copy';
import { authorJsonLd, authorPath } from '@/lib/blog/jsonld';
import {
  AUTHORS,
  AUTHOR_SLUGS,
  BLOG_LOCALES,
  authorFromSlug,
  blogLocaleFor,
  postsByAuthor,
} from '@/lib/blog/posts';
import type { BlogLocale } from '@/lib/blog/types';
import { pageMetadata } from '@/lib/site';

const MONO = 'font-mono text-[0.68rem] uppercase tracking-[0.12em]';

// An author's guides, so a byline leads somewhere and answer engines can tie
// the posts to one person. Deliberately no bio, photo or social links: the
// page says only what the posts already show (the name, and that they write
// SaleLinx's guides) plus how the guides are checked.

// Only the pages generateStaticParams lists exist. Rendering an unknown slug
// on demand reached notFound() in a static route, and next-intl then read the
// request headers, which Next refuses at runtime: every mistyped or retired
// URL answered 500 instead of 404, and crawlers back off from a site that
// returns server errors.
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(AUTHOR_SLUGS).map((author) => ({ author }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; author: string }>;
}): Promise<Metadata> {
  const { locale, author: slug } = await params;
  const author = authorFromSlug(slug);
  if (!author) return {};
  const c = BLOG_COPY[blogLocaleFor(locale)].author;
  return pageMetadata({
    locale,
    path: authorPath(author),
    title: c.metaTitle(AUTHORS[author]),
    description: c.metaDescription(AUTHORS[author]),
    contentLocales: BLOG_LOCALES,
  });
}

export default async function AuthorPage({
  params,
}: {
  params: Promise<{ locale: string; author: string }>;
}) {
  const { locale, author: slug } = await params;
  setRequestLocale(locale);
  const author = authorFromSlug(slug);
  if (!author) notFound();

  const blogLocale = blogLocaleFor(locale);
  const c = BLOG_COPY[blogLocale];
  const name = AUTHORS[author];
  // The reader's language first, then the author's posts in the others.
  const others = BLOG_LOCALES.filter((l) => l !== blogLocale);
  const own = postsByAuthor(author, blogLocale);
  const rest = others.flatMap((l: BlogLocale) => postsByAuthor(author, l).map((post) => ({ post, locale: l })));

  return (
    <main lang={blogLocale} className="mx-auto w-full max-w-[78rem] px-6 pt-12 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(authorJsonLd(author, blogLocale)) }}
      />
      <Breadcrumbs trail={[{ label: c.guides, href: '/blog' }, { label: name }]} />

      <section className="pt-10 pb-8">
        <span className={`${MONO} text-zinc-600 dark:text-zinc-400`}>{c.guides}</span>
        <h1 className="mt-6 text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">{name}</h1>
        <p className="mt-6 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">{c.author.intro(name)}</p>
        <p className="mt-3 max-w-2xl text-zinc-600 dark:text-zinc-400">{c.author.method}</p>
      </section>

      {own.length > 0 ? (
        <section aria-labelledby="author-posts" className="py-8">
          <h2 id="author-posts" className="text-2xl font-semibold tracking-tight">
            {c.author.postsHeading(name)}
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {own.map((post) => (
              <li key={post.slug}>
                <PostCard post={post} headingLevel="h3" locale={blogLocale} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {rest.length > 0 ? (
        <section aria-labelledby="author-other-posts" className="border-t border-black/10 py-8 dark:border-white/10">
          <h2 id="author-other-posts" className="text-2xl font-semibold tracking-tight">
            {c.author.otherLanguageHeading}
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map(({ post, locale: postLocale }) => (
              <li key={`${postLocale}-${post.slug}`} lang={postLocale}>
                <PostCard post={post} headingLevel="h3" locale={postLocale} linkLocale={postLocale === 'en' ? undefined : postLocale} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
