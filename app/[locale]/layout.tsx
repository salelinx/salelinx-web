import type { Metadata } from 'next';
import { Geist, Geist_Mono, Hanken_Grotesk } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import '../globals.css';
import { PageTransition } from '@/components/PageTransition';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CookieConsent } from '@/components/CookieConsent';
import { SiteStats } from '@/components/SiteStats';
import { MarketingChoicePrompt } from '@/components/MarketingChoicePrompt';
import { ExtensionSignupSource } from '@/components/ExtensionSignupSource';
import { ConversionTracker } from '@/components/ConversionTracker';
import { SmoothAnchorScroll } from '@/components/SmoothAnchorScroll';
import { routing } from '@/i18n/routing';
import { dirForLocale } from '@/lib/i18n/locales';
import { SITE_NAME, SITE_URL } from '@/lib/site';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const hanken = Hanken_Grotesk({
  variable: '--font-hanken',
  subsets: ['latin'],
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Layout' });
  const title = t('metaTitle');
  const description = t('metaDescription');

  // Site-wide defaults only. Canonical, hreflang, and OpenGraph are
  // deliberately NOT set here: metadata merges shallowly, so a layout-level
  // canonical would be inherited verbatim by every page that does not
  // override it, telling search engines each page is a duplicate of the
  // homepage. Pages set their own via pageMetadata() in lib/site.ts.
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s | ${SITE_NAME}`,
    },
    description,
    applicationName: SITE_NAME,
    // No `icons` block: app/icon.svg, app/icon.png and app/apple-icon.png
    // drive the tags through the file convention, which also fingerprints
    // them for cache busting. An explicit block here silently wins over
    // those files, which is why the app/ icons went unreferenced before.
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        // No thumbnail beside the search result. Google was picking up og.png
        // (the bare logo) and showing it large, which read as clip art next to
        // the listing. Social previews are unaffected: Facebook, X, Slack and
        // WhatsApp read og:image directly and ignore robots directives.
        'max-image-preview': 'none',
        'max-snippet': -1,
      },
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      dir={dirForLocale(locale)}
      className={`${geistSans.variable} ${geistMono.variable} ${hanken.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* React hoists this into <head>. Client-side Supabase calls (auth,
            referral status, checkout) then skip DNS + TLS setup. */}
        <link
          rel="preconnect"
          href={process.env.NEXT_PUBLIC_SUPABASE_URL!}
          crossOrigin="anonymous"
        />
        <NextIntlClientProvider>
          <SmoothAnchorScroll />
          <Header />
          {/* grid-rows draws the horizontal guides. It lives here, on the
              content area above the footer, rather than on body: anchored to
              this element's bottom edge, the last guide lands exactly on the
              footer's top rule. See globals.css. */}
          <div className="grid-rows flex flex-1 flex-col">
            <PageTransition>{children}</PageTransition>
          </div>
          <Footer />
          <CookieConsent />
          <SiteStats />
          <MarketingChoicePrompt />
          <ExtensionSignupSource />
          {/* After CookieConsent: its mount effect defines window.gtag, and sibling effects run in order. */}
          <ConversionTracker />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
