import { afterEach, describe, expect, it } from 'vitest';
import { envSubject } from '../supabase/functions/_shared/email-subject';

const g = globalThis as { Deno?: unknown };

function withEnv(value: string | undefined) {
  g.Deno = { env: { get: (k: string) => (k === 'SALELINX_ENV' ? value : undefined) } };
}

describe('envSubject', () => {
  afterEach(() => {
    delete g.Deno;
  });

  it('leaves the subject alone outside Deno', () => {
    expect(envSubject('Hello')).toBe('Hello');
  });

  it('leaves the subject alone when SALELINX_ENV is unset or prod', () => {
    for (const v of [undefined, '', '  ', 'prod', 'production', 'PROD']) {
      withEnv(v);
      expect(envSubject('Hello')).toBe('Hello');
    }
  });

  it('marks dev email', () => {
    withEnv('dev');
    expect(envSubject('[SaleLinx] New subscription')).toBe('[DEV] [SaleLinx] New subscription');
    withEnv(' Dev ');
    expect(envSubject('Hello')).toBe('[DEV] Hello');
  });
});
