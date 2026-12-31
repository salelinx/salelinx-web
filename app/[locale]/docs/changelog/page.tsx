import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Breadcrumbs } from '@/components/docs/Breadcrumbs';
import {
  formatChangelogDate,
  listChangelog,
  TRANSLATED_CHANGELOG_LOCALES,
} from '@/lib/docs/changelog';
import type { Locale } from '@/lib/i18n/locales';
import { pageMetadata } from '@/lib/site';

const LABEL = 'text-sm font-medium';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Docs.changelog' });
  return pageMetadata({
    locale,
    path: '/docs/changelog',
    title: t('metaTitle'),
    description: t('metaDescription'),
    contentLocales: TRANSLATED_CHANGELOG_LOCALES,
  });
}

export default async function ChangelogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations('Docs');
  const entries = listChangelog(locale as Locale);

  return (
    <main className="home-page mx-auto w-full max-w-3xl px-6 py-12 text-ink">
      <Breadcrumbs
        trail={[
          { label: t('breadcrumbDocs'), href: '/docs' },
          { label: t('changelog.breadcrumb') },
        ]}
      />
      <header className="mt-8">
        <span className={`${LABEL} text-muted`}>{t('changelog.eyebrow')}</span>
        <h1 className="mt-1 text-3xl font-[650] tracking-[-0.025em] rtl:tracking-normal sm:text-4xl">
          {t('changelog.title')}
        </h1>
        <p className="mt-3 text-muted">
          {t('changelog.body')}
        </p>
      </header>

      <div className="mt-12 space-y-16">
        {entries.map(({ metadata, default: Body }) => (
          <section
            key={metadata.date}
            id={metadata.date}
            className="scroll-mt-16 border-t border-ink/10 pt-10"
          >
            <span className={`${LABEL} text-muted`}>
              {formatChangelogDate(metadata.date, locale as Locale)}
            </span>
            <div className="mt-2">
              <Body
                components={{
                  h1: ({ children }) => (
                    <h2 className="mt-2 mb-6 text-3xl font-[650] tracking-[-0.025em] rtl:tracking-normal sm:text-4xl">{children}</h2>
                  ),
                  h2: ({ children }) => (
                    <h3 className="mt-10 mb-4 text-xl font-[650] tracking-[-0.025em] rtl:tracking-normal sm:text-2xl">{children}</h3>
                  ),
                }}
              />
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
