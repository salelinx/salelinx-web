import type { IconName } from '@/components/Icon';

type Guide = { icon: IconName; blurb: string };

// `title` and `blurb` are message keys; the tools share the homepage's wording.
export const GUIDE_GROUPS: {
  id: string;
  title: string;
  guides: Record<string, Guide>;
}[] = [
  {
    id: 'start',
    title: 'Docs.gettingStarted',
    guides: {
      'install-the-extension': { icon: 'puzzle', blurb: 'Docs.guides.install' },
      'connect-your-first-marketplace': { icon: 'globe', blurb: 'Docs.guides.connect' },
      'account-and-subscription': { icon: 'credit-card', blurb: 'Docs.guides.account' },
      queue: { icon: 'list', blurb: 'Docs.guides.queue' },
      settings: { icon: 'settings', blurb: 'Docs.guides.settings' },
      'phone-app': { icon: 'phone', blurb: 'Docs.guides.phone' },
    },
  },
  {
    id: 'list',
    title: 'Home.toolWall.groups.list',
    guides: {
      listings: { icon: 'grid', blurb: 'Home.toolWall.tools.listings' },
      crosslist: { icon: 'crosslist-arrows', blurb: 'Home.toolWall.tools.crosslist' },
      'bulk-editor': { icon: 'pencil', blurb: 'Home.toolWall.tools.bulkEdit' },
      'csv-import': { icon: 'upload', blurb: 'Home.toolWall.tools.csvImport' },
      'cloud-sync': { icon: 'cloud', blurb: 'Home.toolWall.tools.backup' },
    },
  },
  {
    id: 'seen',
    title: 'Home.toolWall.groups.seen',
    guides: {
      relist: { icon: 'relist', blurb: 'Home.toolWall.tools.relist' },
      refresh: { icon: 'refresh', blurb: 'Home.toolWall.tools.refresh' },
      bots: { icon: 'users', blurb: 'Home.toolWall.tools.followBot' },
      'shop-designer': { icon: 'layout', blurb: 'Home.toolWall.tools.shopDesigner' },
      'dead-stock': { icon: 'search', blurb: 'Home.toolWall.tools.deadStock' },
    },
  },
  {
    id: 'sell',
    title: 'Home.toolWall.groups.sell',
    guides: {
      offers: { icon: 'tag', blurb: 'Home.toolWall.tools.offers' },
      'auto-offers': { icon: 'zap', blurb: 'Home.toolWall.tools.autoAccept' },
      'send-offers': { icon: 'send', blurb: 'Home.toolWall.tools.autoOffers' },
      messages: { icon: 'message', blurb: 'Home.toolWall.tools.messages' },
      'price-drops': { icon: 'clock', blurb: 'Home.toolWall.tools.priceDrops' },
    },
  },
  {
    id: 'after',
    title: 'Home.toolWall.groups.after',
    guides: {
      labels: { icon: 'truck', blurb: 'Home.toolWall.tools.labels' },
      linking: { icon: 'link', blurb: 'Home.toolWall.tools.linking' },
      restocker: { icon: 'rotate', blurb: 'Home.toolWall.tools.restocker' },
      analytics: { icon: 'chart', blurb: 'Home.toolWall.tools.analytics' },
    },
  },
];

export const GUIDE_ORDER = GUIDE_GROUPS.flatMap((g) => Object.keys(g.guides));

export function groupOf(slug: string) {
  return GUIDE_GROUPS.find((g) => slug in g.guides) ?? GUIDE_GROUPS[0];
}
