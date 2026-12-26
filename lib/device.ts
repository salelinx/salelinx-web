export type Device = 'ios' | 'android' | 'desktop';

export function deviceOf(userAgent: string, touchPoints = 0): Device {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  // iPads call themselves Macs, but no Mac has a touchscreen.
  if (/Macintosh/i.test(userAgent) && touchPoints > 1) return 'ios';
  return 'desktop';
}
