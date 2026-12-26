import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import {
  CHROME_WEB_STORE_URL,
  COMPANIES_HOUSE_URL,
  COMPANY_NUMBER,
  SITE_NAME,
  SITE_URL,
  SOCIAL_LINKS,
  absoluteUrl,
  pageMetadata,
} from '@/lib/site';
import { TIER_PRICES } from '@/lib/pricing';
import { Hero } from '@/components/home/Hero';
import { ScrollWorldDemoLazy } from '@/components/home/ScrollWorldDemoLazy';
import { HomeFaq } from '@/components/home/HomeFaq';
import { FinalCta } from '@/components/home/FinalCta';
import { RoadmapSection } from '@/components/features/RoadmapSection';
import { PricingSection } from '@/components/features/PricingSection';
import { getCachedTierConfigs } from '@/lib/supabase/tier-config';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Layout' });
  return pageMetadata({
    locale,
    path: '/',
    title: t('metaTitle'),
    description: t('metaDescription'),
    // The homepage title already carries the brand; skip the template.
    absoluteTitle: true,
  });
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tLayout, tHome, tiers] = await Promise.all([
    getTranslations('Layout'),
    getTranslations('Home'),
    getCachedTierConfigs(),
  ]);

  // One @graph so the brand is a single connected entity rather than three
  // unrelated blobs: Organization is what search engines attach brand aliases
  // and imagery to, and the other nodes point back at it.
  const orgId = `${SITE_URL}/#organization`;
  // The domain only ever spells the brand closed-up, so "sale linx" as two
  // words has nothing to match against. alternateName is the supported way to
  // declare the spellings people actually type.
  const brandAliases = ['Sale Linx', 'Salelinx', 'sale linx'];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: SITE_NAME,
        legalName: 'SALELINX LTD',
        alternateName: brandAliases,
        url: SITE_URL,
        logo: `${SITE_URL}/salelinx-icon.png`,
        image: `${SITE_URL}/og.png`,
        email: 'hello@salelinx.com',
        // Every profile that is the same entity as this site. Without sameAs
        // they are unconnected things that happen to share a name, and none
        // inherits the others' signals. The social accounts are our own
        // (lib/site SOCIAL_LINKS); Companies House is the independent record
        // that the company exists, which answer engines lean on to tell a
        // real business from a namesake.
        sameAs: [
          CHROME_WEB_STORE_URL,
          SOCIAL_LINKS.youtube,
          SOCIAL_LINKS.tiktok,
          SOCIAL_LINKS.instagram,
          SOCIAL_LINKS.facebook,
          COMPANIES_HOUSE_URL,
        ],
        identifier: {
          '@type': 'PropertyValue',
          propertyID: 'Companies House company number',
          value: COMPANY_NUMBER,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        alternateName: brandAliases,
        url: SITE_URL,
        // The site itself is served in every routing locale. This is wider
        // than the SoftwareApplication list below on purpose: the extension
        // ships fewer languages than the website.
        inLanguage: [...routing.locales],
        publisher: { '@id': orgId },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#software`,
        name: SITE_NAME,
        alternateName: brandAliases,
        description: tLayout('metaDescription'),
        url: absoluteUrl(locale, '/'),
        // Where it is installed from. This is the field that says "browser
        // extension, get it here" rather than leaving engines to infer a
        // product page, and it points at the same URL as Organization.sameAs.
        installUrl: CHROME_WEB_STORE_URL,
        downloadUrl: CHROME_WEB_STORE_URL,
        applicationSubCategory: 'Browser Extension',
        // The languages the extension ships in (its _locales dirs), NOT the
        // website's six routing locales; ar/zh are website-only.
        inLanguage: ['en', 'fr', 'es', 'de'],
        featureList: [
          'Crosslist between Depop, Vinted and eBay',
          'Manage and edit eBay listings',
          'Bulk relist and refresh listings',
          'Scheduled price drops',
          'Sales and profit analytics across Depop, Vinted and eBay',
          'Dead stock detection',
          'Take linked listings down on Depop, Vinted and eBay when one sells',
          'Send offers to likers and auto-accept offers',
          'Bulk listing and photo editor',
          'Shipping labels merged into one PDF',
        ],
        // Name the brand image explicitly. Without this the only images Google
        // could associate with the page were the product photos in the hero
        // preview, so it picked one (the star beanie) as the search thumbnail.
        image: `${SITE_URL}/og.png`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Chrome',
        publisher: { '@id': orgId },
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'GBP',
          // Read from the price table rather than repeated here: a hardcoded
          // copy silently goes stale the first time pricing changes, and stale
          // price markup is worse than none.
          lowPrice: TIER_PRICES.starter.gbp.replace(/[^0-9.]/g, ''),
          highPrice: TIER_PRICES.business.gbp.replace(/[^0-9.]/g, ''),
          offerCount: 3,
          // The price list lives on /pricing (with its own per-plan Offer
          // markup); /features has no prices on it.
          url: absoluteUrl(locale, '/pricing'),
        },
      },
    ],
  };

  return (
    <main className="flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <ScrollWorldDemoLazy
        fallback={
          <section
            id="features"
            className="min-h-[60vh] border-t border-black/10 dark:border-white/10"
          >
            <div className="mx-auto w-full max-w-7xl px-6 pt-14 text-center sm:pt-16">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-zinc-600 dark:text-zinc-400">
                {tHome('featuresSection.eyebrow')}
              </span>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50">
                {tHome('featuresSection.title')}
              </h2>
            </div>
          </section>
        }
      />
      {/* The HeadlineFeatures block used to sit here. The feature carousel
          above covers the same ground, so this was saying it twice. */}
      <div className="section-band">
        <div className="mx-auto w-full max-w-7xl px-6">
          <PricingSection tiers={tiers} eyebrow={tHome('pricingEyebrow')} centered />
        </div>
      </div>
      {/* FAQ after the closing CTA rather than before it: the CTA lands
          straight after pricing, and the questions are there for anyone
          still deciding. */}
      <FinalCta />
      <HomeFaq />
      {/* Roadmap closes the page, under the FAQ, like pricing above it. Nav
          links go to the /roadmap page instead (real URLs for sitelinks);
          both render the same cards from roadmap_items. */}
      <div className="mx-auto w-full max-w-7xl px-6">
        <RoadmapSection />
      </div>
    </main>
  );
}
