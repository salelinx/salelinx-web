import { Link } from '@/i18n/navigation';
import { BLOG_COPY } from '@/lib/blog/copy';
import { categoryTitle, formatPostDate } from '@/lib/blog/posts';
import type { BlogLocale, PostMetadata } from '@/lib/blog/types';

const META = 'text-sm text-muted';

export function PostCard({
  post,
  headingLevel = 'h2',
  locale = 'en',
  linkLocale,
}: {
  post: PostMetadata;
  headingLevel?: 'h2' | 'h3';
  // The post's own language, for its labels and date.
  locale?: BlogLocale;
  // Set when the card is shown outside its own language (an author page
  // listing French posts in English): a French post exists only at
  // /fr/blog/<slug>, so the link must not follow the reader's locale.
  linkLocale?: BlogLocale;
}) {
  const Heading = headingLevel;
  return (
    <Link
      href={`/blog/${post.slug}`}
      locale={linkLocale}
      className="flex h-full flex-col overflow-hidden rounded-3xl bg-cream text-ink transition-colors hover:bg-white"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/blog/covers/${post.slug}.svg`}
        alt=""
        width={640}
        height={360}
        loading="lazy"
        className="aspect-[16/9] w-full object-cover"
      />
      <div className="flex flex-1 flex-col p-6">
        <span className={META}>
          {categoryTitle(post.category, locale)}
        </span>
        <Heading className="mt-2 text-xl font-[650] leading-snug tracking-[-0.02em] text-balance">
          {post.title}
        </Heading>
        <p className="mt-2 flex-1 text-[0.9375rem] leading-normal text-muted">
          {post.description}
        </p>
        <span className={`${META} mt-5`}>
          {formatPostDate(post.published, locale)} &middot; {BLOG_COPY[locale].minRead(post.readingMinutes)}
        </span>
      </div>
    </Link>
  );
}
