import type { CSSProperties } from 'react';
import { getImageProps } from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { DeviceInstallButton, OtherInstallLogos } from '@/components/AppButtons';
import { AuthSwitch } from '@/components/AuthSwitch';
import { YouTubeVideo } from '@/components/YouTubeVideo';
import { BUTTON as PAGE_BUTTON } from './FinalCta';
import { LaptopScreen } from './LaptopScreen';
import { CONTAINER, SectionHeading } from './SectionHeading';
import { ShopBlocks } from './ShopBlocks';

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

const OUT_LEFT = 'sm:translate-x-[calc(34.3%-33.33cqw)]';
const OUT_RIGHT = 'sm:translate-x-[calc(33.33cqw-34.3%)]';

// Separate from the base image so each shadow moves with its phone.
function PhoneShadow({ side, className }: { side: 'left' | 'right'; className: string }) {
  const { props } = getImageProps({
    alt: '',
    src: `/home/wide-${side}-shadow.webp`,
    width: 3840,
    height: 1587,
    quality: 90,
    sizes: '(min-width: 1440px) 1174px, 82vw',
  });
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- both come from getImageProps
  return <img {...props} className={`absolute inset-0 hidden size-full sm:block ${className}`} />;
}

export function AlsoOn({ label, chromeLabel, className }: { label: string; chromeLabel: string; className: string }) {
  return (
    <div className={`flex items-center justify-center text-sm text-muted ${className}`}>
      <span className="me-1">{label}</span>
      <OtherInstallLogos
        chromeLabel={chromeLabel}
        className="grid size-8 place-items-center text-ink transition-opacity hover:opacity-70"
      />
    </div>
  );
}

export async function HeroActions({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Home' });
  return (
    <>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <AuthSwitch
          signedIn={null}
          signedOut={
            <Link href="/auth/signup" className={`${PAGE_BUTTON} bg-ink text-white hover:bg-ink/85`}>
              {t('ctaGetStarted')}
            </Link>
          }
        />
        <DeviceInstallButton
          label={t('ctaAddToChrome')}
          className={`${PAGE_BUTTON} ring-1 ring-inset ring-ink/15 hover:bg-ink/5`}
        />
      </div>
      <AlsoOn label={t('alsoOn')} chromeLabel={t('chromeOnComputer')} className="mt-2" />
    </>
  );
}

export async function Hero() {
  const t = await getTranslations('Home');

  return (
    <>
      <section className="mx-auto flex max-h-[max(100svh-4rem,30.5rem)] w-full max-w-[1440px] flex-col px-4 pb-4 pt-[min(2.5rem,3.5svh)] sm:px-6 sm:pb-[min(2.5rem,3svh)] md:max-h-[max(100svh-76px,30rem)] lg:px-14">
        <div className="shrink-0 text-center text-ink">
          <h1 className="text-balance text-[min(2.75rem,11.5vw)] font-[650] leading-[1.02] tracking-[-0.035em] rtl:tracking-normal sm:text-[min(3.75rem,9svh)] lg:text-[min(4.5rem,9svh)]">
            {t('heroTitle')}
          </h1>
          <p className="mx-auto mt-[min(1rem,1.8svh)] max-w-[760px] text-pretty text-[1.0625rem] leading-normal text-muted sm:text-[min(1.25rem,2.8svh)]">
            {t('heroSubtitle')
              .split(/\b(Depop|Vinted|eBay)\b/)
              .map((part, i) =>
                i % 2 ? (
                  <span key={i} className="font-semibold text-ink">
                    {part}
                  </span>
                ) : (
                  part
                ),
              )}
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
          <AlsoOn label={t('alsoOn')} chromeLabel={t('chromeOnComputer')} className="mt-[min(0.5rem,1svh)]" />
        </div>

        <div className="relative mt-[min(1rem,1.8svh)] flex h-[92vw] [container-type:size] min-h-0 shrink justify-center overflow-x-clip sm:mt-2 sm:h-[min(34vw,486px)]">
          <ShopBlocks
            className="absolute inset-x-0 bottom-0 h-[70%] overflow-hidden rounded-3xl sm:h-[74.7%] sm:rounded-[30px]"
            cell="items-end pb-[5cqh]"
            unit="1cqh"
          />
          <div className="hero-devices relative aspect-[2000/1260] h-[84%] shrink-0 sm:aspect-[3000/1240] sm:h-full">
            <PhoneShadow side="left" className={OUT_LEFT} />
            <PhoneShadow side="right" className={OUT_RIGHT} />
            <div className="absolute inset-0 sm:origin-[50%_70%] sm:scale-[1.03]">
              <DeviceLayer name="base" />
              <LaptopScreen />
            </div>
            <DeviceLayer name="left" className={`hero-phone ${OUT_LEFT}`} />
            <DeviceLayer name="right" className={`hero-phone ${OUT_RIGHT}`} style={{ animationDelay: '-2.6s' }} />
          </div>
        </div>
      </section>

      <section>
        <div className={`${CONTAINER} pt-14 sm:pt-20`}>
          <SectionHeading title={t('video.title')} body={t('video.body')} />
        </div>
        <div className="bg-linear-to-b from-transparent from-50% to-ink to-50%">
          <div className={CONTAINER}>
            <YouTubeVideo
              id="9jv2Ppa6iNM"
              poster="/videos/hero-thumbnail.webp"
              label={t('video.question')}
              className="mx-auto max-w-[1120px] rounded-3xl sm:rounded-[30px]"
            >
              <span className="absolute inset-y-0 left-[6.2cqw] flex w-[36cqw] items-center break-keep text-left text-[6.8cqw] font-[650] leading-none tracking-[-0.04em] text-ink rtl:tracking-normal">
                {t('video.question')}
              </span>
              <span className="absolute bottom-3 right-3 rounded-md bg-ink px-1.5 py-0.5 text-xs font-medium text-white sm:bottom-6 sm:right-6 sm:px-2 sm:py-1 sm:text-base">
                4:44
              </span>
            </YouTubeVideo>
          </div>
        </div>
      </section>
    </>
  );
}
