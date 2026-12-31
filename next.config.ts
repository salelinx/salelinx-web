import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import createNextIntlPlugin from "next-intl/plugin";

const withMDX = createMDX({
  extension: /\.mdx?$/,
});

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// Only three external origins are ever contacted from the browser: Supabase
// (auth/DB), Google Analytics and the Google Ads conversion tag (both loaded
// post-consent by CookieConsent.tsx, each gated on its own category).
// Stripe Checkout is a full-page redirect built server-side, so js.stripe.com
// is deliberately absent. If you add a third-party script, extend this list
// consciously rather than loosening a directive.
//
// The Ads tag posts conversions to google.com/ccm/collect and
// ad.doubleclick.net, and GA4 posts to stats.g.doubleclick.net, none of which
// are covered by the *.google-analytics.com entries. Without them the tag
// loads and fires but every hit is refused, which looks exactly like a
// tracking bug: conversions silently never arrive. The google.<tld> entries
// are the localized ga-audiences pixel; google.com alone is not enough.
//
// The ytimg, cdninstagram, fbcdn and tiktokcdn image hosts are the video
// thumbnails on /admin/marketing, which each platform serves from its own CDN.
// ytimg and youtube-nocookie are also the videos on the homepage and /get-started.
//
// script-src needs 'unsafe-inline' because the App Router injects inline
// bootstrap scripts; moving to nonces requires wiring them through proxy.ts.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com https://www.google.com https://www.google.co.uk https://ad.doubleclick.net https://i.ytimg.com https://*.cdninstagram.com https://*.fbcdn.net https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://*.tiktokcdn-eu.com",
  "font-src 'self' data:",
  "frame-src https://www.youtube-nocookie.com",
  // The planner's video preview: a blob: URL for a file just picked, or a
  // signed URL from the private social-media bucket for a saved one.
  "media-src 'self' blob: https://*.supabase.co",
  "connect-src 'self' https://*.supabase.co https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://www.google.com https://ad.doubleclick.net https://stats.g.doubleclick.net",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  // CSP is production-only: local dev talks to localhost Supabase and uses
  // HMR websockets that a strict policy would break.
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Content-Security-Policy", value: CSP }]
    : []),
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  // DENY in production. SAMEORIGIN in development only, so the dev-only
  // /preview harnesses can frame the site inside real phone-sized viewports,
  // which is the only way to see `svh` and the `sm:` breakpoint behave as they
  // do on a device. Production framing protection is unchanged.
  {
    key: "X-Frame-Options",
    value: process.env.NODE_ENV === "production" ? "DENY" : "SAMEORIGIN",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

// Clean links to share in bios and posts. Each lands on the homepage with
// utm_source set, which lib/signup-source.ts records as the first touch.
const SHORT_LINKS: Record<string, string> = {
  yt: "youtube",
  tt: "tiktok",
  ig: "instagram",
  fb: "facebook",
  x: "x",
  reddit: "reddit",
};

// /features/[slug] landing pages whose slug changed, old slug to new. Each old
// URL answers 308 so search engines move its ranking to the new one. English
// has no prefix (localePrefix 'as-needed'); the prefixed rule takes any first
// segment rather than a copy of routing.locales, so a new locale needs no edit
// here, and a segment that is not a locale 404s at the new URL as it did at
// the old one.
const MOVED_LANDING_PAGES: Record<string, string> = {
  'crosslist-depop-vinted': 'crosslist',
};

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "mdx"],
  // The blog page reads its own MDX source for the FAQPage JSON-LD.
  outputFileTracingIncludes: { "/[locale]/blog/[slug]": ["./content/blog/en/*.mdx"] },
  async redirects() {
    const shortLinks = Object.entries(SHORT_LINKS).map(([path, source]) => ({
      source: `/${path}`,
      destination: `/?utm_source=${source}&utm_medium=social`,
      permanent: false,
    }));
    const movedLandingPages = Object.entries(MOVED_LANDING_PAGES).flatMap(
      ([from, to]) => [
        {
          source: `/features/${from}`,
          destination: `/features/${to}`,
          permanent: true,
        },
        {
          source: `/:locale/features/${from}`,
          destination: `/:locale/features/${to}`,
          permanent: true,
        },
      ],
    );
    // Announcement buttons can link to salelinx.com but not to trustpilot.com.
    const trustpilot = {
      source: "/trustpilot",
      destination: "https://www.trustpilot.com/evaluate/salelinx.com",
      permanent: false,
    };
    const docsCategoryPages = ["", "/:locale"].map((locale) => ({
      source: `${locale}/docs/:category(getting-started|inventory|automate|buyers)`,
      destination: `${locale}/docs`,
      permanent: true,
    }));
    return [...shortLinks, trustpilot, ...movedLandingPages, ...docsCategoryPages];
  },
  poweredByHeader: false,
  images: {
    // Next 16 only honours quality values listed here; anything else silently
    // falls back to 75. The panel screenshots need 90 because they are UI
    // captures full of 11px text, where 75 is visibly soft. 60 is the blog hero photos.
    qualities: [60, 75, 90],
  },
  // No experimental.viewTransition: since Next 16.5 the bundled React (19.3)
  // ships <ViewTransition> (components/PageTransition.tsx), and the flag is gone.
  async headers() {
    return [
      {
        // /embed/* sets its own headers: it is framed by the extension, which DENY would block.
        source: "/((?!embed/).*)",
        headers: securityHeaders,
      },
      {
        // The docs search index only changes on deploy (built by
        // scripts/build-docs-index.mjs), so let browsers and the CDN hold it
        // for an hour and serve stale while revalidating in the background.
        source: "/docs/search-index.:locale.json",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default withNextIntl(withMDX(nextConfig));
