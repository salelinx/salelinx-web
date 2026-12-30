import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { CookieSettingsButton } from '@/components/CookieConsent';
import { SOCIALS } from '@/components/home/SocialLinks';
import { LANDING_PAGES, getLandingPage } from '@/lib/landing/pages';
import { TOOL_PAGES } from '@/lib/tools/pages';

const linkClass = 'text-muted transition-colors hover:text-ink';

const FEE_LINKS = [
  ...TOOL_PAGES.map(({ slug, h1 }) => ({ href: `/tools/${slug}`, label: h1 })),
  { href: '/blog/vinted-fees-uk', label: 'Vinted fees guide' },
  { href: '/blog/depop-fees-uk', label: 'Depop fees guide' },
  { href: '/blog/ebay-fees-uk', label: 'eBay fees guide' },
];

export async function Footer() {
  const [t, locale] = await Promise.all([getTranslations('Footer'), getLocale()]);
  const year = new Date().getFullYear();
  // These pages are English only: other locales would link to non-canonical URLs.
  const showFees = locale === 'en';

  // bg-background keeps the page's column guides from striping the footer:
  // they stop at the footer's top rule.
  return (
    <footer className="relative border-t border-ink/10 bg-background font-display">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 lg:px-14">
        <div className={`grid grid-cols-2 gap-8 sm:grid-cols-4 ${showFees ? 'lg:grid-cols-5' : ''}`}>
          <div className={`col-span-2 ${showFees ? 'sm:col-span-4 lg:col-span-1' : 'sm:col-span-1'}`}>
            <Link
              href="/"
              className="text-[1.1875rem] font-semibold tracking-tight"
            >
              SaleLinx
            </Link>
            <p className="mt-3 max-w-xs text-[0.9375rem] text-muted">
              {t('tagline')}
            </p>
            {/* Monochrome on purpose: three brand colours would be the
                loudest thing in the footer. */}
            <ul className="mt-5 flex items-center gap-2">
              {SOCIALS.map((s) => (
                <li key={s.name}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.name}
                    className="grid size-10 place-items-center rounded-xl text-ink ring-1 ring-inset ring-ink/15 transition-colors hover:bg-ink/5"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d={s.path} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[0.9375rem] font-semibold text-ink">{t('sectionProduct')}</h3>
            <ul className="mt-4 space-y-2.5 text-[0.9375rem]">
              <li>
                <Link href="/features" className={linkClass}>
                  {t('linkFeatures')}
                </Link>
              </li>
              <li>
                <Link href="/pricing" className={linkClass}>
                  {t('linkPricing')}
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className={linkClass}>
                  {t('linkRoadmap')}
                </Link>
              </li>
              <li>
                <Link href="/affiliates" className={linkClass}>
                  {t('linkAffiliates')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[0.9375rem] font-semibold text-ink">{t('sectionResources')}</h3>
            <ul className="mt-4 space-y-2.5 text-[0.9375rem]">
              <li>
                <Link href="/help" className={linkClass}>
                  {t('linkHelp')}
                </Link>
              </li>
              <li>
                <Link href="/docs" className={linkClass}>
                  {t('linkDocs')}
                </Link>
              </li>
              <li>
                <Link href="/help/faq" className={linkClass}>
                  {t('linkFaq')}
                </Link>
              </li>
              <li>
                <Link href="/blog" className={linkClass}>
                  {t('linkBlog')}
                </Link>
              </li>
              <li>
                <Link href="/tools" className={linkClass}>
                  {t('linkTools')}
                </Link>
              </li>
              <li>
                <Link href="/docs/changelog" className={linkClass}>
                  {t('linkChangelog')}
                </Link>
              </li>
              <li>
                <Link href="/docs/status" className={linkClass}>
                  {t('linkStatus')}
                </Link>
              </li>
            </ul>
          </div>

          {showFees && (
            <div>
              <h3 className="text-[0.9375rem] font-semibold text-ink">Fees and tax</h3>
              <ul className="mt-4 space-y-2.5 text-[0.9375rem]">
                {FEE_LINKS.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className={linkClass}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-[0.9375rem] font-semibold text-ink">{t('sectionLegal')}</h3>
            <ul className="mt-4 space-y-2.5 text-[0.9375rem]">
              <li>
                <Link href="/legal/privacy" className={linkClass}>
                  {t('linkPrivacy')}
                </Link>
              </li>
              <li>
                <Link href="/legal/terms" className={linkClass}>
                  {t('linkTerms')}
                </Link>
              </li>
              <li>
                <Link href="/legal/dpa" className={linkClass}>
                  {t('linkDpa')}
                </Link>
              </li>
              <li>
                <Link href="/legal/referral-terms" className={linkClass}>
                  {t('linkReferralTerms')}
                </Link>
              </li>
              <li>
                <CookieSettingsButton />
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-ink/10 pt-8">
          <h3 className="text-[0.9375rem] font-semibold text-ink">{t('sectionTools')}</h3>
          <ul className="mt-4 columns-1 gap-8 text-[0.9375rem] sm:columns-2 lg:columns-4">
            {LANDING_PAGES.map((english) => {
              // French or German where the page is translated.
              const page = getLandingPage(english.slug, locale) ?? english;
              return (
                <li key={page.slug} className="mb-2.5 break-inside-avoid">
                  <Link href={`/features/${page.slug}`} className={linkClass}>
                    {page.footerLabel ?? page.navLabel}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-10 border-t border-ink/10 pt-6 text-sm text-muted">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{t('copyright', { year })}</span>
            <span>{t('builtFor')}</span>
          </div>
          <p className="mt-3">{t('companyInfo')}</p>
        </div>
      </div>
    </footer>
  );
}
