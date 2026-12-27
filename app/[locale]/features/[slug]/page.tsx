import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { AuthSwitch } from '@/components/AuthSwitch';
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

const MONO = 'font-mono text-[0.68rem] uppercase tracking-[0.12em]';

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
    <main lang={contentLocale} className="mx-auto w-full max-w-3xl px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="pt-20 pb-10 sm:pt-28">
        <Link href="/features" className={`${MONO} text-zinc-600 dark:text-zinc-400`}>
          {c.features}
        </Link>
        <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          {page.title}
        </h1>
        <p className="mt-6 text-lg text-zinc-600 dark:text-zinc-400">{page.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <AuthSwitch
            signedIn={
              <InstallExtensionButton
                label={c.addToChrome}
                className="inline-flex items-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
              />
            }
            signedOut={
              <Link
                href="/auth/signup"
                className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
              >
                {c.trial}
              </Link>
            }
          />
          <Link
            href="/pricing"
            className="rounded-full border border-black/10 px-6 py-3 text-sm font-medium dark:border-white/20"
          >
            {c.pricing}
          </Link>
        </div>
        {page.image && (
          <Image
            src={page.image.src}
            alt={page.image.alt}
            width={720}
            height={378}
            quality={90}
            className="mt-12 h-auto w-full rounded-2xl border border-black/10 dark:border-white/15"
          />
        )}
      </section>

      <section className="border-t border-black/10 py-12 dark:border-white/10">
        <h2 className="text-2xl font-semibold tracking-tight">{c.howItWorks}</h2>
        <ol className="mt-6 list-decimal space-y-3 pl-5 text-zinc-700 dark:text-zinc-300">
          {page.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="border-t border-black/10 py-12 dark:border-white/10">
        <h2 className="text-2xl font-semibold tracking-tight">{c.why}</h2>
        <div className="mt-6 space-y-6">
          {page.points.map(({ title, body }) => (
            <div key={title}>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-zinc-600 dark:text-zinc-400">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-black/10 py-12 dark:border-white/10">
        <h2 className="text-2xl font-semibold tracking-tight">{c.questions}</h2>
        <div className="mt-6 space-y-6">
          {page.faq.map(({ q, a }) => (
            <div key={q}>
              <h3 className="font-semibold">{q}</h3>
              <p className="mt-1 text-zinc-600 dark:text-zinc-400">{a}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-sm">
          {c.walkthrough}{' '}
          <Link href={page.doc.path} className="underline underline-offset-4">
            {page.doc.label}
          </Link>
        </p>
        {guides.length > 0 && (
          <div className="mt-6 text-sm">
            <p className="font-semibold">{c.related}</p>
            <ul className="mt-2 space-y-1.5">
              {guides.map((guide) => (
                <li key={guide.slug}>
                  <Link href={`/blog/${guide.slug}`} className="underline underline-offset-4">
                    {guide.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="border-t border-black/10 py-12 dark:border-white/10">
        <h2 className="text-lg font-semibold">{c.more}</h2>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {LANDING_PAGES.filter((p) => p.slug !== slug).map((p) => (
            <li key={p.slug}>
              <Link
                href={`/features/${p.slug}`}
                className="text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white"
              >
                {getLandingPage(p.slug, locale)?.navLabel ?? p.navLabel}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
