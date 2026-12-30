import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getAllFAQItems } from '@/lib/faq';
import { faqJsonLd } from '@/lib/faq/jsonld';
import type { Locale } from '@/lib/i18n/locales';
import { FaqClouds } from './FaqClouds';
import { SectionHeading } from './SectionHeading';

const IDS = [
  'free-trial',
  'how-do-i-install',
  'which-browsers',
  'store-marketplace-password',
  'where-is-my-data',
  'how-to-cancel',
];

const LIST = 'flex flex-col gap-2 text-ink';
const ITEM = 'overflow-hidden rounded-2xl bg-cream';
const ROW = 'flex items-center justify-between gap-6 px-5 py-4 text-lg font-semibold sm:px-6 sm:py-5';
const ANSWER = 'px-5 pb-5 leading-relaxed text-muted sm:px-6 sm:pb-6';

export function FaqRow({
  name,
  open,
  q,
  children,
}: {
  name: string;
  open: boolean;
  q: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className={ITEM}>
      <details name={name} open={open} className="group disclosure faq-disclosure">
        <summary
          className={`${ROW} cursor-pointer list-none transition-colors hover:bg-white [&::-webkit-details-marker]:hidden`}
        >
          {q}
          <span className="shrink-0 text-2xl font-normal leading-none transition-transform group-open:rotate-45" aria-hidden>
            +
          </span>
        </summary>
        <div className={ANSWER}>{children}</div>
      </details>
    </li>
  );
}

export async function HomeFaq() {
  const [t, tHome, locale] = await Promise.all([
    getTranslations('Faq'),
    getTranslations('Home'),
    getLocale(),
  ]);
  const all = getAllFAQItems(locale as Locale);
  const items = IDS.flatMap((id) => all.filter((item) => item.id === id));

  return (
    <section id="faq" className="relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd({ locale, items, path: '/' })) }}
      />
      {/* Same padding as every other section. It used to keep a larger bottom
          as the end of the page; the roadmap comes after it now and carries
          that instead. */}
      <div className="relative mx-auto w-full max-w-3xl px-6 py-14 sm:py-20">
      <FaqClouds />
      <SectionHeading title={t('title')} />

      {/* One answer open at a time, and an invisible copy holding room for the
          longest one, so opening a question never moves the page below. */}
      <div className="grid">
        <div aria-hidden inert className="invisible [grid-area:1/1]">
          <div className={LIST}>
            {items.map((item) => (
              <div key={item.id} className={ROW}>
                <span dangerouslySetInnerHTML={{ __html: item.q }} />
                <span className="shrink-0">+</span>
              </div>
            ))}
            <div className="grid">
              {items.map((item) => (
                <div key={item.id} className={`${ANSWER} [grid-area:1/1]`}>
                  {item.a}
                </div>
              ))}
            </div>
          </div>
          <p className="mt-8">
            &nbsp;
          </p>
        </div>

        <div className="self-start [grid-area:1/1]">
          <ul className={LIST}>
            {items.map((item, i) => (
              <FaqRow key={item.id} name="home-faq" open={i === 0} q={<span dangerouslySetInnerHTML={{ __html: item.q }} />}>
                {item.a}
              </FaqRow>
            ))}
          </ul>

          <p className="mt-8 text-center">
            <Link href="/help/faq" className="font-medium text-ink underline underline-offset-4">
              {tHome('faqMore')}
            </Link>
          </p>
        </div>
      </div>
      </div>
    </section>
  );
}
