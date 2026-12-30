import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { AppStoreButton, GooglePlayButton } from '@/components/AppButtons';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { BUTTON } from '@/components/home/FinalCta';
import { ShopBlocks } from '@/components/home/ShopBlocks';
import { SOCIALS } from '@/components/home/SocialLinks';
import { pageMetadata } from '@/lib/site';

const ROW = `${BUTTON} w-full`;
const OUTLINE = `${ROW} bg-white ring-1 ring-inset ring-ink/10 hover:ring-ink/30`;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Footer' });
  return {
    ...pageMetadata({ locale, path: '/links', title: 'Links', description: t('tagline') }),
    robots: { index: false, follow: true },
  };
}

export default async function LinksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <main className="home-page flex items-center px-4 py-8 text-ink sm:py-14 lg:min-h-[calc(100svh-4.75rem)]">
      <div className="mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-cream text-center sm:rounded-[30px] lg:max-w-5xl lg:text-start">
        <div className="px-6 pb-8 pt-10 lg:grid lg:grid-cols-[2fr_3fr] lg:gap-x-14 lg:p-14">
          <div className="lg:self-end">
            <h1 className="text-[2.25rem] font-[650] leading-[1.03] tracking-[-0.035em] rtl:tracking-normal lg:text-[4.25rem]">SaleLinx</h1>
            <p className="mx-auto mt-2 max-w-xs text-balance text-muted lg:mx-0 lg:mt-4 lg:text-xl">{t('Footer.tagline')}</p>
          </div>

          <div className="mt-8 grid gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-3 lg:self-center">
            <AppStoreButton className={`${ROW} bg-ink text-white hover:bg-ink/85`} />
            <GooglePlayButton className={OUTLINE} />
            <InstallExtensionButton label={t('Header.addToChrome')} className={OUTLINE} />
            {(
              [
                ['/features', 'Header.navFeatures'],
                ['/pricing', 'Header.navPricing'],
                ['/blog', 'Header.navBlog'],
              ] as const
            ).map(([href, label]) => (
              <Link key={href} href={href} className={OUTLINE}>
                {t(label)}
              </Link>
            ))}
          </div>

          <ul className="mt-8 flex justify-center gap-3 lg:justify-start">
            {SOCIALS.map((s) => (
              <li key={s.name}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.name}
                  className="grid size-12 place-items-center rounded-xl bg-white ring-1 ring-inset ring-ink/10 hover:ring-ink/30"
                >
                  <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
                    <path d={s.path} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <ShopBlocks className="h-14 lg:h-24" cell="items-center" unit="clamp(4px, 0.4vw, 5.5px)" />
      </div>
    </main>
  );
}
