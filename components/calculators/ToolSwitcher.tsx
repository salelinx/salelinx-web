import { Link } from '@/i18n/navigation';
import { TOOL_PAGES } from '@/lib/tools/pages';

// Moves between the calculators. Each one is its own page (own title, own
// search result), so this is navigation, not a client-side tab.
//
// Phones get a full-width bar of equal cells with short labels, so every
// option, the current one included, is on screen down to 320px; from sm up it
// is a pill row with the full labels and a Fees / Tax grouping.
const SHORT: Record<string, string> = {
  'reseller-calculator': 'All',
  'reseller-tax-calculator': 'Tax',
};

export function ToolSwitcher({ current }: { current: string }) {
  const fees = TOOL_PAGES.filter((p) => p.tool.kind === 'fees');
  const tax = TOOL_PAGES.filter((p) => p.tool.kind === 'tax');
  const item = (slug: string, label: string) => {
    const active = slug === current;
    const short = SHORT[slug] ?? label;
    return (
      <Link
        key={slug}
        href={`/tools/${slug}`}
        aria-current={active ? 'page' : undefined}
        aria-label={short !== label ? label : undefined}
        className={`rounded-full px-2 py-2 text-center text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 sm:shrink-0 sm:px-4 ${
          active ? 'bg-zinc-950 text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
        }`}
      >
        <span className="sm:hidden">{short}</span>
        <span className="hidden sm:inline">{label}</span>
      </Link>
    );
  };
  return (
    <nav aria-label="Calculators">
      <div className="grid grid-cols-5 gap-1 rounded-full border border-zinc-200 bg-white p-1 sm:inline-flex sm:items-center">
        <span className="hidden ps-3 pe-1 text-sm text-zinc-400 sm:inline">Fees</span>
        {fees.map((p) => item(p.slug, p.navLabel))}
        <span aria-hidden className="mx-1 hidden h-5 w-px bg-zinc-200 sm:block" />
        {tax.map((p) => item(p.slug, 'Tax for the year'))}
      </div>
    </nav>
  );
}
