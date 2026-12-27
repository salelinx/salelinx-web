import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('NotFound');
  return {
    title: t('metaTitle'),
    robots: { index: false, follow: false },
  };
}

// Renders inside the [locale] layout (Header/Footer, marketing theme) for any
// notFound() thrown in the locale tree. Unknown URLs reach it through the
// [...rest] catch-all route, so this covers arbitrary bad links too.
export default function NotFound() {
  const t = useTranslations('NotFound');

  return (
    <main className="home-page mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-20 text-center text-ink">
      <p className="text-sm font-medium text-muted">404</p>
      <h1 className="mt-3 text-3xl font-[650] tracking-[-0.025em] rtl:tracking-normal">
        {t('title')}
      </h1>
      <p className="mt-4 text-sm text-muted">
        {t('body')}
      </p>

      <Link
        href="/"
        className="mt-8 flex h-12 w-full items-center justify-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
      >
        {t('goHome')}
      </Link>

      <div className="mt-6 text-sm">
        <Link href="/help" className="underline">
          {t('getHelp')}
        </Link>
      </div>
    </main>
  );
}
