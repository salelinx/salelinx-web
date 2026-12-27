import { SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/site';
import { AUTHORS, BLOG_LOCALES, listPosts } from '@/lib/blog/posts';

export const dynamic = 'force-static';

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const midnight = (date: string) => `${date}T00:00:00Z`;

export function GET() {
  const posts = BLOG_LOCALES.flatMap((locale) =>
    listPosts(locale).map(({ metadata }) => ({
      ...metadata,
      locale,
      url: absoluteUrl(locale, `/blog/${metadata.slug}`),
    })),
  ).sort((a, b) => b.updated.localeCompare(a.updated));

  const entries = posts.map(
    (p) => `  <entry xml:lang="${p.locale}">
    <id>${p.url}</id>
    <title>${escape(p.title)}</title>
    <link href="${p.url}"/>
    <published>${midnight(p.published)}</published>
    <updated>${midnight(p.updated)}</updated>
    <author><name>${AUTHORS[p.author]}</name></author>
    <summary>${escape(p.description)}</summary>
  </entry>`,
  );

  const body = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${SITE_URL}/feed.xml</id>
  <title>${SITE_NAME} seller guides</title>
  <link rel="self" href="${SITE_URL}/feed.xml"/>
  <link rel="hub" href="https://pubsubhubbub.appspot.com/"/>
  <link href="${SITE_URL}/blog"/>
  <updated>${midnight(posts[0].updated)}</updated>
${entries.join('\n')}
</feed>
`;

  return new Response(body, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
}
