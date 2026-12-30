'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/Icon';
import type { FAQGroup } from '@/lib/faq';

function matches(
  query: string,
  fields: Array<string | string[] | undefined>,
): boolean {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return true;
  for (const f of fields) {
    if (!f) continue;
    const text = (Array.isArray(f) ? f.join(' ') : f).toLowerCase();
    if (text.includes(q)) return true;
  }
  return false;
}

export function FAQList({ groups }: { groups: FAQGroup[] }) {
  const t = useTranslations('Faq.search');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const filteredGroups = useMemo(() => {
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((item) =>
          matches(query, [item.q, item.keywords, g.title]),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, query]);

  const empty = query.trim().length >= 2 && filteredGroups.length === 0;

  return (
    <div>
      <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 ring-1 ring-inset ring-ink/15">
        <Icon
          name="search"
          className="h-5 w-5 shrink-0 text-ink/40"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('placeholder')}
          className="flex-1 bg-transparent text-base outline-none placeholder:text-ink/40"
          aria-label={t('aria')}
        />
      </div>

      {empty ? (
        <p className="mt-10 text-center text-sm text-muted">
          {t('noResults', { query })}
        </p>
      ) : (
        <div className="mt-10 space-y-14">
          {filteredGroups.map((group) => (
            <section key={group.slug} id={group.slug}>
              <div>
                <h2 className="text-2xl font-[650] tracking-[-0.025em] rtl:tracking-normal">
                  {group.title}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {group.blurb}
                </p>
              </div>
              <ul className="mt-6 flex flex-col gap-2">
                {group.items.map((item) => {
                  const isOpen = openId === item.id;
                  return (
                    <li key={item.id} className="overflow-hidden rounded-2xl bg-cream">
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                        aria-controls={`faq-a-${item.id}`}
                        className="flex w-full items-center justify-between gap-6 px-5 py-4 text-start transition-colors hover:bg-white"
                      >
                        <span
                          className="font-medium"
                          dangerouslySetInnerHTML={{ __html: item.q }}
                        />
                        <span
                          className={`shrink-0 text-2xl font-normal leading-none transition-transform ${
                            isOpen ? 'rotate-45' : ''
                          }`}
                          aria-hidden
                        >
                          +
                        </span>
                      </button>
                      {/* Every answer is in the HTML, closed ones hidden.
                          Rendering only the open one left the page's answers
                          out of what search and AI crawlers read (they do
                          not click), and out of step with the FAQPage
                          JSON-LD, which lists them all. */}
                      <div
                        id={`faq-a-${item.id}`}
                        hidden={!isOpen}
                        className="px-5 pt-1 pb-5 text-sm leading-relaxed text-ink/80"
                      >
                        {item.a}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
