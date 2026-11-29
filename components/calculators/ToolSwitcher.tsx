import { Link } from '@/i18n/navigation';
import { TOOL_PAGES } from '@/lib/tools/pages';

// Moves between the calculators. Each one is its own page (own title, own
// search result), so this is navigation, not a client-side tab.
export function ToolSwitcher({ current }: { current: string }) {
  const fees = TOOL_PAGES.filter((p) => p.tool.kind === 'fees');
  const tax = TOOL_PAGES.filter((p) => p.tool.kind === 'tax');
  const item = (slug: string, label: string) => {
    const active = slug === current;
    return (
      <Link
        key={slug}
        href={`/tools/${slug}`}
        aria-current={active ? 'page' : undefined}
        className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
          active ? 'bg-zinc-950 text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
        }`}
      >
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label="Calculators" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white p-1">
        <span className="ps-3 pe-1 text-sm text-zinc-400">Fees</span>
        {fees.map((p) => item(p.slug, p.navLabel))}
        <span aria-hidden className="mx-1 h-5 w-px bg-zinc-200" />
        {tax.map((p) => item(p.slug, 'Tax for the year'))}
      </div>
    </nav>
  );
}
