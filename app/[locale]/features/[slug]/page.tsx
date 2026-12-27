import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { DeviceInstallButton } from '@/components/AppButtons';
import { AuthSwitch } from '@/components/AuthSwitch';
import { Icon } from '@/components/Icon';
import { ToolScreen, type ScreenTool } from '@/components/features/ToolScreen';
import { BUTTON, FinalCta } from '@/components/home/FinalCta';
import { FaqRow } from '@/components/home/HomeFaq';
import { AlsoOn } from '@/components/home/Hero';
import { CONTAINER, SectionHeading } from '@/components/home/SectionHeading';
import { ShopBlocks } from '@/components/home/ShopBlocks';
import { getPost } from '@/lib/blog/posts';
import {
  LANDING_COPY,
  LANDING_PAGES,
  getLandingPage,
  landingContentLocales,
  landingLocaleFor,
} from '@/lib/landing/pages';
import { absoluteUrl, pageMetadata } from '@/lib/site';

// Only the pages generateStaticParams lists exist. Rendering an unknown slug
// on demand reached notFound() in a static route, and next-intl then read the
// request headers, which Next refuses at runtime: every mistyped or retired
// URL answered 500 instead of 404, and crawlers back off from a site that
// returns server errors.
export const dynamicParams = false;

export function generateStaticParams() {
  return LANDING_PAGES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = getLandingPage(slug, locale);
  if (!page) return {};
  return pageMetadata({
    locale,
    path: `/features/${slug}`,
    title: page.metaTitle,
    description: page.metaDescription,
    // English, plus French and German where lib/landing/pages.<locale>.ts
    // has the page. Other locales canonicalize to the English URL.
    contentLocales: landingContentLocales(slug),
    image: page.image,
  });
}

const TOOLS: Record<string, ScreenTool | undefined> = {
  crosslist: 'crosslist',
  'vinted-to-ebay': 'crosslist',
  'create-listing': 'createListing',
  'csv-import': 'csvImport',
  'my-listings': 'listings',
  'bulk-edit': 'bulkEdit',
  'ebay-bulk-edit': 'bulkEdit',
  'shop-designer': 'shopDesigner',
  'link-listings': 'linking',
  'depop-auto-refresh': 'refresh',
  'relist-depop-vinted': 'relist',
  'depop-vinted-follow-bot': 'followBot',
  'automatic-price-drops': 'priceDrops',
  'dead-stock': 'deadStock',
  offers: 'offers',
  'auto-accept-offers': 'autoAccept',
  'send-offers': 'autoOffers',
  messages: 'messages',
  restocker: 'restocker',
  'print-shipping-labels': 'labels',
  analytics: 'analytics',
  'cloud-backup': 'backup',
};

