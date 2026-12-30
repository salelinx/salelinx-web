import { beforeEach, describe, expect, it, vi } from 'vitest';

const location = { href: '' };
const document = { referrer: '', createElement: () => ({}), head: { appendChild: vi.fn() } };

let pixel: typeof import('@/lib/meta-pixel');

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', '123');
  vi.stubGlobal('window', {});
  vi.stubGlobal('location', location);
  vi.stubGlobal('document', document);
  location.href = 'https://salelinx.com/pricing';
  document.referrer = '';
  pixel = await import('@/lib/meta-pixel');
});

const sent = () => (window.fbq?.queue ?? []).filter(([command]) => command === 'track').map(([, name]) => name);

describe('metaEvent', () => {
  it('loads nothing until consent is given', () => {
    pixel.metaEvent('PageView');
    expect(window.fbq).toBeUndefined();
    pixel.setMetaConsent(true);
    pixel.metaEvent('PageView');
    expect(sent()).toEqual(['PageView']);
  });

  it('never queues an event while consent is withdrawn', () => {
    pixel.setMetaConsent(true);
    pixel.metaEvent('PageView');
    pixel.setMetaConsent(false);
    pixel.metaEvent('StartTrial');
    pixel.setMetaConsent(true);
    expect(sent()).toEqual(['PageView']);
  });

  it('stays unloaded on a link that carries a token, and on the page loaded from it', () => {
    pixel.setMetaConsent(true);
    location.href = 'https://salelinx.com/auth/confirm?token_hash=abc';
    pixel.metaEvent('PageView');
    location.href = 'https://salelinx.com/pricing';
    document.referrer = 'https://salelinx.com/auth/confirm?token_hash=abc';
    pixel.metaEvent('PageView');
    expect(window.fbq).toBeUndefined();
  });
});
