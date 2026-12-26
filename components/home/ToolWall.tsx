import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { BrandWordmark, type Brand } from '@/components/BrandWordmark';
import { Icon, type IconName } from '@/components/Icon';
import { Link } from '@/i18n/navigation';
import { CONTAINER } from './SectionHeading';
import { TOOL_DEMOS, type Tool } from './ToolDemos';

const TOOLS: Record<Tool, { icon: IconName; name: string; href: string }> = {
  crosslist: { icon: 'crosslist-arrows', name: 'list.crosslist', href: '/docs/inventory/crosslist' },
  listings: { icon: 'grid', name: 'list.listings', href: '/docs/inventory/listings' },
  bulkEdit: { icon: 'pencil', name: 'chapter.listings.items.bulkEdit', href: '/docs/inventory/bulk-editor' },
  shopDesigner: { icon: 'layout', name: 'list.shopDesigner', href: '/docs/inventory/shop-designer' },
  linking: { icon: 'link', name: 'list.linking', href: '/docs/automate/linking' },
  refresh: { icon: 'refresh', name: 'list.refresh', href: '/docs/inventory/refresh' },
  relist: { icon: 'relist', name: 'list.relist', href: '/docs/inventory/relist' },
  followBot: { icon: 'users', name: 'chapter.visibility.items.followBot', href: '/docs/inventory/bots' },
  priceDrops: { icon: 'clock', name: 'list.priceDrops', href: '/docs/automate/price-drops' },
  deadStock: { icon: 'search', name: 'list.deadStock', href: '/docs/automate/dead-stock' },
  offers: { icon: 'tag', name: 'list.offers', href: '/docs/buyers/offers' },
  autoAccept: { icon: 'zap', name: 'chapter.sales.items.autoOffers', href: '/docs/automate/auto-offers' },
  autoOffers: { icon: 'send', name: 'list.autoOffers', href: '/docs/automate/send-offers' },
  messages: { icon: 'message', name: 'list.messages', href: '/docs/buyers/messages' },
  restocker: { icon: 'rotate', name: 'list.restocker', href: '/docs/automate/restocker' },
  labels: { icon: 'truck', name: 'list.labels', href: '/docs/buyers/labels' },
  analytics: { icon: 'chart', name: 'list.analytics', href: '/features/analytics' },
};

const GROUPS: { id: string; tools: Tool[] }[] = [
  { id: 'list', tools: ['crosslist', 'listings', 'bulkEdit', 'shopDesigner', 'linking'] },
  { id: 'seen', tools: ['refresh', 'relist', 'followBot', 'priceDrops', 'deadStock'] },
  { id: 'sell', tools: ['offers', 'autoAccept', 'autoOffers', 'messages'] },
  { id: 'after', tools: ['restocker', 'labels', 'analytics'] },
];

const COLUMNS: Tool[][] = [
  ['analytics', 'followBot', 'refresh', 'shopDesigner', 'deadStock', 'autoAccept'],
  ['offers', 'crosslist', 'bulkEdit', 'labels', 'linking', 'relist'],
  ['restocker', 'messages', 'priceDrops', 'autoOffers', 'listings'],
];

function Wordmark({ brand, height, children }: { brand: Brand; height: string; children: ReactNode }) {
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden>
        <BrandWordmark brand={brand} variant="wordmark" height={height} className="[&_path]:fill-white" />
      </span>
    </>
  );
}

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
                depop: (name) => <Wordmark brand="depop" height="0.95em">{name}</Wordmark>,
                vinted: (name) => <Wordmark brand="vinted" height="1.1em">{name}</Wordmark>,
                ebay: (name) => <Wordmark brand="ebay" height="1.15em">{name}</Wordmark>,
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

      <div className={`${CONTAINER} flex snap-x scroll-px-4 gap-8 overflow-x-auto pt-10 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-4`}>
        {GROUPS.map(({ id, tools }) => (
          <div key={id} className="max-sm:w-[78%] max-sm:shrink-0 max-sm:snap-start">
            <h3 className="mb-2 text-[1.375rem] font-[650] tracking-[-0.02em] rtl:tracking-normal">{t(`groups.${id}`)}</h3>
            <ul>
              {tools.map((tool) => (
                <li key={tool}>
                  <Link
                    href={TOOLS[tool].href}
                    className="-mx-3 flex gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-white/[0.07]"
                  >
                    <Icon name={TOOLS[tool].icon} className="mt-0.5 size-5 shrink-0" />
                    <span>
                      <span className="block font-semibold">{name(tool)}</span>
                      <span className="mt-0.5 block text-pretty text-[0.9375rem] leading-snug text-[#b8b1a5]">{t(`tools.${tool}`)}</span>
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
