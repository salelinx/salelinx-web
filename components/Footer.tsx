import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { CookieSettingsButton } from '@/components/CookieConsent';
import { SOCIALS } from '@/components/home/SocialLinks';
import { LANDING_PAGES, getLandingPage } from '@/lib/landing/pages';
import { TOOL_PAGES } from '@/lib/tools/pages';

const MONO =
  'font-mono text-[0.68rem] uppercase tracking-[0.12em] text-zinc-600 dark:text-zinc-400';

const linkClass =
  'text-zinc-600 transition hover:text-black dark:text-zinc-400 dark:hover:text-white';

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
    <footer className="relative border-t border-black/10 bg-background dark:border-white/10">
      <div className="mx-auto w-full max-w-7xl px-6 py-12">
        <div className={`grid grid-cols-2 gap-8 sm:grid-cols-4 ${showFees ? 'lg:grid-cols-5' : ''}`}>
          <div className={`col-span-2 ${showFees ? 'sm:col-span-4 lg:col-span-1' : 'sm:col-span-1'}`}>
            <Link
              href="/"
              className="text-base font-semibold tracking-tight"
            >
              SaleLinx
            </Link>
            <p className="mt-3 max-w-xs text-sm text-zinc-600 dark:text-zinc-400">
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
                    className="grid h-9 w-9 place-items-center rounded-full border border-black/10 text-zinc-600 transition hover:border-black/20 hover:text-black dark:border-white/15 dark:text-zinc-400 dark:hover:border-white/25 dark:hover:text-white"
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
            <h3 className={MONO}>{t('sectionProduct')}</h3>
            <ul className="mt-3 space-y-2 text-sm">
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
              {LANDING_PAGES.map(({ slug, navLabel }) => (
                <li key={slug}>
                  <Link href={`/features/${slug}`} className={linkClass}>
                    {/* French or German where the page is translated. */}
                    {getLandingPage(slug, locale)?.navLabel ?? navLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={MONO}>{t('sectionResources')}</h3>
            <ul className="mt-3 space-y-2 text-sm">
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
              <h3 className={MONO}>Fees and tax</h3>
              <ul className="mt-3 space-y-2 text-sm">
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
            <h3 className={MONO}>{t('sectionLegal')}</h3>
            <ul className="mt-3 space-y-2 text-sm">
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

        <div className="mt-10 border-t border-black/5 pt-6 text-xs text-zinc-600 dark:border-white/5 dark:text-zinc-400">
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
