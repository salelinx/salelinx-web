import { BLOG_COPY } from './copy';
import { relatedSlugs } from './topics';
import type { AuthorId, BlogCategory, BlogLocale, PostMetadata, PostModule } from './types';

export const AUTHORS: Record<AuthorId, string> = {
  lewis: 'Lewis Ludlam',
  matt: 'Matt Valetsky',
};

// Each author's page is /blog/authors/<slug>.
export const AUTHOR_SLUGS: Record<AuthorId, string> = {
  lewis: 'lewis-ludlam',
  matt: 'matt-valetsky',
};

export function authorFromSlug(slug: string): AuthorId | undefined {
  return (Object.keys(AUTHOR_SLUGS) as AuthorId[]).find((id) => AUTHOR_SLUGS[id] === slug);
}

// The blog has three content trees. content/blog/en/ targets UK search
// queries and is served under every site locale, with pageMetadata's
// contentLocales: ['en'] canonicalizing the localized URLs to the English
// one. content/blog/fr/ and content/blog/de/ are guides of their own for
// sellers in France and Germany (their figures are French and German, not
// translations of the UK posts), served only at /fr/blog/<slug> and
// /de/blog/<slug>.
//
// Adding a post: create content/blog/<locale>/<slug>.mdx with a named
// `export const metadata`, import it here and add it to that locale's list.
// The sitemap, the index page, author pages and related-post links all read
// from these lists.
import * as bestCrosslistingAppsUk from '@/content/blog/en/best-crosslisting-apps-uk.mdx';
import * as bestCrosslistingAppsUs from '@/content/blog/en/best-crosslisting-apps-us.mdx';
import * as bestTimeToPostOnVinted from '@/content/blog/en/best-time-to-post-on-vinted.mdx';
import * as crosslistVintedToEbay from '@/content/blog/en/crosslist-vinted-to-ebay.mdx';
import * as depopVsVintedUk from '@/content/blog/en/depop-vs-vinted-uk.mdx';
import * as ebayFeesUk from '@/content/blog/en/ebay-fees-uk.mdx';
import * as ebayItemSpecifics from '@/content/blog/en/ebay-item-specifics.mdx';
import * as howToPriceSecondHandClothes from '@/content/blog/en/how-to-price-second-hand-clothes.mdx';
import * as howToRelistOnVinted from '@/content/blog/en/how-to-relist-on-vinted.mdx';
import * as howToSendOffers from '@/content/blog/en/how-to-send-offers-ebay-vinted-depop.mdx';
import * as sideHustleTax3000 from '@/content/blog/en/side-hustle-tax-3000-trading-allowance.mdx';
import * as taxOnVintedAndDepopSales from '@/content/blog/en/tax-on-vinted-and-depop-sales.mdx';
import * as vintedBump from '@/content/blog/en/vinted-bump-cost-and-does-it-work.mdx';
import * as vintedFeesUk from '@/content/blog/en/vinted-fees-uk.mdx';
import * as vintedParcelLostOrDamaged from '@/content/blog/en/vinted-parcel-lost-or-damaged.mdx';
import * as crosslistVintedToDepop from '@/content/blog/en/crosslist-vinted-to-depop.mdx';
import * as depopFeesUk from '@/content/blog/en/depop-fees-uk.mdx';
import * as depopRefunds from '@/content/blog/en/depop-refunds-not-as-described.mdx';
import * as doesVintedReportToHmrc from '@/content/blog/en/does-vinted-report-to-hmrc.mdx';
import * as moreSalesOnDepop from '@/content/blog/en/how-to-get-more-sales-on-depop.mdx';
import * as stopSellingTwice from '@/content/blog/en/stop-selling-same-item-twice.mdx';
import * as vintedAccountBanned from '@/content/blog/en/vinted-account-banned.mdx';
import * as vintedAlgorithm from '@/content/blog/en/vinted-algorithm-and-search.mdx';
import * as vintedItemsNotSelling from '@/content/blog/en/vinted-items-not-selling.mdx';
import * as vintedVsEbayUk from '@/content/blog/en/vinted-vs-ebay-uk.mdx';
import * as salelinxVsCrosslist from '@/content/blog/en/salelinx-vs-crosslist.mdx';
import * as salelinxVsListPerfectly from '@/content/blog/en/salelinx-vs-list-perfectly.mdx';
import * as salelinxVsVendoo from '@/content/blog/en/salelinx-vs-vendoo.mdx';
import * as blackFridayChristmas from '@/content/blog/en/black-friday-christmas-selling-vinted-depop-ebay.mdx';
import * as sellUnwantedPresents from '@/content/blog/en/sell-unwanted-christmas-presents.mdx';
import * as vintedPay from '@/content/blog/en/vinted-pay-what-changes-for-sellers.mdx';
import * as ebayInternationalShipping from '@/content/blog/en/ebay-international-shipping-uk.mdx';
import * as selfAssessment from '@/content/blog/en/self-assessment-for-online-sellers.mdx';
import * as depopShippingChanges from '@/content/blog/en/depop-shipping-changes-2026.mdx';
import * as startReselling from '@/content/blog/en/how-to-start-reselling-clothes-uk.mdx';
import * as januaryClearOut from '@/content/blog/en/january-wardrobe-clear-out.mdx';
import * as cancelVintedOrder from '@/content/blog/en/how-to-cancel-a-vinted-order.mdx';
import * as vintedPendingBalance from '@/content/blog/en/vinted-pending-balance.mdx';
import * as vintedWithoutPrinter from '@/content/blog/en/vinted-without-a-printer.mdx';
import * as vintedReturns from '@/content/blog/en/vinted-returns-for-sellers.mdx';
import * as vintedBundles from '@/content/blog/en/vinted-bundles.mdx';
import * as vintedHolidayMode from '@/content/blog/en/vinted-holiday-mode.mdx';
import * as vintedDescriptions from '@/content/blog/en/vinted-description-examples.mdx';
import * as vintedScams from '@/content/blog/en/vinted-scams-sellers.mdx';
import * as vintedParcelSizes from '@/content/blog/en/vinted-parcel-sizes.mdx';
import * as ebaySimpleDelivery from '@/content/blog/en/ebay-simple-delivery.mdx';
import * as whatBuyersPay from '@/content/blog/en/what-buyers-pay-vs-what-you-keep.mdx';