const SECTION = `${CONTAINER} pt-14 sm:pt-20`;
const CHIP =
  'inline-flex h-11 items-center rounded-xl px-4 text-[0.9375rem] font-medium ring-1 ring-inset ring-ink/15 transition-colors hover:bg-ink/5';

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const page = getLandingPage(slug, locale);
  if (!page) notFound();
  const contentLocale = landingLocaleFor(slug, locale);
  const c = LANDING_COPY[contentLocale];
  const t = await getTranslations({ locale: contentLocale, namespace: 'Home' });
  const tool = TOOLS[slug];
  const url = absoluteUrl(contentLocale, `/features/${slug}`);
  // A French or German page links only French or German guides; the English
  // pages link the English ones.
  const guides = (page.guides ?? [])
    .map((guide) => getPost(guide, contentLocale)?.metadata)
    .filter((m) => m !== undefined);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        '@id': `${url}#howto`,
        name: page.title,
        description: page.metaDescription,
        inLanguage: contentLocale,
        step: page.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
      },
      {
        '@type': 'FAQPage',
        inLanguage: contentLocale,
        mainEntity: page.faq.map(({ q, a }) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: c.features,
            item: absoluteUrl(contentLocale, '/features'),
          },
          { '@type': 'ListItem', position: 2, name: page.navLabel },
        ],
      },
    ],
  };

  return (
    <main lang={contentLocale} className="home-page flex flex-1 flex-col text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className={`${CONTAINER} pt-8 text-center sm:pt-14`}>
        <Link
          href="/features"
          className="inline-flex h-8 items-center rounded-full bg-cream px-3.5 text-sm font-medium text-muted transition-colors hover:text-ink"
        >
          {c.features}
        </Link>
        <h1 className="mx-auto mt-5 max-w-5xl text-balance text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] sm:text-[3.5rem] lg:text-[4.25rem] rtl:tracking-normal">
          {page.title}
        </h1>
        {tool && (
          <p className="mx-auto mt-4 max-w-2xl text-balance text-[1.0625rem] leading-normal text-muted sm:text-xl">
            {t(`toolWall.tools.${tool}`)}
          </p>
        )}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <AuthSwitch
            signedIn={null}
            signedOut={
              <Link href="/auth/signup" className={`${BUTTON} bg-ink text-white hover:bg-ink/85`}>
                {t('ctaGetStarted')}
              </Link>
            }
          />
          <DeviceInstallButton
            label={t('ctaAddToChrome')}
            className={`${BUTTON} ring-1 ring-inset ring-ink/15 hover:bg-ink/5`}
          />
        </div>
        <AlsoOn label={t('alsoOn')} chromeLabel={t('chromeOnComputer')} className="mt-2" />
        {tool && (
          <div className="relative mt-10 pb-16 sm:mt-14 sm:pb-24">
            <ShopBlocks
              className="absolute inset-x-0 bottom-0 h-[62%] overflow-hidden rounded-3xl sm:rounded-[30px]"
              cell="items-end pb-5 sm:pb-8"
              unit="clamp(3.5px, 0.4vw, 5.5px)"
            />
            <div className="relative mx-auto aspect-[1000/625] w-[92%] max-w-[1000px]">
              <ToolScreen tool={tool} />
            </div>
          </div>
        )}
      </section>

      <section className={SECTION}>
        <p className="mx-auto max-w-3xl text-balance text-center text-xl font-medium leading-snug tracking-[-0.01em] sm:text-[1.75rem] sm:leading-[1.3] rtl:tracking-normal">
          {page.intro}
        </p>
      </section>

      <section className={SECTION}>
        <SectionHeading title={c.howItWorks} />
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
          {page.steps.map((step, i) => (
            <li key={step} className="rounded-3xl bg-cream p-6 sm:rounded-[30px] sm:p-7">
              <span className="grid size-10 place-items-center rounded-full bg-ink font-semibold text-white">
                {i + 1}
              </span>
              <p className="mt-5 text-pretty text-[1.0625rem] leading-normal">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={SECTION}>
        <div className="rounded-3xl bg-ink px-6 py-10 text-white sm:rounded-[30px] sm:px-12 sm:py-16">
          <h2 className="text-balance text-[2rem] font-[650] leading-[1.05] tracking-[-0.03em] sm:text-[2.75rem] lg:text-[3.25rem] rtl:tracking-normal">
            {c.why}
          </h2>
          <div className="mt-8 grid gap-x-10 gap-y-8 sm:mt-12 md:grid-flow-col md:auto-cols-fr">
            {page.points.map(({ title, body }) => (
              <div key={title} className="border-t border-white/20 pt-5">
                <h3 className="text-[1.375rem] font-[650] leading-tight tracking-[-0.02em] rtl:tracking-normal">
                  {title}
                </h3>
                <p className="mt-2 text-pretty leading-relaxed text-[#d5cfc4]">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 pt-14 sm:px-6 sm:pt-20">
        <SectionHeading title={c.questions} />
        <ul className="flex flex-col gap-2">
          {page.faq.map(({ q, a }, i) => (
            <FaqRow key={q} name="feature-faq" open={i === 0} q={q}>
              {a}
            </FaqRow>
          ))}
          {guides.map((guide) => (
            <li key={guide.slug}>
              <Link
                href={`/blog/${guide.slug}`}
                className="flex items-center justify-between gap-6 rounded-2xl px-5 py-4 font-medium ring-1 ring-inset ring-ink/15 transition-colors hover:bg-ink/5 sm:px-6"
              >
                {guide.title}
                <Icon name="arrow-right" className="size-5 shrink-0 rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center">
          {c.walkthrough}{' '}
          <Link href={page.doc.path} className="font-medium underline underline-offset-4">
            {page.doc.label}
          </Link>
        </p>
      </section>

      <section className={SECTION}>
        <SectionHeading title={c.more} />
        <ul className="mx-auto flex max-w-5xl flex-wrap justify-center gap-2">
          {LANDING_PAGES.filter((p) => p.slug !== slug).map((p) => (
            <li key={p.slug}>
              <Link href={`/features/${p.slug}`} className={CHIP}>
                {getLandingPage(p.slug, locale)?.navLabel ?? p.navLabel}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div lang={locale}>
        <FinalCta />
      </div>
    </main>
  );
}
