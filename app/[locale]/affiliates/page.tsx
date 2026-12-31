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
import { BUTTON } from '@/components/home/FinalCta';

const H2 = 'text-[1.75rem] font-[650] leading-tight tracking-[-0.03em]';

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
    description: `Earn ${AFFILIATE_DEFAULT_PERCENT}% of every payment from the sellers you send to SaleLinx. They get ${AFFILIATE_DISCOUNT_PERCENT}% off their first month, and we pay you monthly by bank transfer or Stripe.`,
    contentLocales: ['en'],
  });
}

export default async function AffiliatesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="home-page mx-auto w-full max-w-4xl px-6 pb-16 text-ink">
      <header className="pt-8 pb-10 sm:pt-14">
        <h1 className="max-w-3xl text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] text-balance sm:text-[3.5rem]">
          Earn {AFFILIATE_DEFAULT_PERCENT}% from every seller you send us
        </h1>
        <p className="mt-4 max-w-2xl text-[1.0625rem] leading-normal text-muted sm:text-xl">
          For people who make videos, run groups or write about selling on Vinted, Depop and eBay. Your audience gets{' '}
          {AFFILIATE_DISCOUNT_PERCENT}% off their first month of SaleLinx. You get {AFFILIATE_DEFAULT_PERCENT}% of every
          payment they make, after card fees, for as long as they stay.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a href={APPLY_HREF} className={`${BUTTON} bg-ink text-white hover:bg-ink/85`}>
            Apply by email
          </a>
          <span className="text-sm text-muted">{EMAIL}</span>
        </div>
      </header>

      <section className="rounded-3xl bg-cream p-6 sm:p-8">
        <h2 className={H2}>What you earn per customer</h2>
        <table className="mt-5 w-full text-start">
          <thead className="text-sm text-muted">
            <tr>
              <th className="pb-3 text-start font-normal">Plan</th>
              <th className="pb-3 text-start font-normal">They pay</th>
              <th className="pb-3 text-end font-normal">You earn, each month</th>
            </tr>
          </thead>
          <tbody>
            {PLANS.map(([name, price]) => (
              <tr key={name} className="border-t border-ink/10">
                <th className="py-4 text-start font-medium">{name}</th>
                <td className="py-4 text-muted tabular-nums">{price}</td>
                <td className="py-4 text-end text-xl font-[650] tracking-[-0.02em] tabular-nums">
                  about {affiliateMonthlyEarning(price)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
          Worked out on a UK card, after a card fee of 1.5% plus 20p. The first month is lower because of their
          discount, and cards from outside the UK cost more to process.
        </p>
      </section>

      <section className="pt-12">
        <h2 className={H2}>How it works</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-3xl bg-cream p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink/[0.06] font-[650]">
                {i + 1}
              </span>
              <h3 className="mt-3 font-[650] tracking-[-0.025em]">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="pt-12">
        <h2 className={H2}>Questions</h2>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          {QUESTIONS.map(({ q, a }) => (
            <div key={q} className="rounded-3xl bg-cream p-5">
              <dt className="font-[650] tracking-[-0.025em]">{q}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted">{a}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-sm text-muted">
          You must be 18 or over. The full conditions are in the{' '}
          <Link href="/legal/affiliate-terms" className="underline underline-offset-4 hover:text-ink">
            affiliate program terms
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
