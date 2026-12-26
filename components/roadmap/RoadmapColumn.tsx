import { getTranslations } from 'next-intl/server';
import { Icon } from '@/components/Icon';
import { Link } from '@/i18n/navigation';
import { RoadmapCard } from './RoadmapCard';
import type { RoadmapItem, RoadmapStatus } from '@/lib/roadmap/types';

export async function RoadmapColumn({
  status,
  items,
}: {
  status: RoadmapStatus;
  items: RoadmapItem[];
}) {
  const t = await getTranslations('Roadmap');
  return (
    <section className="flex flex-col text-ink">
      <header className="pb-6">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-2xl font-[650] tracking-[-0.02em]">{t(`columns.${status}.title`)}</h2>
          <span className="tabular-nums text-muted">{items.length}</span>
        </div>
        <p className="mt-1 text-[0.9375rem] text-muted">{t(`columns.${status}.blurb`)}</p>
      </header>

      {items.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <RoadmapCard key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-2xl bg-cream p-8 text-[0.9375rem] text-muted">
          {t('empty')}
        </div>
      )}

      {status === 'shipped' && (
        <Link
          href="/docs/changelog"
          className="mt-5 inline-flex items-center gap-1.5 self-start font-medium underline-offset-4 hover:underline"
        >
          {t('columns.shipped.changelogLink')}
          <Icon name="arrow-right" className="size-4 rtl:rotate-180" />
        </Link>
      )}
    </section>
  );
}
