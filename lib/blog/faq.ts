export type FaqItem = { question: string; answer: string };

const ENTITIES: Record<string, string> = {
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&amp;': '&',
  '&nbsp;': ' ',
};

function plain(md: string): string {
  return md
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*?|`/g, '')
    .replace(/&[a-z]+;/g, (e) => ENTITIES[e] ?? ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function headingId(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}

export function parseHeadings(source: string): string[] {
  return [...source.matchAll(/^## (.+)$/gm)].map((m) => plain(m[1]));
}

// The heading the closing FAQ section uses in each blog language.
export const FAQ_HEADINGS = { en: 'Questions', fr: 'Questions', de: 'Fragen' } as const;

export function parseFaq(source: string, heading: string = FAQ_HEADINGS.en): FaqItem[] {
  const section = source.split(new RegExp(`^## ${heading}\\s*$`, 'm'))[1]?.split(/^## /m)[0] ?? '';
  return section
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const [question, ...answer] = block.split('\n');
      return { question: plain(question), answer: plain(answer.join('\n')) };
    })
    .filter((item) => item.question && item.answer);
}
