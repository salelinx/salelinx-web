import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/Icon';
import { ToolScreen } from '@/components/features/ToolScreen';
import { FinalCta } from '@/components/home/FinalCta';
import { HeroActions } from '@/components/home/Hero';
import { CONTAINER, SectionHeading } from '@/components/home/SectionHeading';
import { GROUPS, TOOLS } from '@/components/home/ToolWall';
import { pageMetadata } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Features' });
  return pageMetadata({
    locale,
    path: '/features',
    title: t('metaTitle'),
    description: t('metaDescription'),
  });
}

const BLOCKS = ['bg-depop', 'bg-vinted', 'bg-ebay', 'bg-ink'];
const CARD = 'rounded-3xl bg-cream transition-colors hover:bg-white sm:rounded-[30px]';
const NAME = 'font-[650] tracking-[-0.02em] rtl:tracking-normal';

export default async function FeaturesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tWall] = await Promise.all([getTranslations('Features'), getTranslations('Home.toolWall')]);
  const name = (tool: keyof typeof TOOLS) => t(`${TOOLS[tool].name}.name`);

  return (
    <main className="home-page flex flex-1 flex-col text-ink">
      <section className={`${CONTAINER} pt-8 text-center sm:pt-14`}>
        <h1 className="mx-auto max-w-5xl text-balance text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] sm:text-[3.5rem] lg:text-[4.25rem] rtl:tracking-normal">
          {t('hero.title')}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-balance text-[1.0625rem] leading-normal text-muted sm:text-xl">
          {tWall.rich('body', { depop: (shop) => shop, vinted: (shop) => shop, ebay: (shop) => shop })}
        </p>
        <HeroActions locale={locale} />
      </section>

      {GROUPS.map(({ id, tools: [lead, ...rest] }, i) => (
        <section key={id} className={`${CONTAINER} pt-14 sm:pt-20`}>
          <SectionHeading title={tWall(`groups.${id}`)} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href={TOOLS[lead].href}
              className={`${CARD} grid overflow-hidden sm:col-span-2 lg:col-span-4 lg:grid-cols-5`}
            >
              <div className={`flex flex-col items-start justify-center p-6 sm:p-10 lg:col-span-2 ${i % 2 ? 'lg:order-last' : ''}`}>
                <span className="grid size-11 place-items-center rounded-full bg-ink text-white">
                  <Icon name={TOOLS[lead].icon} className="size-5" />
                </span>
                <h3 className={`${NAME} mt-5 text-[2rem] leading-tight sm:text-[2.5rem]`}>{name(lead)}</h3>
                <p className="mt-2 max-w-sm text-pretty text-[1.0625rem] leading-normal text-muted sm:text-xl">
                  {tWall(`tools.${lead}`)}
                </p>
                <span className="mt-6 inline-flex h-11 items-center rounded-xl bg-ink px-4 font-medium text-white">
                  {t('learnMore')}
                </span>
              </div>
              <div className={`p-4 sm:p-8 lg:col-span-3 ${BLOCKS[i]}`}>
                <div className="relative aspect-[1000/625]">
                  <ToolScreen tool={lead} />
                </div>
              </div>
            </Link>
            {rest.map((tool) => (
              <Link key={tool} href={TOOLS[tool].href} className={`${CARD} p-6 sm:p-7`}>
                <span className="grid size-11 place-items-center rounded-full bg-ink text-white">
                  <Icon name={TOOLS[tool].icon} className="size-5" />
                </span>
                <h3 className={`${NAME} mt-5 text-[1.375rem]`}>{name(tool)}</h3>
                <p className="mt-1.5 text-pretty leading-normal text-muted">{tWall(`tools.${tool}`)}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <FinalCta />
    </main>
  );
}
