// Guards against a compiler bug in the SWC that Next 16.2 bundles: a JSX text
// run that follows a tag or {expression}, starts with a space, wraps onto the
// next line and contains an HTML entity (&rsquo;, &middot;, ...) loses that
// leading space. "<strong>Link</strong> for the account you&rsquo;re" plus a
// line break rendered as "Linkfor the account". The same text without the
// entity, or on one line, is fine, which is why nobody saw it in review.
//
// It shipped in the FAQ, every blog byline ("29 October 2026· Facts
// checked") and a calculator page. The fix is the {' '} the repo already uses
// elsewhere: put it where the space was. Drop this test once Next ships a
// fixed SWC and the build output keeps the space without it.

import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = path.resolve(__dirname, '..');
const DIRS = ['app', 'components', 'lib', 'content'];
const ENTITY = /&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/i;

function tsxFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(p);
    return p.endsWith('.tsx') ? [p] : [];
  });
}

function affectedRuns(file: string): string[] {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hits: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      const text = node.getFullText();
      const parent = node.parent as ts.JsxElement | ts.JsxFragment;
      const index = Array.from(parent.children ?? []).indexOf(node);
      const firstLine = text.split('\n')[0];
      if (index > 0 && text.includes('\n') && /^[ \t]+\S/.test(firstLine) && ENTITY.test(text)) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getFullStart());
        hits.push(`${path.relative(ROOT, file)}:${line + 1} "${firstLine.trim()}"`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hits;
}

describe('JSX text spacing', () => {
  it('has no wrapped text run with an entity that starts with a bare space', () => {
    const hits = DIRS.filter((d) => fs.existsSync(path.join(ROOT, d)))
      .flatMap((d) => tsxFiles(path.join(ROOT, d)))
      .flatMap(affectedRuns);
    expect(hits, "put {' '} where the leading space is").toEqual([]);
  });
});
