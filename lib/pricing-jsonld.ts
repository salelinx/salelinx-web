import {
  CHROME_WEB_STORE_URL,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  organizationNode,
} from '@/lib/site';
import { TIER_PRICES, TRIAL_DAYS, type PriceCurrency } from '@/lib/pricing';

// Structured data for /pricing: one Offer per plan and currency, so an answer
// engine asked "how much is SaleLinx Pro" has the figure without parsing the
// cards (which show one currency, picked from the visitor's IP).
//
// The SoftwareApplication node shares its @id with the homepage's, so the two
// pages describe one product; the homepage keeps the full node (feature list,
// languages, aliases) and this one adds the price list. Prices come from
// TIER_PRICES, the same table the cards and Stripe's currency_options follow,
// never a copy: stale price markup is worse than none.

const PLANS = [
  { id: 'starter', name: 'Starter' },
  { id: 'pro', name: 'Pro' },
  { id: 'business', name: 'Business' },
] as const;

const CURRENCIES: PriceCurrency[] = ['gbp', 'eur', 'usd'];

const amount = (display: string) => display.replace(/[^0-9.]/g, '');

export function pricingJsonLd({
  locale,
  title,
  description,
}: {
  locale: string;
  title: string;
  description: string;
}): Record<string, unknown> {
  const url = absoluteUrl(locale, '/pricing');

  const planOffers = PLANS.flatMap((plan) =>
    CURRENCIES.map((currency) => {
      const price = amount(TIER_PRICES[plan.id][currency]);
      const priceCurrency = currency.toUpperCase();
      return {
        '@type': 'Offer',
        name: `${SITE_NAME} ${plan.name}`,
        url,
        price,
        priceCurrency,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price,
          priceCurrency,
          billingDuration: 'P1M',
          unitCode: 'MON',
        },
      };
    }),
  );

  // The trial is Starter for TRIAL_DAYS, card up front, then Starter's price.
  // One GBP entry: the price is zero in every currency.
  const trialOffer = {
    '@type': 'Offer',
    name: `${SITE_NAME} free trial`,
    url,
    price: '0',
    priceCurrency: 'GBP',
    eligibleDuration: { '@type': 'QuantitativeValue', value: TRIAL_DAYS, unitCode: 'DAY' },
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: locale,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#software` },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#software`,
        name: SITE_NAME,
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Browser Extension',
        operatingSystem: 'Chrome, iOS, Android',
        installUrl: CHROME_WEB_STORE_URL,
        publisher: { '@id': `${SITE_URL}/#organization` },
        offers: [trialOffer, ...planOffers],
      },
      organizationNode(),
    ],
  };
}
