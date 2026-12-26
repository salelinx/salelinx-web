// pageMetadata's contentLocales contract: locales serving fallback English
// content must canonicalize to the default-locale URL and never appear in
// hreflang, and single-language pages (the legal pages) must carry no
// hreflang block at all. The sitemap builds its alternates from the same
// lists, so this pins the page half of that agreement.
import { describe, expect, it } from 'vitest';
import { pageMetadata } from '@/lib/site';

const DOCS_LOCALES = ['en', 'fr', 'es', 'de'];

describe('pageMetadata contentLocales', () => {
  it('fully translated pages keep a localized canonical and all locales in hreflang', () => {
    const meta = pageMetadata({ locale: 'fr', path: '/features', title: 'x' });
    expect(meta.alternates?.canonical).toBe('https://salelinx.com/fr/features');
    const languages = meta.alternates?.languages as Record<string, string>;
    expect(Object.keys(languages)).toEqual(
      expect.arrayContaining(['en', 'fr', 'es', 'de', 'ar', 'zh', 'x-default']),
    );
  });

  it('a translated docs locale keeps its own canonical but hreflang omits fallback locales', () => {
    const meta = pageMetadata({
      locale: 'de',
      path: '/docs/inventory/crosslist',
      title: 'x',
      contentLocales: DOCS_LOCALES,
    });
    expect(meta.alternates?.canonical).toBe(
      'https://salelinx.com/de/docs/inventory/crosslist',
    );
    const languages = meta.alternates?.languages as Record<string, string>;
    expect(Object.keys(languages).sort()).toEqual(
      ['de', 'en', 'es', 'fr', 'x-default'].sort(),
    );
  });

  it('a fallback locale canonicalizes to the default-locale URL', () => {
    const meta = pageMetadata({
      locale: 'ar',
      path: '/docs/inventory/crosslist',
      title: 'x',
      contentLocales: DOCS_LOCALES,
    });
    expect(meta.alternates?.canonical).toBe(
      'https://salelinx.com/docs/inventory/crosslist',
    );
    const languages = meta.alternates?.languages as Record<string, string>;
    expect(languages.ar).toBeUndefined();
    expect(languages.zh).toBeUndefined();
    // og:url must agree with the canonical, not the localized request URL.
    expect(
      (meta.openGraph as { url?: string; locale?: string }).url,
    ).toBe('https://salelinx.com/docs/inventory/crosslist');
    expect((meta.openGraph as { locale?: string }).locale).toBe('en');
  });

  it('segmentOgImage omits the generic image so the file convention wins everywhere', () => {
    const withImage = pageMetadata({ locale: 'en', path: '/docs/x/y', title: 'x' });
    expect((withImage.openGraph as { images?: unknown }).images).toBeDefined();
    expect((withImage.twitter as { images?: unknown }).images).toBeDefined();

    const meta = pageMetadata({
      locale: 'en',
      path: '/docs/x/y',
      title: 'x',
      segmentOgImage: true,
    });
    expect((meta.openGraph as { images?: unknown }).images).toBeUndefined();
    expect((meta.twitter as { images?: unknown }).images).toBeUndefined();
    // The rest of the card must survive the omission.
    expect((meta.twitter as { card?: string }).card).toBe('summary_large_image');
  });

  it('a page with its own picture uses it for every link preview', () => {
    const image = { src: '/og/crosslist.png', alt: 'x' };
    const meta = pageMetadata({ locale: 'en', path: '/x', title: 'x', image });
    expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: image.src, alt: 'x' })]);
    expect(meta.twitter?.images).toEqual([image.src]);
  });

  it('single-language pages carry a canonical but no hreflang block', () => {
    for (const locale of ['en', 'fr', 'zh']) {
      const meta = pageMetadata({
        locale,
        path: '/legal/privacy',
        title: 'x',
        contentLocales: ['en'],
      });
      expect(meta.alternates?.canonical).toBe('https://salelinx.com/legal/privacy');
      expect(meta.alternates?.languages).toBeUndefined();
    }
  });
});
