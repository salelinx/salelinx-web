import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Reveal } from '@/components/Reveal';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { AuthSwitch } from '@/components/AuthSwitch';
import { CONTAINER } from './SectionHeading';
import { ShopBlocks } from './ShopBlocks';

export const BUTTON =
  'inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-base font-medium transition-colors max-sm:grow sm:h-[3.25rem]';
const OUTLINE = `${BUTTON} ring-1 ring-inset ring-white/25 hover:bg-white/10`;

export async function FinalCta({ title, body }: { title?: string; body?: string } = {}) {
  const t = await getTranslations('Home.finalCta');

  return (
    <section className={`${CONTAINER} py-14 sm:py-20`}>
      <Reveal className="overflow-hidden rounded-3xl bg-ink text-center text-white sm:rounded-[30px]">
        <div className="px-5 py-14 sm:px-10 sm:py-20">
          <h2 className="mx-auto max-w-4xl text-balance text-[2.25rem] font-[650] leading-[1.04] tracking-[-0.03em] sm:text-[3.25rem] lg:text-[4rem] rtl:tracking-normal">
            {title ?? t('title')}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-balance text-[1.0625rem] leading-normal text-white/75 sm:text-xl">
            {body ?? t('body')}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <AuthSwitch
              signedIn={null}
              signedOut={
                <Link href="/auth/signup" className={`${BUTTON} bg-white text-ink hover:bg-white/90`}>
                  {t('primary')}
                </Link>
              }
            />
            <Link href="/pricing" className={OUTLINE}>
              {t('secondary')}
            </Link>
            <InstallExtensionButton label={t('tertiary')} className={OUTLINE} />
          </div>
        </div>
        <ShopBlocks className="h-20 sm:h-28" cell="items-center" unit="clamp(3.5px, 0.4vw, 5.5px)" />
      </Reveal>
    </section>
  );
}
