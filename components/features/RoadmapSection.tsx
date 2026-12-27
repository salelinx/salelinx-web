import { getTranslations } from 'next-intl/server';
import { SectionHeading } from '@/components/home/SectionHeading';
import { RoadmapColumn } from '@/components/roadmap/RoadmapColumn';
import { getCachedRoadmapItems } from '@/lib/roadmap/data';
import { itemsByStatus, type RoadmapStatus } from '@/lib/roadmap/types';

const ORDER: RoadmapStatus[] = ['shipped', 'building', 'exploring'];

// The public roadmap. `standalone` is the /roadmap page (h1); the default is
// the homepage section, under the FAQ. Same split as PricingSection.
// Cards come from roadmap_items and are edited in /admin/roadmap; the header,
// column and tag labels stay in messages/*.json under Roadmap.
export async function RoadmapSection({ standalone = false }: { standalone?: boolean } = {}) {
  const [t, items] = await Promise.all([
    getTranslations('Roadmap'),
    getCachedRoadmapItems(),
  ]);

  // Read failed. The homepage leaves the section out rather than show three
  // empty groups, which would read as "nothing planned"; the /roadmap page
  // keeps its heading and drops only the board.
  if (!items && !standalone) return null;

  return (
    <section
      id="roadmap"
      className={`py-14 sm:py-20 ${standalone ? '' : 'scroll-mt-20'}`}
    >
      {standalone ? (
        <div className="pb-10 text-ink sm:pb-14">
          <h1 className="text-balance text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] sm:text-[3.5rem] rtl:tracking-normal">
            {t('sectionHeader.title')}
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-[1.0625rem] leading-normal text-muted sm:text-lg">
            {t('sectionHeader.body')}
          </p>
        </div>
      ) : (
        <SectionHeading title={t('sectionHeader.title')} body={t('sectionHeader.body')} />
      )}

      {items && (
        <div className="relative lg:mt-7 lg:grid lg:grid-cols-3">
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 hidden h-px w-full translate-x-7 overflow-visible lg:block rtl:-translate-x-7 rtl:-scale-x-100"
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
          >
            <marker id="roadmap-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto">
              <path d="M2 1.5 9 5 2 8.5Z" className="fill-depop stroke-depop" strokeWidth="1.5" strokeLinejoin="round" />
            </marker>
            <line x1="0" x2="33.333%" className="stroke-vinted" />
            <line x1="33.333%" x2="66.667%" className="stroke-ebay" strokeDasharray="0.1 20" />
            <line x1="66.667%" x2="100%" className="stroke-depop" strokeDasharray="0.1 20" markerEnd="url(#roadmap-arrow)" />
          </svg>
          {ORDER.map((status) => (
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
