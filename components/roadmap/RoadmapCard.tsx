import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { Wordmark } from '@/components/BrandWordmark';
import { Icon, type IconName } from '@/components/Icon';
import { MARKETPLACE_LABELS } from '@/lib/docs/status';
import {
  ROADMAP_MARKETPLACES,
  localized,
  roadmapMeta,
  type RoadmapItem,
  type RoadmapStatus,
  type RoadmapTagKey,
} from '@/lib/roadmap/types';

const TAG_ICON: Record<RoadmapTagKey, IconName> = {
  inventory: 'box',
  automation: 'zap',
  ai: 'sparkle',
  insights: 'chart',
  marketplaces: 'globe',
};

const CHIP: Record<RoadmapStatus, string> = {
  shipped: 'bg-ink text-white',
  building: 'bg-[#fdeccb] text-[#7a4b00]',
  exploring: 'border border-ink/15 text-muted',
};

export async function RoadmapCard({ item }: { item: RoadmapItem }) {
  const [t, locale, format] = await Promise.all([
    getTranslations('Roadmap'),
    getLocale(),
    getFormatter(),
  ]);

  const meta = roadmapMeta(item);
  const metaLabel =
    meta.key === 'target'
      ? t('meta.target', { quarter: meta.quarter, year: meta.year })
      : meta.key === 'shipped'
        ? t('meta.shipped', {
            date: format.dateTime(meta.month, {
              // "Shipped Oct 2026" in English; the other locales spell the
              // month out, as their copy always has.
              month: locale === 'en' ? 'short' : 'long',
              year: 'numeric',
              timeZone: 'UTC',
              // Arabic would otherwise get Arabic-Indic digits, which the rest
              // of the site does not use.
              numberingSystem: 'latn',
            }),
            // For locales whose phrasing wants the parts (zh: "2026 年 10 月").
            year: String(meta.month.getUTCFullYear()),
            month: String(meta.month.getUTCMonth() + 1),
          })
        : t(`meta.${meta.key}`);
  return (
    <li className="rounded-3xl bg-cream p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-background">
          <Icon name={item.tag ? TAG_ICON[item.tag] : 'circle'} />
          {item.tag ? <span className="sr-only">{t(`tag.${item.tag}`)}</span> : null}
        </span>
        <h3 className="text-lg font-semibold leading-snug tracking-[-0.01em]">
          {localized(item.title, locale)}
        </h3>
      </div>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
        {localized(item.description, locale)}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <span
          className={`rounded-full px-3 py-1 text-[0.8125rem] font-semibold ${CHIP[item.status]}`}
        >
          {metaLabel}
        </span>
        <span className="flex items-center gap-3 text-base empty:hidden">
          {ROADMAP_MARKETPLACES.filter((m) => item.marketplaces.includes(m)).map((m) => (
            <Wordmark key={m} brand={m}>
              {MARKETPLACE_LABELS[m]}
            </Wordmark>
          ))}
        </span>
      </div>
    </li>
  );
}
