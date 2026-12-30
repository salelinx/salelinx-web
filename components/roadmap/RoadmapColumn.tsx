import { getTranslations } from 'next-intl/server';
import { Icon, type IconName } from '@/components/Icon';
import { Link } from '@/i18n/navigation';
import { RoadmapCard } from './RoadmapCard';
import type { RoadmapItem, RoadmapStatus } from '@/lib/roadmap/types';

const STAGE: Record<RoadmapStatus, { icon: IconName; rail: string; node: string }> = {
  shipped: {
    icon: 'send',
    rail: 'border-vinted',
    node: 'bg-vinted',
  },
  building: {
    icon: 'hammer',
    rail: 'border-dashed border-ebay',
    node: 'bg-ebay',
  },
  exploring: {
    icon: 'search',
    rail: 'border-dashed border-depop',
    node: 'bg-depop',
  },
};

export async function RoadmapColumn({
  status,
  items,
}: {
  status: RoadmapStatus;
  items: RoadmapItem[];
}) {
  const t = await getTranslations('Roadmap');
  const stage = STAGE[status];
  return (
    <section
      className={`relative ms-7 border-s-4 pb-10 ps-12 text-ink last:pb-0 lg:ms-0 lg:border-0 lg:pb-0 lg:pe-6 lg:ps-0 lg:pt-12 lg:last:pe-0 ${stage.rail}`}
    >
      <span
        className={`absolute -start-[30px] top-0 grid size-14 place-items-center rounded-full text-white ring-[6px] ring-background lg:start-0 lg:-translate-y-1/2 ${stage.node}`}
      >
        {status === 'building' && (
          <span className="absolute inset-1.5 animate-[ping_2.5s_cubic-bezier(0,0,0.2,1)_infinite] rounded-full bg-ebay motion-reduce:hidden" />
        )}
        <Icon name={stage.icon} className="relative size-6" />
      </span>
      <header className="pt-2 lg:pt-0">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[2rem] font-[650] leading-tight tracking-[-0.03em] rtl:tracking-normal">
            {t(`columns.${status}.title`)}
          </h2>
          <span className="rounded-full bg-ink/[0.07] px-2.5 py-0.5 text-sm font-semibold tabular-nums">
            {items.length}
          </span>
        </div>
        <p className="mt-1 text-[0.9375rem] text-muted">{t(`columns.${status}.blurb`)}</p>
      </header>

      {items.length > 0 ? (
        <ul className="mt-6 grid gap-3">
          {items.map((item) => (
            <RoadmapCard key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-[0.9375rem] text-muted">{t('empty')}</p>
      )}
      {status === 'shipped' && (
        <Link
          href="/docs/changelog"
          className="mt-4 inline-flex items-center gap-1.5 font-medium underline-offset-4 hover:underline"
        >
          {t('columns.shipped.changelogLink')}
          <Icon name="arrow-right" className="size-4 rtl:rotate-180" />
        </Link>
      )}
    </section>
  );
}
