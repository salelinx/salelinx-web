// Brave and Vivaldi send a plain Chrome user agent, so they land under Chrome.
const BROWSERS: [RegExp, string][] = [
  // On an iPad or a Mac the app reports a Mac user agent with no browser name in it.
  [/iPhone|iPad|Macintosh(?!.*(Chrome|Firefox|Safari)\/)/, 'App Store'],
  [/; wv\)/, 'Google Play'],
  [/Edg\//, 'Edge'],
  [/OPR\//, 'Opera'],
  [/SamsungBrowser\//, 'Samsung'],
  [/YaBrowser\//, 'Yandex'],
  [/Firefox\//, 'Firefox'],
  [/Chrome\//, 'Chrome'],
];

export function browserName(userAgent: string | null): string | null {
  if (!userAgent) return null;
  return BROWSERS.find(([re]) => re.test(userAgent))?.[1] ?? 'Other';
}

export function browserNames(userAgents: string[]): string[] {
  return userAgents.length ? [...new Set(userAgents.map((ua) => browserName(ua) ?? 'Other'))] : ['Unknown'];
}