// France and Germany: guides of their own, not translations of the UK posts.
import * as fraisVintedVendeur from '@/content/blog/fr/frais-vinted-vendeur.mdx';
import * as vendreSurVintedEtEbay from '@/content/blog/fr/vendre-sur-vinted-et-ebay.mdx';
import * as vintedGebuehren from '@/content/blog/de/vinted-gebuehren.mdx';
import * as aufVintedUndEbay from '@/content/blog/de/auf-vinted-und-ebay-gleichzeitig-verkaufen.mdx';

export const BLOG_LOCALES: readonly BlogLocale[] = ['en', 'fr', 'de'];

const POSTS_EN: PostModule[] = [
  bestCrosslistingAppsUk as unknown as PostModule,
  bestCrosslistingAppsUs as unknown as PostModule,
  bestTimeToPostOnVinted as unknown as PostModule,
  crosslistVintedToEbay as unknown as PostModule,
  depopVsVintedUk as unknown as PostModule,
  ebayFeesUk as unknown as PostModule,
  ebayItemSpecifics as unknown as PostModule,
  howToPriceSecondHandClothes as unknown as PostModule,
  howToRelistOnVinted as unknown as PostModule,
  howToSendOffers as unknown as PostModule,
  sideHustleTax3000 as unknown as PostModule,
  taxOnVintedAndDepopSales as unknown as PostModule,
  vintedBump as unknown as PostModule,
  vintedFeesUk as unknown as PostModule,
  vintedParcelLostOrDamaged as unknown as PostModule,
  crosslistVintedToDepop as unknown as PostModule,
  depopFeesUk as unknown as PostModule,
  depopRefunds as unknown as PostModule,
  doesVintedReportToHmrc as unknown as PostModule,
  moreSalesOnDepop as unknown as PostModule,
  stopSellingTwice as unknown as PostModule,
  vintedAccountBanned as unknown as PostModule,
  vintedAlgorithm as unknown as PostModule,
  vintedItemsNotSelling as unknown as PostModule,
  vintedVsEbayUk as unknown as PostModule,
  salelinxVsCrosslist as unknown as PostModule,
  salelinxVsListPerfectly as unknown as PostModule,
  salelinxVsVendoo as unknown as PostModule,
  blackFridayChristmas as unknown as PostModule,
  sellUnwantedPresents as unknown as PostModule,
  vintedPay as unknown as PostModule,
  ebayInternationalShipping as unknown as PostModule,
  selfAssessment as unknown as PostModule,
  depopShippingChanges as unknown as PostModule,
  startReselling as unknown as PostModule,
  januaryClearOut as unknown as PostModule,
  cancelVintedOrder as unknown as PostModule,
  vintedPendingBalance as unknown as PostModule,
  vintedWithoutPrinter as unknown as PostModule,
  vintedReturns as unknown as PostModule,
  vintedBundles as unknown as PostModule,
  vintedHolidayMode as unknown as PostModule,
  vintedDescriptions as unknown as PostModule,
  vintedScams as unknown as PostModule,
  vintedParcelSizes as unknown as PostModule,
  ebaySimpleDelivery as unknown as PostModule,
  whatBuyersPay as unknown as PostModule,
];

