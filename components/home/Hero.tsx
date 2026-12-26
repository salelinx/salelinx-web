import type { CSSProperties } from 'react';
import { getImageProps } from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { DeviceInstallButton, OtherInstallLogos } from '@/components/AppButtons';
import { AuthSwitch } from '@/components/AuthSwitch';
import { BrandWordmark } from '@/components/BrandWordmark';
import { YouTubeVideo } from '@/components/YouTubeVideo';
import { LaptopScreen } from './LaptopScreen';

const BUTTON =
  'inline-flex h-[clamp(2.75rem,7.5svh,3rem)] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-[0.9375rem] font-medium transition-colors max-sm:grow sm:h-[clamp(2.75rem,6.5svh,3.25rem)] sm:text-base';
const OUTLINE = `${BUTTON} text-ink ring-1 ring-inset ring-ink/15 hover:bg-ink/5`;

function DeviceLayer({
  name,
  className = '',
  style,
}: {
  name: string;
  className?: string;
  style?: CSSProperties;
}) {
  const shared = { alt: '', loading: 'eager', quality: 90, width: 3840 } as const;
  const { props: tall } = getImageProps({
    ...shared,
    src: `/home/tall-${name}.webp`,
    height: 2419,
    sizes: '125vw',
  });
  const { props: wide } = getImageProps({
    ...shared,
    src: `/home/wide-${name}.webp`,
    height: 1587,
    sizes: '(min-width: 1440px) 1174px, 82vw',
  });

  return (
    <picture>
      <source media="(min-width: 640px)" srcSet={wide.srcSet} sizes={wide.sizes} width={3840} height={1587} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps */}
      <img {...tall} className={`absolute inset-0 size-full ${className}`} style={style} />
    </picture>
  );
}

export async function Hero() {
  const t = await getTranslations('Home');

  return (
    <>
      <section className="mx-auto flex max-h-[max(100svh-4rem,30.5rem)] w-full max-w-[1440px] flex-col px-4 pb-4 pt-[min(2.5rem,3.5svh)] sm:px-6 sm:pb-[min(2.5rem,3svh)] md:max-h-[max(100svh-76px,30rem)] lg:px-14">
        <div className="shrink-0 text-center text-ink">
          <h1 className="text-balance text-[min(2.75rem,11.5vw)] font-[650] leading-[1.02] tracking-[-0.035em] sm:text-[min(3.75rem,9svh)] lg:text-[min(4.5rem,9svh)]">
            {t('heroTitle')}
          </h1>
          <p className="mx-auto mt-[min(1rem,1.8svh)] max-w-[760px] text-pretty text-[1.0625rem] leading-normal text-[#6b655c] sm:text-[min(1.25rem,2.8svh)]">
            {t('heroSubtitle')}
          </p>
          <div className="mt-[min(1.5rem,2.8svh)] flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <AuthSwitch
              signedIn={null}
              signedOut={
                <Link href="/auth/signup" className={`${BUTTON} bg-ink text-white hover:bg-ink/85`}>
                  {t('ctaGetStarted')}
                </Link>
              }
            />
            <DeviceInstallButton label={t('ctaAddToChrome')} className={OUTLINE} />
          </div>
          <div className="mt-[min(0.5rem,1svh)] flex items-center justify-center text-sm text-[#6b655c]">
            <span className="me-1">{t('alsoOn')}</span>
            <OtherInstallLogos
              chromeLabel={t('chromeOnComputer')}
              className="p-2 text-ink transition-opacity hover:opacity-70 [&_svg]:size-5"
            />
          </div>
          <p className="text-sm text-[#6b655c]">{t('ctaNote')}</p>
        </div>

        <div className="relative mt-[min(1rem,1.8svh)] flex h-[92vw] [container-type:size] min-h-0 shrink justify-center overflow-x-clip sm:mt-2 sm:h-[min(34vw,486px)]">
          <div
            dir="ltr"
            className="absolute inset-x-0 bottom-0 grid h-[70%] grid-cols-3 overflow-hidden rounded-3xl sm:h-[74.7%] sm:rounded-[30px]"
          >
            <div className="flex items-end justify-center bg-depop pb-[5cqh] [&_path]:fill-white">
              <BrandWordmark brand="depop" variant="wordmark" height="4.6cqh" />
            </div>
            <div className="flex items-end justify-center bg-vinted pb-[5cqh] [&_path]:fill-white">
              <BrandWordmark brand="vinted" variant="wordmark" height="5.7cqh" />
            </div>
            <div className="flex items-end justify-center bg-ebay pb-[5cqh] [&_path]:fill-ink">
              <BrandWordmark brand="ebay" variant="wordmark" height="5.9cqh" />
            </div>
          </div>
          <div className="hero-devices relative aspect-[2000/1260] h-[84%] shrink-0 sm:aspect-[3000/1240] sm:h-full">
            <DeviceLayer name="base" />
            <LaptopScreen />
            <DeviceLayer name="left" className="hero-phone" />
            <DeviceLayer name="right" className="hero-phone" style={{ animationDelay: '-2.6s' }} />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <YouTubeVideo
          id="9jv2Ppa6iNM"
          poster="/videos/hero-thumbnail.webp"
          label={t('videoLabel')}
          className="rounded-2xl ring-1 ring-black/10"
        />
      </section>
    </>
  );
}
