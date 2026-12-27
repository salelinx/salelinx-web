import { getTranslations } from 'next-intl/server';
import { Wordmark } from '@/components/BrandWordmark';
import { Icon, type IconName } from '@/components/Icon';
import { Link } from '@/i18n/navigation';
import { CONTAINER } from './SectionHeading';
import { TOOL_DEMOS, type Tool } from './ToolDemos';

export const TOOLS: Record<Tool, { icon: IconName; name: string; href: string }> = {
  crosslist: { icon: 'crosslist-arrows', name: 'list.crosslist', href: '/features/crosslist' },
  createListing: { icon: 'cube', name: 'list.createListing', href: '/features/create-listing' },
  csvImport: { icon: 'upload', name: 'chapter.crosslisting.items.csvImport', href: '/features/csv-import' },
  listings: { icon: 'grid', name: 'list.listings', href: '/features/my-listings' },
  bulkEdit: { icon: 'pencil', name: 'chapter.listings.items.bulkEdit', href: '/features/bulk-edit' },
  shopDesigner: { icon: 'layout', name: 'list.shopDesigner', href: '/features/shop-designer' },
  linking: { icon: 'link', name: 'list.linking', href: '/features/link-listings' },
  refresh: { icon: 'refresh', name: 'list.refresh', href: '/features/depop-auto-refresh' },
  relist: { icon: 'relist', name: 'list.relist', href: '/features/relist-depop-vinted' },
  followBot: { icon: 'users', name: 'chapter.visibility.items.followBot', href: '/features/depop-vinted-follow-bot' },
  priceDrops: { icon: 'clock', name: 'list.priceDrops', href: '/features/automatic-price-drops' },
  deadStock: { icon: 'search', name: 'list.deadStock', href: '/features/dead-stock' },
  offers: { icon: 'tag', name: 'list.offers', href: '/features/offers' },
  autoAccept: { icon: 'zap', name: 'chapter.sales.items.autoOffers', href: '/features/auto-accept-offers' },
  autoOffers: { icon: 'send', name: 'list.autoOffers', href: '/features/send-offers' },
  messages: { icon: 'message', name: 'list.messages', href: '/features/messages' },
  restocker: { icon: 'rotate', name: 'list.restocker', href: '/features/restocker' },
  labels: { icon: 'truck', name: 'list.labels', href: '/features/print-shipping-labels' },
  analytics: { icon: 'chart', name: 'list.analytics', href: '/features/analytics' },
  backup: { icon: 'cloud', name: 'chapter.listings.items.backup', href: '/features/cloud-backup' },
};

export const GROUPS: { id: string; tools: Tool[] }[] = [
  { id: 'list', tools: ['crosslist', 'listings', 'bulkEdit', 'createListing', 'csvImport'] },
  { id: 'seen', tools: ['relist', 'followBot', 'refresh', 'shopDesigner', 'deadStock'] },
  { id: 'sell', tools: ['messages', 'offers', 'autoOffers', 'autoAccept', 'priceDrops'] },
  { id: 'after', tools: ['linking', 'analytics', 'backup', 'labels', 'restocker'] },
];

const COLUMNS: Tool[][] = [
  ['analytics', 'followBot', 'refresh', 'shopDesigner', 'deadStock', 'autoAccept', 'csvImport'],
  ['offers', 'crosslist', 'bulkEdit', 'labels', 'linking', 'relist', 'backup'],
  ['restocker', 'messages', 'createListing', 'priceDrops', 'autoOffers', 'listings'],
];

const WHITE = '[&_path]:fill-white';

export async function ToolWall() {
  const [t, tFeatures] = await Promise.all([getTranslations('Home.toolWall'), getTranslations('Features')]);
  const name = (tool: Tool) => tFeatures(`${TOOLS[tool].name}.name`);

  return (
    <section id="features" className="scroll-mt-20 overflow-hidden bg-ink pb-14 text-white sm:pb-20 lg:pt-16">
      <div className="relative lg:h-[800px]">
        <div className={`${CONTAINER} relative z-10 flex h-full items-center pt-14 sm:pt-20 lg:pt-0`}>
          <div className="mx-auto max-w-[560px] text-center lg:mx-0 lg:max-w-[360px] lg:text-start xl:max-w-[420px]">
            <h2 className="mx-auto w-fit whitespace-pre-line ps-[1.22em] text-start -indent-[1.22em] text-[2.5rem] font-[650] leading-[1.05] tracking-[-0.03em] sm:text-[3.25rem] lg:text-[2.75rem] lg:mx-0 xl:text-[3.5rem] rtl:tracking-normal">
              {t('title')}
            </h2>
            <p className="mt-4 whitespace-pre-line text-balance text-[1.0625rem] leading-normal text-[#d5cfc4] sm:text-xl lg:text-lg xl:text-xl">
              {t.rich('body', {
                depop: (name) => <Wordmark brand="depop" className={WHITE}>{name}</Wordmark>,
                vinted: (name) => <Wordmark brand="vinted" className={WHITE}>{name}</Wordmark>,
                ebay: (name) => <Wordmark brand="ebay" className={WHITE}>{name}</Wordmark>,
              })}
            </p>
          </div>
        </div>
        <div className="tool-wall mt-10 h-[460px] sm:h-[560px] lg:mt-0 lg:h-full" dir="ltr" aria-hidden>
          <div className="tool-wall-tilt">
            {COLUMNS.map((column) => (
              <div key={column[0]} className="tool-wall-column">
                {[...column, ...column].map((tool, i) => (
                  <div key={i} className="mb-[22px] flex h-[306px] flex-col rounded-3xl bg-white px-5 pb-5 pt-[18px] text-sm leading-snug text-ink">
                    <span className="text-lg font-[650]">{name(tool)}</span>
                    <div className="my-auto">{TOOL_DEMOS[tool]}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`${CONTAINER} flex snap-x scroll-px-4 gap-8 overflow-x-auto pt-10 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:gap-y-0 lg:grid-cols-4`}>
        {GROUPS.map(({ id, tools }) => (
          <div key={id} className="max-sm:w-[78%] max-sm:shrink-0 max-sm:snap-start sm:row-span-6 sm:grid sm:grid-rows-subgrid sm:max-lg:nth-[n+3]:pt-10">
            <h3 className="mb-2 text-[1.375rem] font-[650] tracking-[-0.02em] rtl:tracking-normal">{t(`groups.${id}`)}</h3>
            <ul className="sm:row-span-5 sm:grid sm:grid-rows-subgrid">
              {tools.map((tool) => (
                <li key={tool}>
                  <Link
                    href={TOOLS[tool].href}
                    className="-mx-3 flex h-full gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-white/[0.07]"
                  >
                    <Icon name={TOOLS[tool].icon} className="mt-0.5 size-5 shrink-0" />
                    <span>
                      <span className="block font-semibold">{name(tool)}</span>
                      <span className="mt-0.5 block text-pretty text-[0.8125rem] leading-snug text-[#b8b1a5]">{t(`tools.${tool}`)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
