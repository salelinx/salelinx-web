// The /pricing structured data must quote exactly what the cards and Stripe
// charge. A price in markup that disagrees with the page is worse than none:
// answer engines repeat it.

import { describe, expect, it } from 'vitest';
import { pricingJsonLd } from '@/lib/pricing-jsonld';
import { TIER_PRICES, TRIAL_DAYS } from '@/lib/pricing';

type Offer = {
  name: string;
  price: string;
  priceCurrency: string;
  eligibleDuration?: { value: number };
};

function offers(): Offer[] {
  const graph = pricingJsonLd({ locale: 'en', title: 't', description: 'd' })['@graph'] as {
    '@type': string;
    offers?: Offer[];
  }[];
  const app = graph.find((node) => node['@type'] === 'SoftwareApplication');
  return app?.offers ?? [];
}

describe('pricingJsonLd', () => {
  it('lists every plan in every currency at the TIER_PRICES figure', () => {
    for (const [plan, name] of [
      ['starter', 'Starter'],
      ['pro', 'Pro'],
      ['business', 'Business'],
    ] as const) {
      for (const currency of ['gbp', 'eur', 'usd'] as const) {
        const offer = offers().find(
          (o) => o.name === `SaleLinx ${name}` && o.priceCurrency === currency.toUpperCase(),
        );
        expect(offer?.price).toBe(TIER_PRICES[plan][currency].replace(/[^0-9.]/g, ''));
      }
    }
  });

  it('includes the free trial at zero for TRIAL_DAYS', () => {
    const trial = offers().find((o) => o.name === 'SaleLinx free trial');
    expect(trial?.price).toBe('0');
    expect(trial?.eligibleDuration?.value).toBe(TRIAL_DAYS);
  });

  it('describes the same product node as the homepage', () => {
    const graph = pricingJsonLd({ locale: 'fr', title: 't', description: 'd' })['@graph'] as {
      '@type': string;
      '@id'?: string;
      url?: string;
    }[];
    expect(graph.find((n) => n['@type'] === 'SoftwareApplication')?.['@id']).toBe(
      'https://salelinx.com/#software',
    );
    expect(graph.find((n) => n['@type'] === 'WebPage')?.url).toBe('https://salelinx.com/fr/pricing');
  });
});
