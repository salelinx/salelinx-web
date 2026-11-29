import { BLOG_COPY } from '@/lib/blog/copy';
import { categoryTitle, resolvePost } from '@/lib/blog/posts';
import { OG_SIZE, articleOgImage } from '@/lib/og/article-card';

// Per-post Open Graph image; the page sets segmentOgImage: true so the
// generic /og.png does not shadow it. Same card as the docs articles.

export const alt = 'SaleLinx blog';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const found = resolvePost(locale, slug);
  const post = found?.post;
  const postLocale = found?.locale ?? 'en';

  return articleOgImage({
    section: BLOG_COPY[postLocale].guides,
    eyebrow: post ? categoryTitle(post.metadata.category, postLocale) : undefined,
    title: post?.metadata.title ?? 'SaleLinx Guides',
    description: post?.metadata.description,
    marketplaces: post?.metadata.marketplaces,
  });
}
