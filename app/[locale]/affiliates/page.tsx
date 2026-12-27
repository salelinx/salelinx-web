import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import {
  AFFILIATE_DEFAULT_PERCENT,
  AFFILIATE_DISCOUNT_PERCENT,
  AFFILIATE_HOLD_DAYS,
  affiliateMonthlyEarning,
} from '@/lib/affiliates';
import { TIER_PRICES } from '@/lib/pricing';
import { pageMetadata } from '@/lib/site';

const EMAIL = 'support@salelinx.com';
const APPLY_HREF = `mailto:${EMAIL}?subject=${encodeURIComponent('Affiliate program')}&body=${encodeURIComponent(
  'Name:\nWhere I post (links):\nWhat my audience sells:\n',
)}`;

const PLANS = [
  ['Starter', TIER_PRICES.starter.gbp],
  ['Pro', TIER_PRICES.pro.gbp],
  ['Business', TIER_PRICES.business.gbp],
] as const;

const STEPS = [
  {
    title: 'Send us an email',
    body: 'Tell us where you post and who follows you. We approve every affiliate ourselves.',
  },
  {
    title: 'Get your code and link',
    body: `Your link looks like salelinx.com/p/YOURCODE. It takes ${AFFILIATE_DISCOUNT_PERCENT}% off their first month at checkout, or people can type the code in.`,
  },
  {
    title: 'Get paid monthly',
    body: `We hold each payment's commission for ${AFFILIATE_HOLD_DAYS} days in case of a refund. After that we pay it in pounds, by bank transfer or through Stripe.`,
  },
];

const QUESTIONS = [
  {
    q: 'Who counts as my customer?',
    a: 'Anyone who subscribes with your code or link and has never paid for SaleLinx before.',
  },
  {
    q: "What if they don't subscribe straight away?",
    a: 'Your link is remembered in their browser for 30 days. If they follow another partner or referral link after yours, the later one counts.',
  },
  {
    q: 'Do I earn on free trials?',
    a: 'Not on the trial itself. You start earning when they make their first payment.',
  },
  {
    q: 'Do I have to say I earn from it?',
    a: 'Yes. Label the post as an ad, or say clearly that you earn from the link, wherever you share it.',
  },
  {
    q: 'Can I use my own code?',
    a: 'No. It is for the people you send to us.',
  },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({
    locale,
    path: '/affiliates',
    title: 'Affiliate program for reselling creators',
    description: `Earn ${AFFILIATE_DEFAULT_PERCENT}% of every payment from sellers you send us. They get ${AFFILIATE_DISCOUNT_PERCENT}% off their first month.`,
    contentLocales: ['en'],
  });
}

export default async function AffiliatesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-28 sm:px-6">
      <header className="pt-16 pb-14 sm:pt-24">
        <h1 className="max-w-3xl text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">
          Earn {AFFILIATE_DEFAULT_PERCENT}% from every seller you send us
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600">
          For people who make videos, run groups or write about selling on Vinted, Depop and eBay. Your audience gets{' '}
          {AFFILIATE_DISCOUNT_PERCENT}% off their first month of SaleLinx. You get {AFFILIATE_DEFAULT_PERCENT}% of every
          payment they make, after card fees, for as long as they stay.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a href={APPLY_HREF} className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white">
            Apply by email
          </a>
          <span className="text-sm text-zinc-600">{EMAIL}</span>
        </div>
      </header>

      <section className="border-t border-zinc-200 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">What you earn per customer</h2>
        <table className="mt-6 w-full text-start">
          <thead className="text-sm text-zinc-600">
            <tr>
              <th className="pb-3 text-start font-normal">Plan</th>
              <th className="pb-3 text-start font-normal">They pay</th>
              <th className="pb-3 text-end font-normal">You earn, each month</th>
            </tr>
          </thead>
          <tbody>
            {PLANS.map(([name, price]) => (
              <tr key={name} className="border-t border-zinc-200">
                <th className="py-4 text-start font-medium">{name}</th>
                <td className="py-4 text-zinc-600 tabular-nums">{price}</td>
                <td className="py-4 text-end text-xl font-semibold tabular-nums">
                  about {affiliateMonthlyEarning(price)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-600">
          Worked out on a UK card, after a card fee of 1.5% plus 20p. The first month is lower because of their
          discount, and cards from outside the UK cost more to process.
        </p>
      </section>

      <section className="border-t border-zinc-200 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-6 grid gap-8 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <h3 className="font-medium">
                {i + 1}. {step.title}
              </h3>
              <p className="mt-2 leading-relaxed text-zinc-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-zinc-200 pt-12">
        <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
        <dl className="mt-6 grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {QUESTIONS.map(({ q, a }) => (
            <div key={q}>
              <dt className="font-medium">{q}</dt>
              <dd className="mt-2 leading-relaxed text-zinc-600">{a}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 text-sm text-zinc-600">
          You must be 18 or over. The full conditions are in the{' '}
          <Link href="/legal/affiliate-terms" className="underline underline-offset-4">
            affiliate program terms
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
