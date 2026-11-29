import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { Breadcrumbs } from '@/components/docs/Breadcrumbs';
import { PostCard } from '@/components/blog/PostCard';
import { PostCta } from '@/components/blog/PostCta';
import { FeeCalculator } from '@/components/calculators/FeeCalculator';
import { TaxCalculator } from '@/components/calculators/TaxCalculator';
import { ToolSwitcher } from '@/components/calculators/ToolSwitcher';
import { getPost } from '@/lib/blog/posts';
import type { PostMetadata } from '@/lib/blog/types';
import { organizationNode } from '@/lib/docs/jsonld';
import { SITE_URL, absoluteUrl, pageMetadata } from '@/lib/site';
import { TOOLS_CONTENT_LOCALES, TOOL_PAGES, getToolPage } from '@/lib/tools/pages';

// Only the pages generateStaticParams lists exist. Rendering an unknown slug
// on demand reached notFound() in a static route, and next-intl then read the
// request headers, which Next refuses at runtime: every mistyped or retired
// URL answered 500 instead of 404, and crawlers back off from a site that
// returns server errors.
export const dynamicParams = false;

export function generateStaticParams() {
  return TOOL_PAGES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = getToolPage(slug);
  if (!page) return {};
  return pageMetadata({
    locale,
    path: `/tools/${slug}`,
    title: page.metaTitle,
    description: page.metaDescription,
    contentLocales: TOOLS_CONTENT_LOCALES,
  });
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const page = getToolPage(slug);
  if (!page) notFound();

  const url = absoluteUrl(routing.defaultLocale, `/tools/${slug}`);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: page.h1,
        description: page.metaDescription,
        url,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        inLanguage: 'en-GB',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Calculators', item: absoluteUrl(routing.defaultLocale, '/tools') },
          { '@type': 'ListItem', position: 2, name: page.h1 },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: page.faq.map(({ q, a }) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
      organizationNode(),
    ],
  };
  const guides = page.guides
    .map((s) => getPost(s)?.metadata)
    .filter((m): m is PostMetadata => Boolean(m));

  return (
    <main className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="pt-8 pb-7 sm:pt-10 sm:pb-8">
        <Breadcrumbs trail={[{ label: 'Calculators', href: '/tools' }, { label: page.h1 }]} />
        <h1 className="mt-6 max-w-4xl text-[2.4rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-[3.5rem]">
          {page.h1}
        </h1>
        <p className="mt-4 max-w-3xl text-[1.0625rem] leading-relaxed text-pretty text-zinc-600 sm:text-lg">{page.answer}</p>
      </header>

      <ToolSwitcher current={slug} />
      <div className="mt-4">
        {page.tool.kind === 'fees' ? <FeeCalculator focus={page.tool.focus} /> : <TaxCalculator />}
      </div>

      <article className="mx-auto max-w-3xl pt-20 sm:pt-28">
        {page.sections.map((s) => (
          <section key={s.heading} className="mt-14 first:mt-0">
            <h2 className="text-2xl font-semibold tracking-tight text-balance">{s.heading}</h2>
            <div className="text-[1.0625rem] leading-relaxed text-zinc-700 [&_li]:mt-2 [&_p]:mt-4 [&_strong]:font-semibold [&_strong]:text-zinc-950 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:ps-5 [&_ul]:marker:text-zinc-400">
              {s.body}
            </div>
          </section>
        ))}

        <section className="mt-16" aria-labelledby="tool-faq">
          <h2 id="tool-faq" className="text-2xl font-semibold tracking-tight">
            Questions
          </h2>
          <div className="mt-4 border-t border-zinc-200">
            {page.faq.map(({ q, a }) => (
              <div key={q} className="border-b border-zinc-200 py-6">
                <h3 className="text-[1.0625rem] font-semibold tracking-tight text-zinc-950">{q}</h3>
                <p className="mt-2 leading-relaxed text-zinc-700">{a}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-zinc-500">
            Written by the SaleLinx team, last checked {page.checked}. We are not accountants: this is general
            information, not financial or tax advice.
          </p>
        </section>
      </article>

      {guides.length > 0 ? (
        <section aria-labelledby="tool-guides" className="mx-auto max-w-5xl pt-20">
          <h2 id="tool-guides" className="text-2xl font-semibold tracking-tight">
            Guides that go deeper
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {guides.map((g) => (
              <li key={g.slug}>
                <PostCard post={g} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mx-auto max-w-3xl pb-24">
        <PostCta />
      </div>
    </main>
  );
}