const POSTS_FR: PostModule[] = [
  fraisVintedVendeur as unknown as PostModule,
  vendreSurVintedEtEbay as unknown as PostModule,
];

const POSTS_DE: PostModule[] = [
  vintedGebuehren as unknown as PostModule,
  aufVintedUndEbay as unknown as PostModule,
];

const POSTS: Record<BlogLocale, PostModule[]> = { en: POSTS_EN, fr: POSTS_FR, de: POSTS_DE };

export const BLOG_CATEGORIES: BlogCategory[] = ['guides'];

// The blog language a site locale reads: its own tree for fr and de, the
// English one for every other locale.
export function blogLocaleFor(siteLocale: string): BlogLocale {
  return (BLOG_LOCALES as readonly string[]).includes(siteLocale)
    ? (siteLocale as BlogLocale)
    : 'en';
}

export function categoryTitle(slug: BlogCategory, locale: BlogLocale = 'en'): string {
  return BLOG_COPY[locale].category[slug]?.title ?? slug;
}

// Newest first, by publish date.
export function listPosts(locale: BlogLocale = 'en'): PostModule[] {
  return [...POSTS[locale]].sort((a, b) => b.metadata.published.localeCompare(a.metadata.published));
}

export function getPost(slug: string, locale: BlogLocale = 'en'): PostModule | undefined {
  return POSTS[locale].find((p) => p.metadata.slug === slug);
}

// The post a /<siteLocale>/blog/<slug> URL serves, and the language it is in:
// the reader's own blog language first, then English, which every locale
// serves. A French or German post exists only under its own locale, so
// /blog/<french-slug> is a 404.
export function resolvePost(
  siteLocale: string,
  slug: string,
): { post: PostModule; locale: BlogLocale } | undefined {
  const own = blogLocaleFor(siteLocale);
  const post = getPost(slug, own);
  if (post) return { post, locale: own };
  const english = own === 'en' ? undefined : getPost(slug, 'en');
  return english ? { post: english, locale: 'en' } : undefined;
}

// The guide's own topic first (lib/blog/topics.ts), then the rest, newest first.
export function relatedPosts(meta: PostMetadata, limit = 3, locale: BlogLocale = 'en'): PostMetadata[] {
  const topic = relatedSlugs(meta.slug);
  const rank = (m: PostMetadata) => (topic.includes(m.slug) ? topic.indexOf(m.slug) : topic.length);
  return listPosts(locale)
    .map((p) => p.metadata)
    .filter((m) => m.slug !== meta.slug)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, limit);
}

export function postsByAuthor(author: AuthorId, locale: BlogLocale): PostMetadata[] {
  return listPosts(locale)
    .map((p) => p.metadata)
    .filter((m) => m.author === author);
}

export function formatPostDate(date: string, locale: BlogLocale = 'en'): string {
  // Fixed per blog language and to UTC: a date-only string parses as UTC
  // midnight, so a local timezone could shift it a day.
  return new Date(date).toLocaleDateString(BLOG_COPY[locale].dateLocale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
