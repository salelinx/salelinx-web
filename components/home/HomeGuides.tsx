import { getLocale, getTranslations } from 'next-intl/server';
import { Icon } from '@/components/Icon';
import { Reveal } from '@/components/Reveal';
import { Link } from '@/i18n/navigation';
import { BLOG_COPY } from '@/lib/blog/copy';
import { blogLocaleFor, getPost, listPosts } from '@/lib/blog/posts';
import { TOOL_PAGES } from '@/lib/tools/pages';
import { CONTAINER, SectionHeading } from './SectionHeading';

const TAX_SLUG = 'reseller-tax-calculator';
// Picked by hand: newest first would lead with seasonal posts that date.
const FEATURED = ['how-to-get-more-sales-on-depop', 'vinted-items-not-selling', 'ebay-fees-uk'];
const CARD = 'basis-full overflow-hidden rounded-3xl sm:basis-[calc(50%-0.5rem)] sm:rounded-[30px] xl:basis-[calc(25%-0.75rem)]';

export async function HomeGuides() {
  const [t, locale] = await Promise.all([getTranslations('Home.guides'), getLocale()]);
  // es, ar and zh have no guides of their own, and the calculators are UK figures in English.
  const blogLocale = blogLocaleFor(locale);
  if (blogLocale !== locale) return null;
  const tax = locale === 'en' ? TOOL_PAGES.find((p) => p.slug === TAX_SLUG) : undefined;
  const posts = locale === 'en' ? FEATURED.flatMap((slug) => getPost(slug) ?? []) : listPosts(blogLocale).slice(0, 3);

  return (
    <section className={`${CONTAINER} py-14 sm:py-20`}>
      <SectionHeading title={t('title')} />
      <Reveal className="flex flex-wrap justify-center gap-4">
        {tax && (
          <div className={`${CARD} flex flex-col bg-ink p-6 text-white sm:p-7`}>
            <span className="grid size-12 place-items-center rounded-2xl bg-white/10">
              <Icon name="calculator" className="size-6" />
            </span>
            <h3 className="mt-5 text-2xl font-[650] leading-tight tracking-[-0.02em]">{tax.h1}</h3>
            <p className="mt-2 leading-normal text-white/75">{tax.blurb}</p>
            <Link
              href={`/tools/${tax.slug}`}
              className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-white px-5 font-medium text-ink transition-colors hover:bg-white/90"
            >
              {t('taxCta')}
            </Link>
            <p className="mt-auto pt-6 text-sm text-white/60">{t('feeCalculators')}</p>
            <ul className="mt-2 flex flex-wrap gap-2 text-sm font-medium">
              {TOOL_PAGES.filter((p) => p.slug !== TAX_SLUG).map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/tools/${p.slug}`}
                    className="inline-flex rounded-full px-3 py-1 ring-1 ring-inset ring-white/25 transition-colors hover:bg-white/10"
                  >
                    {p.navLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {posts.map(({ metadata: post }) => (
          <Link key={post.slug} href={`/blog/${post.slug}`} className={`${CARD} group flex flex-col bg-cream text-ink`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/blog/covers/${post.slug}.svg`}
              alt=""
              width={640}
              height={360}
              loading="lazy"
              className="aspect-[16/9] w-full object-cover"
            />
            <div className="flex flex-1 flex-col p-5 sm:p-6">
              <h3 className="text-lg font-[650] leading-snug tracking-[-0.01em] text-balance group-hover:underline group-hover:underline-offset-4">
                {post.title}
              </h3>
              <p className="mt-2 line-clamp-3 text-[0.9375rem] leading-normal text-muted max-xl:hidden">{post.description}</p>
              <span className="mt-auto pt-4 text-sm text-muted">
                {BLOG_COPY[blogLocale].minRead(post.readingMinutes)}
              </span>
            </div>
          </Link>
        ))}
      </Reveal>
      <p className="mt-8 text-center">
        <Link href="/blog" className="font-medium text-ink underline underline-offset-4">
          {t('all')}
        </Link>
      </p>
    </section>
  );
}
