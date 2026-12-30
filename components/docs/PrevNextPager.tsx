import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/Icon';
import type { ArticleMetadata } from '@/lib/docs/types';

export async function PrevNextPager({
  prev,
  next,
}: {
  prev?: ArticleMetadata;
  next?: ArticleMetadata;
}) {
  if (!prev && !next) return null;
  const t = await getTranslations('Docs.prevNext');
  const LABEL = 'text-sm font-medium';

  return (
    <nav className="mt-16 grid grid-cols-1 gap-3 border-t border-ink/10 pt-10 sm:grid-cols-2">
      {prev ? (
        <Link
          href={`/docs/${prev.category}/${prev.slug}`}
          className="group flex flex-col rounded-3xl bg-cream p-5 transition-colors hover:bg-white"
        >
          <span className={`${LABEL} text-muted`}>{t('previous')}</span>
          <span className="mt-2 flex items-center gap-2 font-medium">
            <Icon name="arrow-right" className="h-4 w-4 rotate-180" />
            {prev.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          href={`/docs/${next.category}/${next.slug}`}
          className="group flex flex-col rounded-3xl bg-cream p-5 text-end transition-colors hover:bg-white sm:col-start-2"
        >
          <span className={`${LABEL} text-muted`}>{t('next')}</span>
          <span className="mt-2 flex items-center justify-end gap-2 font-medium">
            {next.title}
            <Icon name="arrow-right" className="h-4 w-4" />
          </span>
        </Link>
      ) : null}
    </nav>
  );
}
