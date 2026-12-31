import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/Icon';
import { GUIDE_GROUPS } from '@/lib/docs/categories';
import { listAllArticles } from '@/lib/docs/getArticle';
import type { Locale } from '@/lib/i18n/locales';

export async function DocsSidebar({ activeSlug }: { activeSlug: string }) {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const articles = listAllArticles(locale as Locale).map((m) => m.metadata);

  return (
    <aside
      className="w-full shrink-0 border-t border-ink/10 pt-10 lg:order-first lg:w-64 lg:border-0 lg:pt-0"
      aria-label={t('Docs.sidebarAria')}
    >
      <nav className="flex flex-col gap-7 text-sm">
        {GUIDE_GROUPS.map((group) => (
          <div key={group.id}>
            <p className="font-[650]">{t(group.title)}</p>
            <ul className="mt-2">
              {articles
                .filter((a) => a.slug in group.guides)
                .map((a) => {
                  const isActive = activeSlug === a.slug;
                  return (
                    <li key={a.slug}>
                      <Link
                        href={`/docs/${a.category}/${a.slug}`}
                        aria-current={isActive ? 'page' : undefined}
                        className={`-mx-3 flex items-center gap-2.5 rounded-xl px-3 py-1.5 leading-snug transition-colors ${
                          isActive
                            ? 'bg-cream font-medium text-ink'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        <Icon
                          name={group.guides[a.slug].icon}
                          className="size-4 shrink-0"
                        />
                        {a.title}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
