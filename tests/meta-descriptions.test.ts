import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '..');
const MAX = 160;
const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf8');

const found: [string, string][] = [];
for (const file of readdirSync(path.join(ROOT, 'messages'))) {
  JSON.parse(read(`messages/${file}`), (key, value) => {
    if (key === 'metaDescription') found.push([file, value]);
    return value;
  });
}
const sources = [
  'lib/landing/pages.ts',
  'lib/landing/pages.fr.ts',
  'lib/landing/pages.de.ts',
  'lib/tools/pages.tsx',
  'app/[locale]/tools/page.tsx',
  'app/[locale]/affiliates/page.tsx',
  ...readdirSync(path.join(ROOT, 'content/docs'), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => `content/docs/${file}`),
];
for (const file of sources) {
  const matches = [...read(file).matchAll(/\b(?:metaD|d)escription:\s*(['"`])(.*)\1,\n/g)];
  if (matches.length === 0) throw new Error(`${file}: no description found`);
  for (const match of matches) found.push([file, match[2].replaceAll('\\', '').replace(/\$\{\w+\}/g, '00')]);
}

describe('meta descriptions', () => {
  it(`fit in ${MAX} characters`, () => {
    expect(found.filter(([, text]) => text.length > MAX)).toEqual([]);
  });
});
