import { describe, expect, it } from 'vitest';
import { browserName, browserNames } from '@/lib/admin/browser';
import { installVersion } from '@/lib/admin/version';

const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

describe('browserName', () => {
  it('names Chromium forks before Chrome, since they all carry Chrome/', () => {
    expect(browserName(chrome)).toBe('Chrome');
    expect(browserName(`${chrome} Edg/141.0.0.0`)).toBe('Edge');
    expect(browserName(`${chrome} OPR/124.0.0.0`)).toBe('Opera');
  });

  it('names the store for the phone apps, but not a browser on a Mac', () => {
    const webkit = 'AppleWebKit/605.1.15 (KHTML, like Gecko)';
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
    expect(browserName(`Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${webkit} Mobile/15E148`)).toBe('App Store');
    expect(browserName(`${mac} ${webkit}`)).toBe('App Store');
    expect(browserName(`${mac} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36`)).toBe('Chrome');
    expect(
      browserName(
        'Mozilla/5.0 (Linux; Android 17; Pixel 9a Build/CP4A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.8154.107 Mobile Safari/537.36',
      ),
    ).toBe('Google Play');
  });

  it('lists each one once, latest first', () => {
    const edge = `${chrome} Edg/141.0.0.0`;
    expect(browserNames([edge, chrome, edge])).toEqual(['Edge', 'Chrome']);
    expect(browserNames([])).toEqual(['Unknown']);
  });

  it('handles missing and unrecognised agents', () => {
    expect(browserName(null)).toBeNull();
    expect(browserName('curl/8.0')).toBe('Other');
  });
});

describe('installVersion', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';

  it('shows a phone its own version where an old build reported the extension it was built from', () => {
    expect(installVersion(iphone, '1.4.0')).toEqual({ app: 'App Store', version: '1.1.0' });
    expect(installVersion(iphone, '1.2.0')).toEqual({ app: 'App Store', version: '1.2.0' });
    expect(installVersion(chrome, '1.4.0')).toEqual({ app: 'Extension', version: '1.4.0' });
    expect(installVersion(null, null)).toEqual({ app: 'Extension', version: null });
  });
});
