import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/Icon';
import type { DocCategory } from '@/lib/docs/types';

export async function CategoryCard({
  category,
  articleCount,
}: {
  category: DocCategory;
  articleCount?: number;
}) {
  const t = await getTranslations('Docs');
  return (
    <Link
      href={`/docs/${category.slug}`}
      className="group flex h-full flex-col rounded-3xl bg-cream p-6 transition-colors hover:bg-white"
    >
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink/[0.06] text-ink/80">
          <Icon name={category.icon} />
        </span>
        {typeof articleCount === 'number' ? (
          <span className="text-sm text-muted">
            {t(articleCount === 1 ? 'articleCountOne' : 'articleCountOther', {
              count: articleCount,
            })}
          </span>
        ) : null}
      </div>
      <h3 className="mt-5 text-lg font-[650] tracking-[-0.025em] rtl:tracking-normal">
        {t(`category.${category.slug}.title`)}
      </h3>
      <p className="mt-2 text-sm text-muted">
        {t(`category.${category.slug}.blurb`)}
      </p>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm text-ink/80 group-hover:text-ink">
        {t('categoryCardBrowse')}
        <Icon name="arrow-right" className="h-4 w-4" />
      </span>
    </Link>
  );
}
