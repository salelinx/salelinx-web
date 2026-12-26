import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { MARKETPLACE_LABELS } from '@/lib/docs/status';
import { localized, roadmapMeta, type RoadmapItem } from '@/lib/roadmap/types';

const DOT: Record<RoadmapItem['marketplaces'][number], string> = {
  depop: 'bg-depop',
  vinted: 'bg-vinted',
  ebay: 'bg-ebay',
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
    <li className="rounded-2xl bg-cream p-5">
      <h3 className="text-lg font-semibold leading-snug tracking-[-0.01em]">
        {localized(item.title, locale)}
      </h3>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">
        {localized(item.description, locale)}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-medium">
        {item.marketplaces.map((m) => (
          <span key={m} className="inline-flex items-center gap-1.5">
            <span className={`size-2.5 rounded-[3px] ${DOT[m]}`} aria-hidden />
            {MARKETPLACE_LABELS[m]}
          </span>
        ))}
        {item.tag ? <span>{t(`tag.${item.tag}`)}</span> : null}
        <span className="font-normal text-muted">{metaLabel}</span>
      </div>
    </li>
  );
}
