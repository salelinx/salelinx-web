import { expect, it } from 'vitest';
import { deviceOf } from '@/lib/device';

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15';

it.each([
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', 5, 'ios'],
  ['Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/143.0.0.0 Mobile', 5, 'android'],
  [MAC, 5, 'ios'],
  [MAC, 0, 'desktop'],
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0', 10, 'desktop'],
  ['', 0, 'desktop'],
])('%s with %i touch points is %s', (ua, touchPoints, device) => {
  expect(deviceOf(ua, touchPoints)).toBe(device);
});
