import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://salelinx.com'
).replace(/\/$/, '');

export const SITE_NAME = 'SaleLinx';

// Version of the Terms of Service a new account accepts at signup, recorded in
// the user's metadata (terms_version + terms_accepted_at) as evidence of
// acceptance. Bump this to the new LAST_UPDATED date whenever the Terms change
// materially so future signups record the version they actually agreed to.
export const TERMS_VERSION = '2026-12-24';

// Live listing: https://chromewebstore.google.com/detail/salelinx-vinted-depop-eba/oichfmfogobecihmhlgkfcfbdceomenj
export const CHROME_WEB_STORE_URL = process.env.NEXT_PUBLIC_EXTENSION_ID
  ? `https://chromewebstore.google.com/detail/salelinx-vinted-depop-eba/${process.env.NEXT_PUBLIC_EXTENSION_ID}`
  : 'https://chromewebstore.google.com/detail/salelinx-vinted-depop-eba/oichfmfogobecihmhlgkfcfbdceomenj';

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.salelinx.app';
export const APP_STORE_URL = 'https://apps.apple.com/app/id6841726316';

export const SOCIAL_LINKS = {
  tiktok: 'https://www.tiktok.com/@salelinx',
  instagram: 'https://www.instagram.com/salelinx/',
  youtube: 'https://www.youtube.com/@Salelinx',
  // The Page marketing-publish posts reels to. It has no username yet, hence
  // the numeric id. Not in the footer's SOCIALS: only the JSON-LD sameAs and
  // llms.txt name it.
  facebook: 'https://www.facebook.com/profile.php?id=61595420939222',
};

// SaleLinx Ltd, registered in England and Wales. The legal pages state the
// same number in their own copy; the Organization JSON-LD uses these.
export const COMPANY_NUMBER = '17351832';
export const COMPANIES_HOUSE_URL = `https://find-and-update.company-information.service.gov.uk/company/${COMPANY_NUMBER}`;

// Referenced (not restated) by @id on every page: the full Organization node
// with aliases and sameAs lives in the homepage graph. A compact copy here
// keeps each page's graph self-contained for parsers that read one page.
export function organizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/salelinx-icon.png`,
  };
}

export function localePathPrefix(locale: string): string {
  return locale === routing.defaultLocale ? '' : `/${locale}`;
}

export function absoluteUrl(locale: string, path: string = '/'): string {
  const prefix = localePathPrefix(locale);
  const normalizedPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  const pathname = `${prefix}${normalizedPath}` || '/';
  return `${SITE_URL}${pathname}`;
}

export function languageAlternates(
  path: string = '/',
  locales: readonly string[] = routing.locales,
): Record<string, string> {
  const alternates: Record<string, string> = {};
  for (const locale of locales) {
    alternates[locale] = absoluteUrl(locale, path);
  }
  alternates['x-default'] = absoluteUrl(routing.defaultLocale, path);
  return alternates;
}

export type PreviewImage = { src: string; alt: string };

const HOME_IMAGE: PreviewImage = {
  src: '/og.png',
  alt: 'SaleLinx on a laptop and two phones, above Depop, Vinted and eBay',
};

// Shared metadata builder for indexable pages. Next.js merges metadata
// shallowly per top-level key, so a page that omits `alternates` or
// `openGraph` would inherit the layout's values wholesale (wrong canonical,
// wrong share URL). Every public page should build its metadata through this
// so canonical, hreflang, and social tags always point at the page itself.
export function pageMetadata({
  locale,
  path,
  title,
  description,
  absoluteTitle = false,
  contentLocales,
  segmentOgImage = false,
  image = HOME_IMAGE,
}: {
  locale: string;
  path: string;
  title: string;
  description?: string;
  // The root layout applies a `%s | SaleLinx` template; set this on pages
  // whose title already contains the brand (the homepage).
  absoluteTitle?: boolean;
  // Locales whose version of this page carries genuinely translated body
  // content. Defaults to every site locale (fully translated pages). When the
  // current locale is NOT in the list, the page is serving fallback English
  // text under a localized URL, so its canonical points at the default-locale
  // URL to consolidate the duplicates instead of competing with them. A
  // single-entry list (the English-only legal pages) drops the hreflang block
  // entirely: one language needs no alternates.
  contentLocales?: readonly string[];
  // Set on pages whose route segment ships an opengraph-image.tsx. The file
  // convention emits its own og:image tags, so the generic /og.png must not
  // be declared here: file-based tags would win for og:image, but the
  // explicit twitter:image below would still point X at the generic picture.
  // Omitting both lets every consumer fall through to the generated image.
  segmentOgImage?: boolean;
  image?: PreviewImage;
}): Metadata {
  const translated = !contentLocales || contentLocales.includes(locale);
  const canonicalLocale = translated ? locale : routing.defaultLocale;
  const canonical = absoluteUrl(canonicalLocale, path);
  const languages =
    contentLocales && contentLocales.length <= 1
      ? undefined
      : languageAlternates(path, contentLocales);
  return {
    // Search results cut titles past ~70 characters; drop the brand suffix first.
    title:
      absoluteTitle || title.length + ` | ${SITE_NAME}`.length > 70
        ? { absolute: title }
        : title,
    description,
    alternates: {
      canonical,
      ...(languages ? { languages } : {}),
    },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title,
      description,
      url: canonical,
      locale: canonicalLocale,
      ...(segmentOgImage
        ? {}
        : {
            images: [
              {
                url: image.src,
                width: 2400,
                height: 1260,
                alt: image.alt,
              },
            ],
          }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(segmentOgImage ? {} : { images: [image.src] }),
    },
  };
}
