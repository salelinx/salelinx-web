import { Link } from '@/i18n/navigation';
import type { Marketplace } from '@/lib/docs/types';
import { MARKETPLACE_LABELS } from '@/lib/docs/status';

const MARKETPLACES: Marketplace[] = ['depop', 'vinted', 'ebay'];

export function MarketplaceLogoRow() {
  return (
    <div className="grid grid-cols-3 gap-3">
      {MARKETPLACES.map((m) => (
        <Link
          key={m}
          href={`/docs/status#${m}`}
          className="flex items-center justify-center rounded-2xl bg-cream py-4 text-sm font-medium tracking-tight text-ink/80 transition-colors hover:bg-white hover:text-ink"
        >
          {MARKETPLACE_LABELS[m]}
        </Link>
      ))}
    </div>
  );
}
