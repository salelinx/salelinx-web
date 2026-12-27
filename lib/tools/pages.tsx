import type { ReactNode } from 'react';
import { CompareTable } from '@/components/blog/CompareTable';
import { Link } from '@/i18n/navigation';
import {
  DEFAULT_FEE_INPUTS,
  ETSY_FEES_CHECKED,
  FEES_CHECKED,
  PLATFORM_META,
  type FeeInputs,
  type PlatformId,
  calculatePlatform,
  ebayBuyerProtectionFee,
} from '@/lib/calculators/fees';
import { formatGbp } from '@/lib/calculators/money';
import { TAX_CHECKED, TAX_SOURCES } from '@/lib/calculators/tax';

// The /tools pages: one shared route (app/[locale]/tools/[slug]) renders each
// entry with its calculator preset, its own title and an FAQ. English only,
// like the blog: UK fees and UK tax. Figures in the copy come from the same
// engine as the calculators (lib/calculators/), so a page cannot disagree with
// its own tool. Facts that are not computed are quoted from the blog fee
// guides, which cite the platform pages.

export const TOOLS_CONTENT_LOCALES = ['en'] as const;

export type ToolKind = { kind: 'fees'; focus?: PlatformId[] } | { kind: 'tax' };

export interface ToolPage {
  slug: string;
  /** Short name for the switcher and the /tools hub. */
  navLabel: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  /** One sentence with figures, right above the tool. */
  answer: ReactNode;
  tool: ToolKind;
  /** What the hub says about it. */
  blurb: string;
  sections: { heading: string; body: ReactNode }[];
  faq: { q: string; a: string }[];
  guides: string[];
  /** The date the copy's facts were last checked. */
  checked: string;
}

const A = 'underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900';

const base: FeeInputs = {
  ...DEFAULT_FEE_INPUTS,
  itemCost: 0,
  packaging: 0,
  postage: 0,
  vatRegistered: true,
};
const keepAt = (id: PlatformId, price: number, over: Partial<FeeInputs> = {}) =>
  formatGbp(calculatePlatform(id, { ...base, price, ...over }).keep);

function src(href: string, label: string) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={A}>
      {label}
    </a>
  );
}

const glanceRows = (): ReactNode[][] => {
  const ids: PlatformId[] = ['vinted', 'ebay-private', 'depop', 'ebay-business', 'etsy'];
  const at20 = ids.map((id) => calculatePlatform(id, { ...base, price: 20, vatRegistered: false }));
  const seller: Record<PlatformId, string> = {
    vinted: 'Nothing',
    'ebay-private': 'Nothing',
    depop: '2.9% + £0.30',
    'ebay-business': '11.9% (clothing) + 0.35% + £0.40, plus VAT',
    etsy: '6.5% + 4% + £0.20 + 0.48% + $0.20 listing, plus VAT',
  };
  const buyer: Record<PlatformId, string> = {
    vinted: 'Usually 3% to 8% + £0.30 to £0.80',
    'ebay-private': '£0.10 + 7% up to £20, then 4%, then 2%',
    depop: 'Up to 5% + up to £1',
    'ebay-business': 'Nothing',
    etsy: 'Nothing',
  };
  return at20.map((r) => [PLATFORM_META[r.id].name, seller[r.id], buyer[r.id], formatGbp(r.keep)]);
};

const FEES_NOTE = (
  <>
    From each platform&rsquo;s own fee page, checked {FEES_CHECKED} (Etsy {ETSY_FEES_CHECKED}), postage left out.
    Business figures assume you are not VAT registered. Vinted and Depop publish a range or a maximum for the
    buyer&rsquo;s fee, not an exact formula.
  </>
);

