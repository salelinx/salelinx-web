import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/Icon';

export type Crumb = { label: string; href?: string };

export async function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  const t = await getTranslations('Docs');
  return (
    <nav
      aria-label={t('breadcrumbAria')}
      className="flex items-center gap-1.5 text-sm text-muted"
    >
      {trail.map((crumb, i) => {
        const isLast = i === trail.length - 1;
        return (
          <span key={`${crumb.label}-${i}`} className="inline-flex items-center gap-1.5">
            {crumb.href && !isLast ? (
              <Link
                href={crumb.href}
                className="hover:text-ink"
              >
                {crumb.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-ink' : ''}>
                {crumb.label}
              </span>
            )}
            {!isLast ? (
              <Icon name="arrow-right" className="h-3.5 w-3.5 text-ink/40" />
            ) : null}
          </span>
        );
      })}
    </nav>
  );
}
