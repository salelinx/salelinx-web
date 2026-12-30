import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GUIDE_GROUPS, GUIDE_ORDER } from '../lib/docs/categories';

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'content/docs');
const LOCALES = readdirSync(DOCS);
const slugs = (locale: string) =>
  readdirSync(path.join(DOCS, locale), { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => path.basename(f, '.mdx'))
    .sort();

describe('docs guides', () => {
  it.each(LOCALES)('lists every %s guide exactly once', (locale) => {
    expect([...GUIDE_ORDER].sort()).toEqual(slugs(locale));
  });

  it.each(readdirSync(path.join(ROOT, 'messages')))('has every title and blurb in %s', (file) => {
    const messages = JSON.parse(readFileSync(path.join(ROOT, 'messages', file), 'utf8'));
    const keys = GUIDE_GROUPS.flatMap((g) => [g.title, ...Object.values(g.guides).map((x) => x.blurb)]);
    const missing = keys.filter(
      (key) => typeof key.split('.').reduce((o, k) => o?.[k], messages) !== 'string',
    );
    expect(missing).toEqual([]);
  });
});
