import { expect, it } from 'vitest';
import { deviceOf } from '@/lib/device';

it.each([
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', 'iphone'],
  ['Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/143.0.0.0 Mobile', 'android'],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143.0.0.0', 'desktop'],
  ['', 'desktop'],
])('%s is %s', (ua, device) => {
  expect(deviceOf(ua)).toBe(device);
});
