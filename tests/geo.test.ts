import { describe, expect, it } from 'vitest';

import { acceptLanguageMatches } from '@/lib/i18n/geo';

describe('acceptLanguageMatches', () => {
  it.each([null, '*'])('keeps a crawler sending %j on the English URL', (header) => {
    expect(acceptLanguageMatches(header)).toBe(true);
  });

  it('matches a supported language, region included', () => {
    expect(acceptLanguageMatches('nl,fr-FR;q=0.8')).toBe(true);
  });

  it('leaves unsupported languages to the country fallback', () => {
    expect(acceptLanguageMatches('nl-NL,nl;q=0.9,*;q=0.5')).toBe(false);
  });
});
