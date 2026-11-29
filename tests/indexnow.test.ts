// Which pages a deploy's changed files send to IndexNow. The rule that
// matters most is the empty case: a deploy that only changes code must send
// nothing, or every deploy pings the whole site and the engines learn to
// ignore us.

import { describe, expect, it } from 'vitest';
// @ts-expect-error - plain .mjs script, no types, and tests are outside tsc
import { matchUrls, pathsForChangedFiles } from '../scripts/indexnow.mjs';

const SITEMAP = [
  'https://salelinx.com/',
  'https://salelinx.com/fr',
  'https://salelinx.com/pricing',
  'https://salelinx.com/fr/pricing',
  'https://salelinx.com/blog',
  'https://salelinx.com/blog/vinted-fees-uk',
  'https://salelinx.com/blog/depop-fees-uk',
  'https://salelinx.com/docs/inventory',
  'https://salelinx.com/docs/inventory/crosslist',
  'https://salelinx.com/de/docs/inventory/crosslist',
  'https://salelinx.com/features',
  'https://salelinx.com/features/crosslist',
  'https://salelinx.com/tools',
  'https://salelinx.com/tools/vinted-fee-calculator',
  'https://salelinx.com/help/faq',
  'https://salelinx.com/zh/help/faq',
];

const send = (files: string[]) => matchUrls(SITEMAP, pathsForChangedFiles(files));

describe('IndexNow changed pages', () => {
  it('sends nothing for a code-only deploy', () => {
    expect(send(['components/Header.tsx', 'app/globals.css', 'messages/en.json'])).toEqual([]);
  });

  it('sends a blog post and the blog index, not the other posts', () => {
    expect(send(['content/blog/en/vinted-fees-uk.mdx'])).toEqual([
      'https://salelinx.com/blog',
      'https://salelinx.com/blog/vinted-fees-uk',
    ]);
  });

  it('sends a docs article in every locale plus its category', () => {
    expect(send(['content/docs/de/inventory/crosslist.mdx'])).toEqual([
      'https://salelinx.com/docs/inventory',
      'https://salelinx.com/docs/inventory/crosslist',
      'https://salelinx.com/de/docs/inventory/crosslist',
    ]);
  });

  it('sends the feature landing pages but not /features itself', () => {
    expect(send(['lib/landing/pages.ts'])).toEqual(['https://salelinx.com/features/crosslist']);
  });

  it('sends the FAQ and the homepage, whose FAQ reads the same data, in every locale', () => {
    expect(send(['lib/faq/data.zh.tsx'])).toEqual([
      'https://salelinx.com/',
      'https://salelinx.com/fr',
      'https://salelinx.com/help/faq',
      'https://salelinx.com/zh/help/faq',
    ]);
  });

  it('sends the calculators when the fee maths changes', () => {
    expect(send(['lib/calculators/fees.ts'])).toEqual([
      'https://salelinx.com/tools',
      'https://salelinx.com/tools/vinted-fee-calculator',
    ]);
  });
});
