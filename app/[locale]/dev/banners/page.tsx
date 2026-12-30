import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { DiscountBanner } from '@/components/ReferralDiscountBanner';
import { VerifyEmailBanner } from '@/components/VerifyEmailBanner';
import { AFFILIATE_DISCOUNT_PERCENT } from '@/lib/affiliates';

export const dynamic = 'force-dynamic';

const BANNERS = {
  referral: 'Referral discount',
  partner: 'Partner discount',
  verify: 'Verify email',
};

export default async function BannerPreview({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { show = 'referral' } = await searchParams;
  const t = await getTranslations();

  return (
    <main className="home-page mx-auto w-full max-w-3xl px-6 py-16 text-ink">
      <nav className="mb-10 flex flex-wrap gap-2 text-sm font-medium">
        {Object.entries(BANNERS).map(([id, label]) => (
          <a
            key={id}
            href={`?show=${id}`}
            className={`inline-flex h-10 items-center rounded-xl px-4 ${show === id ? 'bg-ink text-white' : 'ring-1 ring-inset ring-ink/15 hover:bg-white'}`}
          >
            {label}
          </a>
        ))}
      </nav>
      {show === 'referral' && <DiscountBanner>{t('Invited.discountOffFirstMonth', { value: '20%' })}</DiscountBanner>}
      {show === 'partner' && <DiscountBanner>{t('Partner.banner', { percent: AFFILIATE_DISCOUNT_PERCENT })}</DiscountBanner>}
      {show === 'verify' && <VerifyEmailBanner email="seller@example.com" />}
    </main>
  );
}
