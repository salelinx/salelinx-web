import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOG_COPY } from '@/lib/blog/copy';
import { FAQ_HEADINGS, headingId, parseFaq, parseHeadings } from '@/lib/blog/faq';
import { TOPICS, relatedSlugs } from '@/lib/blog/topics';

// Static checks over content/blog/. The MDX modules themselves cannot load
// under plain vitest (no MDX loader), so this reads the sources as text, the
// same way scripts/build-docs-index.mjs parses docs metadata.

const ROOT = path.resolve(__dirname, '..');
const BLOG_DIR = path.join(ROOT, 'content', 'blog', 'en');
// content/blog/en plus the French and German trees (their own guides).
const LOCALES = ['en', 'fr', 'de'] as const;
const MANIFEST = readFileSync(path.join(ROOT, 'lib', 'blog', 'posts.ts'), 'utf8');
const CATEGORIES = ['guides'];
const WORDS_PER_MINUTE = 220;

const files = readdirSync(BLOG_DIR).filter((f) => f.endsWith('.mdx'));
const filesIn = (locale: string) => {
  const dir = path.join(ROOT, 'content', 'blog', locale);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mdx')) : [];
};

function parse(source: string) {
  const match = source.match(/export\s+const\s+metadata\s*=\s*(\{[\s\S]*?\n\});/);
  if (!match) throw new Error('no `export const metadata = {...};` block');
  const block = match[1];
  const pick = (key: string) => {
    const m = block.match(new RegExp(`\\b${key}\\s*:\\s*(?:'([^']*)'|"([^"]*)"|(\\d+))`));
    return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
  };
  return {
    meta: {
      title: pick('title'),
      description: pick('description'),
      slug: pick('slug'),
      category: pick('category'),
      published: pick('published'),
      updated: pick('updated'),
      readingMinutes: Number(pick('readingMinutes')),
    },
    body: source.slice((match.index ?? 0) + match[0].length),
  };
}

function readingMinutes(body: string, locale: string): number {
  const text = body
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  // English keeps its original ASCII word pattern so no existing post's
  // stated time moves; French and German words start with accented letters.
  const words =
    (locale === 'en'
      ? text.match(/[A-Za-z0-9£%][\w'£%.,-]*/g)
      : text.match(/[\p{L}0-9€%][\p{L}\p{N}'’€%.,-]*/gu)) ?? [];
  return Math.max(1, Math.round(words.length / WORDS_PER_MINUTE));
}

describe('blog posts', () => {
  it('has at least one post', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('only links feature pages to guides that exist', () => {
    const landing = readFileSync(path.join(ROOT, 'lib', 'landing', 'pages.ts'), 'utf8');
    const slugs = [...landing.matchAll(/guides: \[([^\]]*)\]/g)].flatMap((m) =>
      [...m[1].matchAll(/'([^']+)'/g)].map((s) => s[1]),
    );
    expect(slugs.length).toBeGreaterThan(0);
    for (const slug of slugs) expect(files).toContain(`${slug}.mdx`);
  });

  it('puts every English guide in exactly one topic, with two others to suggest', () => {
    const slugs = files.map((f) => f.replace(/\.mdx$/, ''));
    expect(TOPICS.flat().sort()).toEqual(slugs.sort());
    for (const slug of slugs) {
      const related = relatedSlugs(slug);
      expect(related.length).toBeGreaterThanOrEqual(2);
      expect(related).not.toContain(slug);
    }
  });

  for (const locale of LOCALES) for (const file of filesIn(locale)) {
    describe(`${locale}/${file}`, () => {
      const source = readFileSync(path.join(ROOT, 'content', 'blog', locale, file), 'utf8');
      const { meta, body } = parse(source);

      it('is registered in lib/blog/posts.ts', () => {
        expect(MANIFEST).toContain(`@/content/blog/${locale}/${file}`);
      });

      it('has complete metadata', () => {
        expect(meta.slug).toBe(file.replace(/\.mdx$/, ''));
        expect(CATEGORIES).toContain(meta.category);
        expect(meta.title?.length ?? 0).toBeGreaterThan(10);
        // Longer titles get cut off in search results.
        expect(meta.title!.length).toBeLessThanOrEqual(65);
        expect(meta.description?.length ?? 0).toBeGreaterThanOrEqual(70);
        expect(meta.description!.length).toBeLessThanOrEqual(160);
        expect(meta.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(meta.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(meta.updated! >= meta.published!).toBe(true);
        expect(source).toMatch(/\n  author: '(lewis|matt)',\n/);
      });

      it('has a Questions section that parses to plain-text FAQPage answers', () => {
        const faq = parseFaq(source, FAQ_HEADINGS[locale]);
        expect(faq.length).toBeGreaterThan(0);
        for (const { question, answer } of faq) {
          expect(question).toMatch(/\?$/);
          expect(answer).not.toMatch(/[<>]|\]\(|&[a-z]+;/);
        }
      });

      it('has one short answer box for the contents list to follow, and linkable headings', () => {
        expect(body.split(`title="${BLOG_COPY[locale].shortAnswer}"`)).toHaveLength(2);
        const ids = parseHeadings(body).map(headingId);
        expect(new Set(ids).size).toBe(ids.length);
        expect(body).not.toMatch(/^## .*[<\[*`]/m);
      });

      it('states a reading time that matches the body', () => {
        expect(meta.readingMinutes).toBe(readingMinutes(body, locale));
      });

      it('has no em or en dashes', () => {
        // House style (CLAUDE.md "Writing style"), entities included.
        expect(source).not.toMatch(/[–—]|&mdash;|&ndash;/);
      });

      it('has a cover for the index card and a hero photo', () => {
        expect(existsSync(path.join(ROOT, 'public', 'blog', 'covers', file.replace(/\.mdx$/, '.svg')))).toBe(true);
        expect(existsSync(path.join(ROOT, 'public', 'blog', 'photos', file.replace(/\.mdx$/, '.jpg')))).toBe(true);
      });

      it('shows SaleLinx with a panel screenshot that exists', () => {
        const match = source.match(/<SaleLinxHelps shot="([a-z]+)"(?: lang="([a-z]+)")?>/);
        expect(existsSync(path.join(ROOT, 'public', 'blog', 'panel', `${match?.[1]}.webp`))).toBe(true);
        // French and German posts must say so, or the panel renders in English.
        expect(match?.[2]).toBe(locale === 'en' ? undefined : locale);
      });

      it('leaves the h1 to the page', () => {
        // The post page renders metadata.title as the h1.
        expect(body).not.toMatch(/^# /m);
      });
    });
  }
});
