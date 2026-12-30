import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { FinalCta } from '@/components/home/FinalCta';
import { CONTAINER } from '@/components/home/SectionHeading';
import { pageMetadata } from '@/lib/site';
import { TOOLS_CONTENT_LOCALES, TOOL_PAGES } from '@/lib/tools/pages';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({
    locale,
    path: '/tools',
    title: 'Free fee and tax calculators for UK resellers',
    description:
      'Free calculators for Vinted, Depop, eBay and Etsy sellers: what you keep after fees on every platform, and the Income Tax and National Insurance on profit.',
    contentLocales: TOOLS_CONTENT_LOCALES,
  });
}

const DOTS: Record<string, string[]> = {
  'reseller-calculator': ['bg-depop', 'bg-vinted', 'bg-ebay'],
  'vinted-fee-calculator': ['bg-vinted'],
  'depop-fee-calculator': ['bg-depop'],
  'ebay-fee-calculator': ['bg-ebay'],
  'reseller-tax-calculator': ['bg-ink'],
};

export default async function ToolsHubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="home-page flex flex-1 flex-col text-ink">
      <header className={`${CONTAINER} pt-8 text-center sm:pt-14`}>
        <h1 className="mx-auto max-w-5xl text-balance text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] sm:text-[3.5rem] lg:text-[4.25rem]">
          Calculators for resellers
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-[1.0625rem] leading-normal text-muted sm:text-xl">
          What you keep after fees on Vinted, Depop, eBay and Etsy, and what HMRC wants from the profit. Free, no
          sign-up, and what you type stays in your browser unless you copy a link to share it.
        </p>
      </header>
      <ul className={`${CONTAINER} grid gap-3 pt-10 sm:grid-cols-2 sm:pt-14 lg:grid-cols-3`}>
        {TOOL_PAGES.map((p, i) => (
          <li key={p.slug} className={i === 0 ? 'sm:col-span-2' : ''}>
            <Link
              href={`/tools/${p.slug}`}
              className="flex h-full flex-col rounded-3xl bg-cream p-6 transition-colors hover:bg-white sm:rounded-[30px] sm:p-8"
            >
              <span aria-hidden className="flex gap-1.5">
                {(DOTS[p.slug] ?? []).map((c) => (
                  <span key={c} className={`size-4 rounded-full ${c}`} />
                ))}
              </span>
              <h2 className="mt-5 text-[1.5rem] font-[650] leading-tight tracking-[-0.02em]">{p.h1}</h2>
              <p className="mt-2 text-pretty leading-normal text-muted">{p.blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
      <FinalCta />
    </main>
  );
}