export const TOOL_PAGES: ToolPage[] = [
  {
    slug: 'reseller-calculator',
    navLabel: 'Compare all',
    metaTitle: 'Reseller fee and tax calculator UK: Vinted, Depop, eBay, Etsy',
    metaDescription:
      'Enter one item and see what you keep on Vinted, Depop, eBay and Etsy, ranked, then what selling it monthly means for your tax. UK fees checked December 2026.',
    h1: 'Reseller fee and tax calculator',
    answer: (
      <>
        Vinted and private eBay sellers keep the full price; Depop takes 2.9% + £0.30, and eBay business sellers
        about 12% plus 40p and VAT. Fees checked {FEES_CHECKED}.
      </>
    ),
    tool: { kind: 'fees' },
    blurb: 'One item, every platform ranked by what you keep, and the tax on a year of it.',
    sections: [
      {
        heading: 'Fees at a glance',
        body: (
          <CompareTable
            caption="What a UK seller keeps on a £20 item"
            columns={['', 'Seller pays', 'Buyer pays on top', 'You keep on £20']}
            rows={glanceRows()}
            note={FEES_NOTE}
          />
        ),
      },
      {
        heading: 'Reading the bars',
        body: (
          <>
            <p>
              Each bar is everything the buyer spends on your item, drawn to the same scale for every platform.
              Solid colour is your profit and grey is your own costs coming back. Hatching is money that goes to
              the platform.
            </p>
            <p>
              The black tick is your list price. On Vinted and a private eBay account the hatched fee sits past
              the tick, because the buyer pays it on top. On Etsy and a business eBay account it sits inside,
              because it comes out of your price. Depop has both: its processing fee comes out of your price and
              its Marketplace fee goes on top. That is why the same £20 item leaves you different amounts, and
              why buyers see different totals.
            </p>
            <p>
              Open any row for the itemised receipt, and the price you would need to list at there to keep as
              much as on the best platform.
            </p>
          </>
        ),
      },
      {
        heading: 'From one sale to your tax bill',
        body: (
          <>
            <p>
              Fee calculators usually stop at profit. Under the ranking, &ldquo;Over a tax year&rdquo; multiplies
              your item by how many you sell a month and runs it through the UK tax rules: the trading allowance or
              your costs, whichever is better, Income Tax on top of your other income, and Class 4 National
              Insurance. It then tells you how much to put aside from each sale.
            </p>
            <p>
              That only applies if you are trading, meaning you buy or make things to sell. Clearing out your own
              wardrobe is not taxed. The{' '}
              <Link href="/tools/reseller-tax-calculator" className={A}>
                reseller tax calculator
              </Link>{' '}
              takes your real yearly totals across every platform.
            </p>
          </>
        ),
      },
    ],
    faq: [
      {
        q: 'Which platform has the lowest fees for UK sellers?',
        a: 'Vinted and eBay for private sellers both charge the seller nothing, so you keep the full price; the buyer pays a fee on top instead. Depop takes 2.9% plus 30p payment processing. Etsy and eBay business sellers take the most: about 15% to 17% of a £20 sale once VAT on the fees is added.',
      },
      {
        q: 'Why does the buyer pay more on some platforms?',
        a: 'Vinted, Depop and eBay (for private sellers) add a buyer fee at checkout, so the buyer pays more than your listed price. eBay business sellers and Etsy sellers pay the fees out of the price instead, so the buyer pays only your price and postage.',
      },
      {
        q: 'Do I have to sell as a business on eBay if I resell?',
        a: 'eBay says you must register as a business seller if you sell items you bought to resell, and it sets no minimum number of sales. Business sellers pay a final value fee, a regulatory operating fee and a per-order fee, plus VAT on fees unless they are VAT registered.',
      },
      {
        q: 'Are platform fees tax-deductible?',
        a: 'Yes, if you are trading. Platform fees, postage, packaging and the cost of your stock are all costs you can deduct. You either claim those costs or the trading allowance, not both, and the calculator picks whichever leaves less to tax.',
      },
      {
        q: 'Does the calculator store what I type?',
        a: 'No. It runs in your browser and sends nothing to us while you use it. The copy link button puts your item figures, never your income, into the link so you can share or bookmark a result. Anyone who opens that link sends those figures with the address, as with any link.',
      },
    ],
    guides: ['what-buyers-pay-vs-what-you-keep', 'vinted-vs-ebay-uk', 'depop-vs-vinted-uk'],
    checked: `${FEES_CHECKED} (Etsy ${ETSY_FEES_CHECKED})`,
  },
  {
    slug: 'vinted-fee-calculator',
    navLabel: 'Vinted',
    metaTitle: 'Vinted fee calculator UK 2026: what you keep, what buyers pay',
    metaDescription:
      'Vinted charges UK sellers nothing. See what you keep, what the buyer pays with the fee and postage, your profit, and how Vinted compares with Depop and eBay.',
    h1: 'Vinted fee calculator',
    answer: (
      <>
        Vinted charges sellers nothing, so you keep the full price you list at. The buyer pays a Vinted fee of
        usually 3% to 8% plus £0.30 to £0.80, and the postage. Checked {FEES_CHECKED}.
      </>
    ),
    tool: { kind: 'fees', focus: ['vinted'] },
    blurb: 'What you keep, what the buyer pays with the Vinted fee, and your profit.',
    sections: [
      {
        heading: 'What Vinted charges',
        body: (
          <>
            <p>
              Nothing to list, sell or withdraw. Vinted&rsquo;s {src('https://www.vinted.co.uk/help/26', 'selling basics')}{' '}
              page says there are no fees for selling and no limit on how many items you list. The only things a
              seller can pay for are optional promotions, Bumps and Showcase.
            </p>
            <p>
              The buyer pays the Vinted fee at checkout, called the Buyer Protection fee until October 2026. Vinted
              does not publish the exact formula: the {src('https://www.vinted.co.uk/pricelist', 'price list')}{' '}gives
              &ldquo;usually 3% to 8% + £0.3 to £0.8&rdquo;. Our own £25 and £56 listings were charged 5% plus 70p,
              so that is the estimate the calculator shows. The buyer also pays postage, and you get a prepaid
              label.
            </p>
            <CompareTable
              caption="What a buyer pays on Vinted, before postage"
              columns={['Your price', 'You keep', 'Vinted fee, published range', 'Buyer pays']}
              rows={[5, 10, 20, 50, 100].map((p) => {
                const r = calculatePlatform('vinted', { ...base, price: p });
                return [
                  formatGbp(p),
                  formatGbp(r.keep),
                  `${formatGbp(r.buyerFee.low ?? 0)} to ${formatGbp(r.buyerFee.high ?? 0)}`,
                  `${formatGbp(p + (r.buyerFee.low ?? 0))} to ${formatGbp(p + (r.buyerFee.high ?? 0))}`,
                ];
              })}
              note={<>From Vinted&rsquo;s price list (last updated 8 October 2026), checked {FEES_CHECKED}. The buyer sees the exact fee at checkout.</>}
            />
          </>
        ),
      },
      {
        heading: 'Vinted Pro',
        body: (
          <p>
            Vinted Pro, for registered businesses and sole traders, is also free, with no selling fee. The catch is
            in the rules: buyers get 14 days to return an item for any reason, and you are paid only once those 14
            days have passed, against 2 days for a standard seller.
          </p>
        ),
      },
      {
        heading: 'Do you pay tax on Vinted sales?',
        body: (
          <>
            <p>
              Not on your own unwanted things. If you buy items to resell, the first £1,000 of sales in a tax year is
              covered by the trading allowance (rising to £3,000 from 6 April 2027). Above that you register for
              Self Assessment, and the{' '}
              <Link href="/tools/reseller-tax-calculator" className={A}>
                tax calculator
              </Link>{' '}
              shows what you would owe.
            </p>
            <p>
              Vinted reports sellers to HMRC at 30 sales or about £1,700 in a calendar year. A report is not a tax bill;
              see{' '}
              <Link href="/blog/does-vinted-report-to-hmrc" className={A}>
                does Vinted report to HMRC
              </Link>
              .
            </p>
          </>
        ),
      },
    ],
    faq: [
      {
        q: 'Does Vinted take a fee from sellers?',
        a: 'No. Vinted charges UK sellers nothing to list, sell or withdraw, so you keep the full price you set. The buyer pays a Vinted fee at checkout instead. Sellers only pay for optional promotions such as Bumps and Showcase.',
      },
      {
        q: 'How is the Vinted fee worked out?',
        a: 'Vinted says it is usually 3% to 8% of the price plus £0.30 to £0.80, VAT included, and that it depends on the item, the order value and whether it is a bundle. It does not publish an exact formula. Our own listings at £25 and £56 were charged 5% plus 70p.',
      },
      {
        q: 'How much do I get if I sell something for £10 on Vinted?',
        a: `${keepAt('vinted', 10)}. Vinted takes nothing from the seller. The buyer pays your £10, a Vinted fee of roughly 60p to £1.60, and postage.`,
      },
      {
        q: 'Does Vinted take a cut of postage?',
        a: 'No. The buyer pays postage at checkout and Vinted gives you a prepaid label, so you never set a postage price and nothing comes out of your sale for it.',
      },
      {
        q: 'Do I pay tax on Vinted sales?',
        a: 'Usually not if you are selling your own things. If you buy items to resell, trading income over £1,000 in a tax year means registering for Self Assessment, and tax is due on the profit above your allowances.',
      },
    ],
    guides: ['vinted-fees-uk', 'does-vinted-report-to-hmrc', 'vinted-vs-ebay-uk'],
    checked: FEES_CHECKED,
  },
  {
    slug: 'depop-fee-calculator',
    navLabel: 'Depop',
    metaTitle: 'Depop fee calculator UK 2026: processing, boosts and profit',
    metaDescription:
      'Depop fees for UK sellers: no selling fee, 2.9% + £0.30 payment processing and 12% on boosted sales. See what you keep, and compare with Vinted and eBay.',
    h1: 'Depop fee calculator',
    answer: (
      <>
        UK sellers pay Depop no selling fee, but 2.9% + £0.30 payment processing comes off every sale, plus 12%
        when the buyer came through a boost. On a £20 item you keep {keepAt('depop', 20)} before postage. Checked{' '}
        {FEES_CHECKED}.
      </>
    ),
    tool: { kind: 'fees', focus: ['depop'] },
    blurb: 'Payment processing, boosting fees and what you keep on a Depop sale.',
    sections: [
      {
        heading: 'What Depop charges UK sellers',
        body: (
          <>
            <p>
              Depop&rsquo;s{' '}
              {src(PLATFORM_META.depop.feePage, 'seller fees page')} says no selling fees are charged to sellers based in
              the UK. Two charges remain:
            </p>
            <ul>
              <li>
                <strong>Payment processing, 2.9% + £0.30,</strong> on every Buy button sale, worked out on the item
                price plus the postage the buyer pays.
              </li>
              <li>
                <strong>Boosting fee, 12%</strong> of the item price, plus any postage you arranged yourself, only if the
                buyer saw a boosted listing and bought within 28 days.
              </li>
            </ul>
            <p>
              The buyer pays a separate Marketplace fee of up to 5% plus up to £1, which does not come out of your
              money. Fees are refunded if the sale is refunded.
            </p>
            <CompareTable
              caption="What a UK seller keeps on Depop, before postage"
              columns={['Item price', 'Processing fee', 'You keep', 'You keep if boosted']}
              rows={[10, 20, 50, 100].map((p) => {
                const r = calculatePlatform('depop', { ...base, price: p });
                return [formatGbp(p), formatGbp(r.totalFees), formatGbp(r.keep), keepAt('depop', p, { depopBoosted: true })];
              })}
              note={<>From Depop&rsquo;s seller fees page, checked {FEES_CHECKED}. Processing is also charged on the postage the buyer pays.</>}
            />
          </>
        ),
      },
      {
        heading: 'Is the Depop fee still 10%?',
        body: (
          <p>
            Not in the UK. Depop dropped the 10% selling fee for UK listings created from 20 March 2024 and moved to a
            buyer-paid Marketplace fee. It still applies to sellers outside the UK, US and Australia. A page that tells
            you to price in 10% on Depop UK is out of date.
          </p>
        ),
      },
      {
        heading: 'Pricing to match Vinted',
        body: (
          <p>
            Because Vinted takes nothing from the seller, the same price leaves you less on Depop. To keep the same
            amount, price about 3% plus 30p higher: open the Depop row in the calculator and it shows the exact price.
          </p>
        ),
      },
    ],
    faq: [
      {
        q: 'How much does Depop take from a sale in the UK?',
        a: `There is no selling fee, but Depop charges 2.9% plus 30p payment processing on the item price and the postage the buyer pays. On a £20 item with no postage that is 88p, leaving you ${keepAt('depop', 20)}.`,
      },
      {
        q: 'Is the Depop seller fee still 10%?',
        a: 'Not for UK sellers. Depop dropped the 10% selling fee for UK listings created from 20 March 2024. It still applies to sellers outside the UK, US and Australia.',
      },
      {
        q: 'How much is the Depop boosting fee?',
        a: 'Nothing up front. Depop charges 12% of the item price in the UK, plus any postage you arranged yourself, only if a buyer sees your boosted listing and buys within 28 days. It comes on top of payment processing and is refunded if the sale is refunded.',
      },
      {
        q: 'Who pays the Depop Marketplace fee?',
        a: 'The buyer. It is up to 5% of the item price plus up to £1, added at checkout. It does not reduce what you receive.',
      },
    ],
    guides: ['depop-fees-uk', 'depop-vs-vinted-uk', 'tax-on-vinted-and-depop-sales'],
    checked: FEES_CHECKED,
  },
  {
    slug: 'ebay-fee-calculator',
    navLabel: 'eBay',
    metaTitle: 'eBay fee calculator UK 2026: private and business sellers',
    metaDescription:
      'eBay UK fees for 2026: free selling for private sellers, the Buyer Protection fee, and business final value fees by category with VAT. See what you keep.',
    h1: 'eBay fee calculator UK',
    answer: (
      <>
        Private sellers in the UK pay eBay nothing to sell; the buyer pays a Buyer Protection fee of 10p plus 7% of
        the first £20. Business sellers pay 11.9% on clothing plus 0.35% and 40p per order, before VAT. Checked{' '}
        {FEES_CHECKED}.
      </>
    ),
    tool: { kind: 'fees', focus: ['ebay-private', 'ebay-business'] },
    blurb: 'Private and business seller fees side by side, by category, with VAT.',
    sections: [
      {
        heading: 'Private or business seller?',
        body: (
          <p>
            eBay looks at why you sell, not how much. Its{' '}
            {src('https://www.ebay.co.uk/help/policies/selling-policies/selling-practices-policy/business-seller-policy?id=4710', 'business seller policy')}{' '}
            says you must register as a business if you sell items you bought to resell. Clearing out your own things,
            you are a private seller. Buying stock to resell, eBay expects a business account. You do not need a
            company, and once you upgrade you cannot switch back.
          </p>
        ),
      },
      {
        heading: 'What private sellers pay',
        body: (
          <>
            <p>
              Nothing to sell, apart from vehicles, with 300 free listings a month and 35p each after that. The buyer
              pays a Buyer Protection fee instead: 10p, plus 7% of the price up to £20, 4% from £20 to £300 and 2% from
              £300 to £4,000.
            </p>
            <CompareTable
              caption="eBay Buyer Protection fee, paid by the buyer"
              columns={['Your price', 'You keep', 'Buyer Protection fee', 'Buyer pays, before postage']}
              rows={[5, 10, 20, 50, 100].map((p) => [
                formatGbp(p),
                keepAt('ebay-private', p),
                formatGbp(ebayBuyerProtectionFee(p)),
                formatGbp(p + ebayBuyerProtectionFee(p)),
              ])}
              note={<>From eBay&rsquo;s Buyer Protection fee page, checked {FEES_CHECKED}.</>}
            />
          </>
        ),
      },
      {
        heading: 'What business sellers pay',
        body: (
          <>
            <p>
              Three charges on every sale, all before VAT, worked out on the total including postage: a final value
              fee set by category, a 0.35% regulatory operating fee, and a per-order fee of 30p on orders of £10 or
              less or 40p above. eBay adds 20% VAT to the fees, which you reclaim if you are VAT registered.
            </p>
            <CompareTable
              caption="What a business seller keeps on eBay, clothing, before postage"
              columns={['Item price', 'Fees before VAT', 'You keep, VAT registered', 'You keep, not VAT registered']}
              rows={[10, 20, 50, 100].map((p) => {
                const r = calculatePlatform('ebay-business', { ...base, price: p });
                return [formatGbp(p), formatGbp(r.totalFees), formatGbp(r.keep), keepAt('ebay-business', p, { vatRegistered: false })];
              })}
              note={<>From eBay&rsquo;s fees for business sellers page, checked {FEES_CHECKED}. Most other categories run from 6.9% (phones and laptops) to 14.9% (jewellery).</>}
            />
          </>
        ),
      },
      {
        heading: 'The gap is smaller than it looks',
        body: (
          <p>
            A private seller&rsquo;s £20 item shows buyers £21.50, because the Buyer Protection fee is already in the
            price. A business seller can list the same item at £21.50, which costs the buyer the same, and keep{' '}
            {keepAt('ebay-business', 21.5)} before VAT on fees. At the same price to the buyer, selling as a business
            costs about £1.50 on a £20 item, not £2.85.
          </p>
        ),
      },
    ],
    faq: [
      {
        q: 'Is it free to sell on eBay UK?',
        a: 'For private sellers based in the UK, yes, except vehicles. You get 300 free listings a month and pay no fee when an item sells. The buyer pays a Buyer Protection fee instead. Business sellers pay a final value fee, a per-order fee and a regulatory operating fee on every sale.',
      },
      {
        q: 'What is the eBay final value fee for business sellers?',
        a: 'It depends on the category: 11.9% for clothes, shoes and accessories, 10.9% for collectables and toys, 9.9% for books, music and films, 12.9% for crafts and pet supplies, and 6.9% for phones and laptops up to £1,000. It is worked out on the total including postage. A 0.35% regulatory operating fee and a 30p or 40p per-order fee come on top, all before VAT.',
      },
      {
        q: 'Does eBay charge fees on postage?',
        a: 'For business sellers, yes: the final value fee and the regulatory operating fee are worked out on the total including postage. Private sellers pay no selling fee, and the Buyer Protection fee is worked out on the item price.',
      },
      {
        q: 'How much can I sell on eBay before telling HMRC?',
        a: 'eBay reports you to HMRC once you make 30 sales or receive about £1,700 in a calendar year. Whether you owe tax is separate: selling your own things is usually not taxed, while reselling income over £1,000 in a tax year means registering for Self Assessment.',
      },
    ],
    guides: ['ebay-fees-uk', 'vinted-vs-ebay-uk', 'crosslist-vinted-to-ebay'],
    checked: FEES_CHECKED,
  },
  {
    slug: 'reseller-tax-calculator',
    navLabel: 'Tax',
    metaTitle: 'Reseller tax calculator UK 2026: Vinted, Depop and eBay',
    metaDescription:
      'Tax on reselling profit: trading allowance or costs, Income Tax on top of your job, National Insurance, Scotland, and the £3,000 allowance from April 2027.',
    h1: 'Reseller tax calculator UK',
    answer: (
      <>
        If you buy things to resell, the first £1,000 of sales a tax year is tax-free. Above that you register for
        Self Assessment and pay Income Tax and Class 4 National Insurance on the profit. The allowance rises to £3,000
        from 6 April 2027. Rates checked {TAX_CHECKED}.
      </>
    ),
    tool: { kind: 'tax' },
    blurb: 'Income Tax and National Insurance on reselling profit, with the deadlines.',
    sections: [
      {
        heading: 'How it works out your tax',
        body: (
          <>
            <p>
              <strong>First, are you trading?</strong> GOV.UK says you are unlikely to pay tax on personal items sold
              from your home, but if you buy or make goods to sell at a profit you are likely to be trading. Only
              trading is taxed this way.
            </p>
            <p>
              <strong>Then the trading allowance.</strong> If your sales for the tax year are £1,000 or less, there is
              nothing to pay or report. The allowance counts sales before costs, not profit. Over it, you deduct either
              the £1,000 or your actual costs, whichever leaves less to tax, and the calculator picks for you.
            </p>
            <p>
              <strong>Income Tax</strong> is charged on your profit added on top of your salary or pension, so it lands
              in your highest band. <strong>Class 4 National Insurance</strong> is charged on the profit alone: 6% from
              £12,570 to £50,270 and 2% above. A side seller with a job usually pays Income Tax and no Class 4.
            </p>
            <p>
              Scotland sets its own Income Tax bands, from 19% to 48%, which the calculator applies. National Insurance
              is the same everywhere in the UK.
            </p>
          </>
        ),
      },
      {
        heading: 'Which year, which allowance',
        body: (
          <CompareTable
            caption="Trading allowance and deadlines by tax year"
            columns={['Tax year', 'Trading allowance', 'Register by', 'File and pay by']}
            rows={[
              ['6 April 2025 to 5 April 2026', '£1,000', '5 October 2026', '31 January 2027'],
              ['6 April 2026 to 5 April 2027', '£1,000', '5 October 2027', '31 January 2028'],
              ['6 April 2027 to 5 April 2028', '£3,000, once law', '5 October 2028', '31 January 2029'],
            ]}
            note={
              <>
                From GOV.UK on the {src(TAX_SOURCES.tradingAllowance, 'trading allowance')}, the{' '}
                {src(TAX_SOURCES.allowanceRise, 'increase to £3,000')} and{' '}
                {src(TAX_SOURCES.register, 'registering for Self Assessment')}, checked {TAX_CHECKED}.
              </>
            }
          />
        ),
      },
      {
        heading: 'Payments on account',
        body: (
          <p>
            Your first bill can be bigger than you expect. Once your Self Assessment bill is £1,000 or more, and less
            than 80% of your tax is already collected through PAYE, HMRC asks for{' '}
            {src(TAX_SOURCES.paymentsOnAccount, 'payments on account')} towards next year: half the bill again in
            January and another half in July. The calculator shows when that applies and what your first January
            payment would be.
          </p>
        ),
      },
      {
        heading: 'What it leaves out',
        body: (
          <p>
            It is an estimate for a sole trader with a standard tax code. It does not include Student Loan repayments,
            pension contributions, Marriage Allowance, Gift Aid, savings or dividend income, Capital Gains Tax, or the
            rare cap on Class 4 for people who also pay a lot of employee National Insurance. If your situation is
            complicated, check with HMRC&rsquo;s {src(TAX_SOURCES.checker, 'online checker')} or an accountant.
          </p>
        ),
      },
    ],
    faq: [
      {
        q: 'Do I pay tax on Vinted, Depop or eBay sales?',
        a: 'Not on your own unwanted things. If you buy or make items to sell at a profit, you are likely to be trading. Trading income over £1,000 in a tax year means registering for Self Assessment and paying Income Tax, and possibly National Insurance, on the profit.',
      },
      {
        q: 'Is the £1,000 trading allowance before or after costs?',
        a: 'Before. It counts everything buyers paid you, not your profit. If your sales are over £1,000 you register, then deduct either the £1,000 allowance or your actual costs, whichever is bigger.',
      },
      {
        q: 'How much tax will I pay on £5,000 of reselling profit?',
        a: 'With a job paying £28,000 in England, about £1,000: the profit is taxed at the 20% basic rate, and there is no Class 4 National Insurance because that starts at £12,570 of profit. With no other income it is nothing, because the profit sits inside your £12,570 Personal Allowance.',
      },
      {
        q: 'When does the £3,000 trading allowance start?',
        a: 'From 6 April 2027, for the 2027 to 2028 tax year, once the Finance Bill passes. Until then, including the tax year running to 5 April 2027, the allowance is £1,000.',
      },
      {
        q: 'Do I pay National Insurance on reselling?',
        a: 'Only Class 4, and only on profit over £12,570 in the tax year: 6% up to £50,270 and 2% above. Class 2 is no longer compulsory. If your profit is under £7,105 in 2026 to 2027 you can pay voluntary Class 2 to protect your State Pension.',
      },
      {
        q: 'Will Vinted, Depop or eBay tell HMRC about me?',
        a: 'Each one reports you if you make 30 sales or receive about £1,700 in a calendar year. That is information for HMRC, not a tax bill. What you owe depends on whether you are trading and on your profit.',
      },
    ],
    guides: ['tax-on-vinted-and-depop-sales', 'side-hustle-tax-3000-trading-allowance', 'self-assessment-for-online-sellers'],
    checked: TAX_CHECKED,
  },
];

export function getToolPage(slug: string): ToolPage | undefined {
  return TOOL_PAGES.find((p) => p.slug === slug);
}
