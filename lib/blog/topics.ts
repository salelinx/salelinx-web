// Each guide suggests the next ones in its row, wrapping round, so none is left without a link in.
export const TOPICS: string[][] = [
  [
    'best-crosslisting-apps-uk',
    'best-crosslisting-apps-us',
    'salelinx-vs-crosslist',
    'salelinx-vs-vendoo',
    'salelinx-vs-list-perfectly',
    'stop-selling-same-item-twice',
    'crosslist-vinted-to-depop',
    'crosslist-vinted-to-ebay',
  ],
  [
    'depop-vs-vinted-uk',
    'vinted-vs-ebay-uk',
    'what-buyers-pay-vs-what-you-keep',
    'vinted-fees-uk',
    'ebay-fees-uk',
    'depop-fees-uk',
  ],
  [
    'how-to-relist-on-vinted',
    'vinted-items-not-selling',
    'vinted-bump-cost-and-does-it-work',
    'best-time-to-post-on-vinted',
    'vinted-algorithm-and-search',
    'vinted-account-banned',
    'vinted-holiday-mode',
  ],
  [
    'vinted-description-examples',
    'how-to-price-second-hand-clothes',
    'vinted-bundles',
    'how-to-send-offers-ebay-vinted-depop',
    'how-to-get-more-sales-on-depop',
    'ebay-item-specifics',
  ],
  [
    'how-to-cancel-a-vinted-order',
    'vinted-returns-for-sellers',
    'vinted-scams-sellers',
    'vinted-parcel-lost-or-damaged',
    'vinted-pending-balance',
    'vinted-pay-what-changes-for-sellers',
    'depop-refunds-not-as-described',
  ],
  [
    'vinted-parcel-sizes',
    'vinted-without-a-printer',
    'ebay-simple-delivery',
    'ebay-international-shipping-uk',
    'depop-shipping-changes-2026',
  ],
  [
    'tax-on-vinted-and-depop-sales',
    'does-vinted-report-to-hmrc',
    'side-hustle-tax-3000-trading-allowance',
    'self-assessment-for-online-sellers',
  ],
  [
    'how-to-start-reselling-clothes-uk',
    'january-wardrobe-clear-out',
    'sell-unwanted-christmas-presents',
    'black-friday-christmas-selling-vinted-depop-ebay',
  ],
];

export function relatedSlugs(slug: string): string[] {
  const row = TOPICS.find((topic) => topic.includes(slug)) ?? [];
  const at = row.indexOf(slug);
  return [...row.slice(at + 1), ...row.slice(0, at)];
}
