import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CONTAINER } from '@/components/home/SectionHeading';
import { PricingSection } from '@/components/features/PricingSection';
import { getCachedTierConfigs } from '@/lib/supabase/tier-config';
import { pageMetadata } from '@/lib/site';
import { pricingJsonLd } from '@/lib/pricing-jsonld';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Pricing' });
  return pageMetadata({
    locale,
    path: '/pricing',
    title: t('sectionHeader.title'),
    description: t('sectionHeader.body'),
    image: {
      src: '/og/pricing.png',
      alt: 'SaleLinx plans: Basic is free with no card, then Starter, Pro and Business',
    },
  });
}

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tiers, t] = await Promise.all([
    getCachedTierConfigs(),
    getTranslations('Pricing'),
  ]);
  const jsonLd = pricingJsonLd({
    locale,
    title: t('sectionHeader.title'),
    description: t('sectionHeader.body'),
  });

  return (
    <main className={`home-page ${CONTAINER}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PricingSection tiers={tiers} standalone />
    </main>
  );
}
