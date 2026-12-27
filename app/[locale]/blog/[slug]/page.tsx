import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Breadcrumbs } from '@/components/docs/Breadcrumbs';
import { Callout } from '@/components/docs/mdx/Callout';
import { OnThisPage } from '@/components/blog/OnThisPage';
import { PostCard } from '@/components/blog/PostCard';
import { PostCta } from '@/components/blog/PostCta';
import { BLOG_COPY } from '@/lib/blog/copy';
import { FAQ_HEADINGS, parseFaq, parseHeadings } from '@/lib/blog/faq';
import { authorPath, postJsonLd } from '@/lib/blog/jsonld';
import {
  AUTHORS,
  blogLocaleFor,
  categoryTitle,
  formatPostDate,
  listPosts,
  relatedPosts,
  resolvePost,
} from '@/lib/blog/posts';
import { pageMetadata } from '@/lib/site';

// Only the pages generateStaticParams lists exist. Rendering an unknown slug
// on demand reached notFound() in a static route, and next-intl then read the
// request headers, which Next refuses at runtime: every mistyped or retired
// URL answered 500 instead of 404, and crawlers back off from a site that
// returns server errors.
export const dynamicParams = false;

// English posts under every locale (they canonicalize to /blog/<slug>), plus
// the locale's own posts for fr and de.
export function generateStaticParams({ params }: { params: { locale: string } }) {
  const own = blogLocaleFor(params.locale);
  const slugs = new Set(listPosts('en').map((p) => p.metadata.slug));
  if (own !== 'en') for (const p of listPosts(own)) slugs.add(p.metadata.slug);
  return [...slugs].map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = resolvePost(locale, slug);
  if (!found) return {};
  const { post, locale: postLocale } = found;
  const base = pageMetadata({
    locale,
    path: `/blog/${slug}`,
    title: post.metadata.title,
    description: post.metadata.description,
    // One language per post: English ones canonicalize every locale's copy
    // to /blog/<slug>; French and German ones exist only at their own URL.
    contentLocales: [postLocale],
    // opengraph-image.tsx in this segment generates the per-post image.
    segmentOgImage: true,
  });
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      type: 'article',
      publishedTime: post.metadata.published,
      modifiedTime: post.metadata.updated,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const found = resolvePost(locale, slug);
  if (!found) notFound();
  const { post, locale: postLocale } = found;
  const c = BLOG_COPY[postLocale];

  const meta = post.metadata;
  const MDX = post.default;
  const related = relatedPosts(meta, 2, postLocale);
  const source = readFileSync(
    path.join(process.cwd(), 'content/blog', postLocale, `${slug}.mdx`),
    'utf8',
  );
  const faq = parseFaq(source, FAQ_HEADINGS[postLocale]);

  return (
    <main lang={postLocale} className="home-page reading-column mx-auto w-full max-w-3xl px-4 pt-8 pb-16 text-ink sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(postJsonLd(meta, faq, postLocale)) }}
      />
      <Breadcrumbs trail={[{ label: c.guides, href: '/blog' }, { label: meta.title }]} />

      <article>
        <header className="mt-8">
          <span className="font-medium text-muted">
            {categoryTitle(meta.category, postLocale)} &middot; {c.minRead(meta.readingMinutes)}
          </span>
          <h1 className="mt-3 text-[2.25rem] font-[650] leading-[1.06] tracking-[-0.03em] text-balance rtl:tracking-normal sm:text-5xl">
            {meta.title}
          </h1>
          <p className="mt-5 text-sm text-muted">
            {c.by}{' '}
            <Link href={authorPath(meta.author)} rel="author" className="underline underline-offset-4">
              {AUTHORS[meta.author]}
            </Link>{' '}
            &middot;{' '}
            <time dateTime={meta.published}>{formatPostDate(meta.published, postLocale)}</time>{' '}
            &middot; {c.factsChecked}{' '}
            <time dateTime={meta.updated}>{formatPostDate(meta.updated, postLocale)}</time>
          </p>
          <p className="mt-1 text-sm text-muted">{c.disclosure}</p>
        </header>

        <figure className="mt-8">
          <Image
            src={`/blog/photos/${slug}.jpg`}
            alt={meta.photo.alt}
            // Fixed 600 so crawlers get the 1200px 2x file (under 100KB), not the 3840px original.
            width={600}
            height={338}
            quality={60}
            priority
            className="block aspect-[16/9] w-full rounded-3xl object-cover sm:rounded-[30px]"
          />
          <figcaption className="mt-2 text-xs text-muted">
            {c.photo}{' '}
            <a href={meta.photo.href} className="underline underline-offset-4" rel="noopener">
              {meta.photo.credit}
            </a>{' '}
            {c.onUnsplash}
          </figcaption>
        </figure>

        <div className="mt-8">
          <MDX
            components={{
              Callout: (props) => (
                <>
                  <Callout {...props} />
                  {props.title === c.shortAnswer ? (
                    <OnThisPage title={c.onThisPage} headings={parseHeadings(source)} />
                  ) : null}
                </>
              ),
            }}
          />
        </div>
      </article>

      <PostCta locale={postLocale} />

      {related.length > 0 ? (
        <section aria-labelledby="related-posts" className="mt-16">
          <h2 id="related-posts" className="text-[1.75rem] font-[650] leading-tight tracking-[-0.025em] rtl:tracking-normal">
            {c.keepReading}
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {related.map((p) => (
              <li key={p.slug}>
                <PostCard post={p} headingLevel="h3" locale={postLocale} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
