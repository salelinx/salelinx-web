import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { PLATFORM_META } from '@/lib/calculators/fees';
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
      'Free calculators for Vinted, Depop, eBay and Etsy sellers: what you keep after fees on every platform, and the Income Tax and National Insurance on reselling profit.',
    contentLocales: TOOLS_CONTENT_LOCALES,
  });
}

// Colour dots per tool, so the hub reads as the same system as the tools.
const DOTS: Record<string, string[]> = {
  'reseller-calculator': ['#09B1BA', '#FF2300', '#0064D2', '#F1641E'],
  'vinted-fee-calculator': [PLATFORM_META.vinted.color],
  'depop-fee-calculator': [PLATFORM_META.depop.color],
  'ebay-fee-calculator': [PLATFORM_META['ebay-private'].color],
  'reseller-tax-calculator': ['#18181b'],
};

export default async function ToolsHubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-28 sm:px-6">
      <header className="pt-16 pb-12 sm:pt-24">
        <h1 className="max-w-3xl text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">
          Calculators for resellers
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600">
          What you keep after fees on Vinted, Depop, eBay and Etsy, and what HMRC wants from the profit. Free, no
          sign-up, and what you type stays in your browser unless you copy a link to share it.
        </p>
      </header>
      <ul className="border-t border-zinc-200">
        {TOOL_PAGES.map((p) => (
          <li key={p.slug} className="border-b border-zinc-200">
            <Link
              href={`/tools/${p.slug}`}
              className="group grid gap-x-8 gap-y-2 py-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 sm:grid-cols-[minmax(0,20rem)_1fr_auto] sm:items-center"
            >
              <span className="flex items-center gap-3">
                <span aria-hidden className="flex -space-x-1">
                  {(DOTS[p.slug] ?? []).map((c) => (
                    <span key={c} className="h-3 w-3 rounded-full ring-2 ring-white" style={{ background: c }} />
                  ))}
                </span>
                <span className="text-xl font-semibold tracking-tight group-hover:underline group-hover:decoration-zinc-300 group-hover:underline-offset-4">
                  {p.h1}
                </span>
              </span>
              <span className="text-zinc-600">{p.blurb}</span>
              <span className="hidden text-sm font-medium text-zinc-400 transition-colors group-hover:text-zinc-950 sm:block">
                Open
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
