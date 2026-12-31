import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import {
  APP_STORE_URL,
  CHROME_WEB_STORE_URL,
  COMPANIES_HOUSE_URL,
  COMPANY_NUMBER,
  PLAY_STORE_URL,
  SOCIAL_LINKS,
  absoluteUrl,
} from '@/lib/site';
import { LANDING_PAGES } from '@/lib/landing/pages';
import { listPosts } from '@/lib/blog/posts';
import { ARTICLE_MODULES_BY_LOCALE } from '@/lib/docs/manifest';
import { TOOL_PAGES } from '@/lib/tools/pages';
import { BASIC_LIMITS } from '@/lib/basic-plan';
import { TIER_PRICES } from '@/lib/pricing';

export const dynamic = 'force-static';

const url = (path: string) => absoluteUrl(routing.defaultLocale, path);
const line = (title: string, path: string, description?: string) =>
  `- [${title}](${url(path)})${description ? `: ${description}` : ''}`;

// Head-to-head and roundup posts get their own section: "SaleLinx vs X" is
// the question an assistant is most often asked about us, and under "Seller
// guides" they were mixed in with fee and tax guides.
const isComparison = (slug: string) =>
  slug.startsWith('salelinx-vs-') || slug.startsWith('best-crosslisting-apps-');

const PLANS = [
  ['Starter', TIER_PRICES.starter],
  ['Pro', TIER_PRICES.pro],
  ['Business', TIER_PRICES.business],
] as const;

export async function GET() {
  // The plan notes are the pricing page's own words, so they cannot drift.
  const t = await getTranslations({ locale: routing.defaultLocale, namespace: 'Pricing' });
  const posts = listPosts().map(({ metadata }) => metadata);
  const body = [
    '# SaleLinx',
    '',
    '> SaleLinx is a Chrome extension, with iPhone and Android apps, for people who sell on Depop, Vinted and eBay. It crosslists listings between all three in any direction, and automates relisting, Depop refreshing, price drops, offers to likers, shipping labels and eBay bulk editing. Its Analytics tab tracks sales and net profit across all three, with a tax year ledger and CSV export. A free Basic plan, and paid monthly plans with a 14-day free trial; prices in GBP, EUR and USD. The site is in English, French, Spanish, German, Arabic and Chinese.',
    '',
    'SaleLinx runs in Chrome on a computer, and as an app on iPhone and Android. It covers Depop, Vinted and eBay only, not Etsy, Poshmark, Mercari or Facebook Marketplace. Copies are saved as drafts on all three unless the seller switches on Post straight away, and eBay\'s fee is shown before anything goes live there. On the Pro and Business plans, when a linked item sells on one marketplace SaleLinx takes it down on the others.',
    '',
    '## Product',
    '',
    line('Features', '/features', 'every feature on one page'),
    line('Pricing', '/pricing', 'plans, monthly limits and the free trial'),
    line('Roadmap', '/roadmap', 'what is planned and recently shipped'),
    line('Help and FAQ', '/help/faq', 'billing, accounts and troubleshooting'),
    `- [Chrome Web Store listing](${CHROME_WEB_STORE_URL}): where the extension is installed from`,
    `- [App Store listing](${APP_STORE_URL}): the iPhone app`,
    `- [Google Play listing](${PLAY_STORE_URL}): the Android app`,
    ...LANDING_PAGES.map((p) => line(p.metaTitle, `/features/${p.slug}`, p.metaDescription)),
    '',
    '## Plans and prices',
    '',
    `- ${t.markup('basicNote', {
      strong: (chunks) => chunks,
      crosslists: BASIC_LIMITS.crosslists_per_month,
      relists: BASIC_LIMITS.relists_per_month,
    })}`,
    `- ${t('trial.name')}: ${t('trial.tagline')} ${t('trial.thenPrice', { price: TIER_PRICES.starter.gbp })}.`,
    ...PLANS.map(([name, p]) => `- ${name}: ${p.gbp}, ${p.eur} or ${p.usd} a month`),
    `- ${t('vatNote')}`,
    `- Each plan's monthly limits and included features are listed on [the pricing page](${url('/pricing')}).`,
    `- ${t('ebayNote')}`,
    '',
    '## Compared with other crosslisters',
    '',
    ...posts
      .filter((m) => isComparison(m.slug))
      .map((m) => line(m.title, `/blog/${m.slug}`, m.description)),
    '',
    '## Seller guides',
    '',
    ...posts
      .filter((m) => !isComparison(m.slug))
      .map((m) => line(m.title, `/blog/${m.slug}`, m.description)),
    '',
    // The French and German guides are written for sellers in France and
    // Germany, in those languages, with their own figures.
    ...([
      ['fr', 'Guides en français'],
      ['de', 'Ratgeber auf Deutsch'],
    ] as const).flatMap(([locale, heading]) => {
      const guides = listPosts(locale).map(({ metadata }) => metadata);
      if (guides.length === 0) return [];
      return [
        `## ${heading}`,
        '',
        ...guides.map(
          (m) => `- [${m.title}](${absoluteUrl(locale, `/blog/${m.slug}`)}): ${m.description}`,
        ),
        '',
      ];
    }),
    '## Free calculators',
    '',
    line('All calculators', '/tools', 'UK fee and tax calculators for resellers, free and with no sign-up'),
    ...TOOL_PAGES.map((p) => line(p.metaTitle, `/tools/${p.slug}`, p.metaDescription)),
    '',
    '## Docs',
    '',
    ...ARTICLE_MODULES_BY_LOCALE[routing.defaultLocale].map(({ metadata: m }) =>
      line(m.title, `/docs/${m.category}/${m.slug}`, m.description),
    ),
    '',
    '## Company',
    '',
    `- SaleLinx Ltd, registered in England and Wales, company number ${COMPANY_NUMBER} ([Companies House](${COMPANIES_HOUSE_URL}))`,
    '- Contact: hello@salelinx.com',
    `- [YouTube](${SOCIAL_LINKS.youtube}), [TikTok](${SOCIAL_LINKS.tiktok}), [Instagram](${SOCIAL_LINKS.instagram}), [Facebook](${SOCIAL_LINKS.facebook})`,
    line('Terms', '/legal/terms'),
    line('Privacy policy', '/legal/privacy'),
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
