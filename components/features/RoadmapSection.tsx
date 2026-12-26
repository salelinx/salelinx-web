import { getTranslations } from 'next-intl/server';
import { SectionHeading } from '@/components/home/SectionHeading';
import { RoadmapColumn } from '@/components/roadmap/RoadmapColumn';
import { getCachedRoadmapItems } from '@/lib/roadmap/data';
import { ROADMAP_STATUSES, itemsByStatus } from '@/lib/roadmap/types';

// The public roadmap. `standalone` is the /roadmap page (h1); the default is
// the last homepage section, under the FAQ. Same split as PricingSection.
// Cards come from roadmap_items and are edited in /admin/roadmap; the header,
// column and tag labels stay in messages/*.json under Roadmap.
export async function RoadmapSection({ standalone = false }: { standalone?: boolean } = {}) {
  const [t, items] = await Promise.all([
    getTranslations('Roadmap'),
    getCachedRoadmapItems(),
  ]);

  // Read failed. The homepage leaves the section out rather than show three
  // empty columns, which would read as "nothing planned"; the /roadmap page
  // keeps its heading and drops only the board.
  if (!items && !standalone) return null;

  return (
    <section
      id="roadmap"
      className={`py-14 sm:py-20 ${standalone ? '' : 'scroll-mt-20'}`}
    >
      {standalone ? (
        <div className="pb-12">
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            {t('sectionHeader.title')}
          </h1>
          <p className="mt-5 max-w-2xl text-base text-zinc-600 dark:text-zinc-400">
            {t('sectionHeader.body')}
          </p>
        </div>
      ) : (
        <SectionHeading title={t('sectionHeader.title')} body={t('sectionHeader.body')} />
      )}

      {items && (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-4">
          {ROADMAP_STATUSES.map((status) => (
            <RoadmapColumn
              key={status}
              status={status}
              items={itemsByStatus(items, status)}
            />
          ))}
        </div>
      )}

      <div className="mt-10 flex flex-col items-start gap-6 rounded-3xl bg-cream p-6 text-ink sm:rounded-[30px] sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-2xl font-[650] tracking-[-0.02em]">{t('request.eyebrow')}</h3>
          <p className="mt-1 max-w-2xl text-muted">{t('request.body')}</p>
        </div>
        <a
          href="mailto:hello@salelinx.com"
          className="inline-flex h-12 shrink-0 items-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
        >
          {t('request.cta')}
        </a>
      </div>
    </section>
  );
}
