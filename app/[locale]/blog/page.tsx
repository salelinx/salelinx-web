import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PostCard } from '@/components/blog/PostCard';
import { BLOG_COPY } from '@/lib/blog/copy';
import { blogJsonLd } from '@/lib/blog/jsonld';
import { BLOG_CATEGORIES, BLOG_LOCALES, blogLocaleFor, listPosts } from '@/lib/blog/posts';
import type { BlogLocale, PostMetadata } from '@/lib/blog/types';
import { pageMetadata } from '@/lib/site';

const MONO = 'font-mono text-[0.68rem] uppercase tracking-[0.12em]';

// /blog, /fr/blog and /de/blog are each their own index, in their own
// language, listing their own posts; the other locales serve the English one
// and canonicalize to /blog. The French and German indexes also list the
// English posts under them, marked as UK guides.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const c = BLOG_COPY[blogLocaleFor(locale)].index;
  return pageMetadata({
    locale,
    path: '/blog',
    title: c.metaTitle,
    description: c.metaDescription,
    contentLocales: BLOG_LOCALES,
  });
}

function PostGrid({ posts, locale }: { posts: PostMetadata[]; locale: BlogLocale }) {
  return (
    <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.slug}>
          <PostCard post={post} headingLevel="h3" locale={locale} />
        </li>
      ))}
    </ul>
  );
}

export default async function BlogIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const blogLocale = blogLocaleFor(locale);
  const c = BLOG_COPY[blogLocale];
  const posts = listPosts(blogLocale).map((p) => p.metadata);
  const englishPosts = blogLocale === 'en' ? [] : listPosts('en').map((p) => p.metadata);

  return (
    <main lang={blogLocale} className="mx-auto w-full max-w-[78rem] px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd(posts, blogLocale)) }}
      />
      <section className="pt-20 pb-12 sm:pt-24">
        <span className={`${MONO} text-zinc-600 dark:text-zinc-400`}>{c.guides}</span>
        <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-6xl">
          {c.index.h1}
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">{c.index.intro}</p>
      </section>

      {BLOG_CATEGORIES.map((cat) => {
        const inCategory = posts.filter((p) => p.category === cat);
        if (inCategory.length === 0) return null;
        return (
          <section key={cat} aria-labelledby={`blog-${cat}`} className="py-12">
            <h2 id={`blog-${cat}`} className="text-2xl font-semibold tracking-tight">
              {c.category[cat].title}
            </h2>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">{c.category[cat].blurb}</p>
            <PostGrid posts={inCategory} locale={blogLocale} />
          </section>
        );
      })}

      {englishPosts.length > 0 && c.otherLanguage ? (
        <section lang="en" aria-labelledby="blog-english" className="border-t border-black/10 py-12 dark:border-white/10">
          <h2 id="blog-english" lang={blogLocale} className="text-2xl font-semibold tracking-tight">
            {c.otherLanguage.title}
          </h2>
          <p lang={blogLocale} className="mt-2 text-zinc-600 dark:text-zinc-400">
            {c.otherLanguage.blurb}
          </p>
          <PostGrid posts={englishPosts} locale="en" />
        </section>
      ) : null}
    </main>
  );
}
