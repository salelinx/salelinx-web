// The French and German /features/<slug> pages: each must translate a page
// that exists in English, keep the same shape, link only guides that exist in
// its own language, and stay off the UK-only claims that were left out on
// purpose (eBay UK's private-seller fees, UK postage).

import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANDING_PAGES, getLandingPage, landingContentLocales } from '@/lib/landing/pages';
import { LANDING_PAGES_DE } from '@/lib/landing/pages.de';
import { LANDING_PAGES_FR } from '@/lib/landing/pages.fr';

const ROOT = path.resolve(__dirname, '..');
const TRANSLATIONS = { fr: LANDING_PAGES_FR, de: LANDING_PAGES_DE } as const;
const DASHES = /[–—]/;
const UK_ONLY = /eBay UK|Royal Mail|Evri|£|postcode|code postal|Postleitzahl/i;

describe('landing page translations', () => {
  for (const [locale, pages] of Object.entries(TRANSLATIONS)) {
    describe(locale, () => {
      it('has pages', () => {
        expect(pages.length).toBeGreaterThan(0);
      });

      for (const page of pages) {
        describe(page.slug, () => {
          const english = LANDING_PAGES.find((p) => p.slug === page.slug);

          it('translates an English page', () => {
            expect(english).toBeDefined();
            expect(page.doc.path).toBe(english!.doc.path);
          });

          it('keeps every section filled', () => {
            expect(page.steps.length).toBeGreaterThan(0);
            expect(page.points.length).toBeGreaterThan(0);
            expect(page.faq.length).toBeGreaterThan(0);
            expect(page.metaTitle.length).toBeLessThanOrEqual(65);
            expect(page.metaDescription.length).toBeGreaterThanOrEqual(70);
            expect(page.metaDescription.length).toBeLessThanOrEqual(170);
          });

          it('links only guides in its own language', () => {
            for (const guide of page.guides ?? []) {
              expect(existsSync(path.join(ROOT, 'content', 'blog', locale, `${guide}.mdx`))).toBe(true);
            }
          });

          it('has no dashes and no UK-only claims', () => {
            const text = JSON.stringify(page);
            expect(text).not.toMatch(DASHES);
            expect(text).not.toMatch(UK_ONLY);
          });
        });
      }
    });
  }

  it('serves the translation under its locale and English elsewhere', () => {
    expect(getLandingPage('crosslist', 'fr')?.title).toBe(LANDING_PAGES_FR[0].title);
    expect(getLandingPage('crosslist', 'es')?.title).toBe(LANDING_PAGES[0].title);
    expect(getLandingPage('print-shipping-labels', 'fr')?.title).toBe(
      LANDING_PAGES.find((p) => p.slug === 'print-shipping-labels')?.title,
    );
    expect(landingContentLocales('crosslist')).toEqual(['en', 'fr', 'de']);
    expect(landingContentLocales('print-shipping-labels')).toEqual(['en']);
  });
});
