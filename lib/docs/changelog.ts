import type { Locale } from "@/lib/i18n/locales";
import type { ChangelogEntryMetadata, ChangelogModule } from "./types";

import * as initialReleaseEn from "@/content/changelog/en/2026-04-15-initial-release.mdx";
import * as initialReleaseFr from "@/content/changelog/fr/2026-04-15-initial-release.mdx";
import * as initialReleaseEs from "@/content/changelog/es/2026-04-15-initial-release.mdx";
import * as initialReleaseDe from "@/content/changelog/de/2026-04-15-initial-release.mdx";
import * as v110En from "@/content/changelog/en/2026-08-17-v1-1-0.mdx";
import * as v110Fr from "@/content/changelog/fr/2026-08-17-v1-1-0.mdx";
import * as v110Es from "@/content/changelog/es/2026-08-17-v1-1-0.mdx";
import * as v110De from "@/content/changelog/de/2026-08-17-v1-1-0.mdx";
import * as v112En from "@/content/changelog/en/2026-08-21-v1-1-2.mdx";
import * as v112Fr from "@/content/changelog/fr/2026-08-21-v1-1-2.mdx";
import * as v112Es from "@/content/changelog/es/2026-08-21-v1-1-2.mdx";
import * as v112De from "@/content/changelog/de/2026-08-21-v1-1-2.mdx";
import * as v113En from "@/content/changelog/en/2026-08-26-v1-1-3.mdx";
import * as v113Fr from "@/content/changelog/fr/2026-08-26-v1-1-3.mdx";
import * as v113Es from "@/content/changelog/es/2026-08-26-v1-1-3.mdx";
import * as v113De from "@/content/changelog/de/2026-08-26-v1-1-3.mdx";
import * as v116En from "@/content/changelog/en/2026-09-07-v1-1-6.mdx";
import * as v116Fr from "@/content/changelog/fr/2026-09-07-v1-1-6.mdx";
import * as v116Es from "@/content/changelog/es/2026-09-07-v1-1-6.mdx";
import * as v116De from "@/content/changelog/de/2026-09-07-v1-1-6.mdx";
import * as v117En from "@/content/changelog/en/2026-09-17-v1-1-7.mdx";
import * as v117Fr from "@/content/changelog/fr/2026-09-17-v1-1-7.mdx";
import * as v117Es from "@/content/changelog/es/2026-09-17-v1-1-7.mdx";
import * as v117De from "@/content/changelog/de/2026-09-17-v1-1-7.mdx";
import * as v118En from "@/content/changelog/en/2026-09-21-v1-1-8.mdx";
import * as v118Fr from "@/content/changelog/fr/2026-09-21-v1-1-8.mdx";
import * as v118Es from "@/content/changelog/es/2026-09-21-v1-1-8.mdx";
import * as v118De from "@/content/changelog/de/2026-09-21-v1-1-8.mdx";
import * as v119En from "@/content/changelog/en/2026-09-29-v1-1-9.mdx";
import * as v119Fr from "@/content/changelog/fr/2026-09-29-v1-1-9.mdx";
import * as v119Es from "@/content/changelog/es/2026-09-29-v1-1-9.mdx";
import * as v119De from "@/content/changelog/de/2026-09-29-v1-1-9.mdx";
import * as v1110En from "@/content/changelog/en/2026-10-08-v1-1-10.mdx";
import * as v1110Fr from "@/content/changelog/fr/2026-10-08-v1-1-10.mdx";
import * as v1110Es from "@/content/changelog/es/2026-10-08-v1-1-10.mdx";
import * as v1110De from "@/content/changelog/de/2026-10-08-v1-1-10.mdx";
import * as v1111En from "@/content/changelog/en/2026-10-10-v1-1-11.mdx";
import * as v1111Fr from "@/content/changelog/fr/2026-10-10-v1-1-11.mdx";
import * as v1111Es from "@/content/changelog/es/2026-10-10-v1-1-11.mdx";
import * as v1111De from "@/content/changelog/de/2026-10-10-v1-1-11.mdx";
import * as v1112En from "@/content/changelog/en/2026-10-14-v1-1-12.mdx";
import * as v1112Fr from "@/content/changelog/fr/2026-10-14-v1-1-12.mdx";
import * as v1112Es from "@/content/changelog/es/2026-10-14-v1-1-12.mdx";
import * as v1112De from "@/content/changelog/de/2026-10-14-v1-1-12.mdx";
import * as v120En from "@/content/changelog/en/2026-10-27-v1-2-0.mdx";
import * as v120Fr from "@/content/changelog/fr/2026-10-27-v1-2-0.mdx";
import * as v120Es from "@/content/changelog/es/2026-10-27-v1-2-0.mdx";
import * as v120De from "@/content/changelog/de/2026-10-27-v1-2-0.mdx";
import * as v122En from "@/content/changelog/en/2026-11-04-v1-2-2.mdx";
import * as v122Fr from "@/content/changelog/fr/2026-11-04-v1-2-2.mdx";
import * as v122Es from "@/content/changelog/es/2026-11-04-v1-2-2.mdx";
import * as v122De from "@/content/changelog/de/2026-11-04-v1-2-2.mdx";
import * as v121En from "@/content/changelog/en/2026-11-02-v1-2-1.mdx";
import * as v121Fr from "@/content/changelog/fr/2026-11-02-v1-2-1.mdx";
import * as v121Es from "@/content/changelog/es/2026-11-02-v1-2-1.mdx";
import * as v121De from "@/content/changelog/de/2026-11-02-v1-2-1.mdx";
import * as v123En from "@/content/changelog/en/2026-11-06-v1-2-3.mdx";
import * as v123Fr from "@/content/changelog/fr/2026-11-06-v1-2-3.mdx";
import * as v123Es from "@/content/changelog/es/2026-11-06-v1-2-3.mdx";
import * as v123De from "@/content/changelog/de/2026-11-06-v1-2-3.mdx";
import * as v124En from "@/content/changelog/en/2026-11-10-v1-2-4.mdx";
import * as v124Fr from "@/content/changelog/fr/2026-11-10-v1-2-4.mdx";
import * as v124Es from "@/content/changelog/es/2026-11-10-v1-2-4.mdx";
import * as v124De from "@/content/changelog/de/2026-11-10-v1-2-4.mdx";
// 1.3.3 was never released on its own; the 1.3.4 entry covers its changes.
// 1.2.5 was never released on its own; the 1.2.6 entry covers its changes.
import * as v126En from "@/content/changelog/en/2026-11-20-v1-2-6.mdx";
import * as v126Fr from "@/content/changelog/fr/2026-11-20-v1-2-6.mdx";
import * as v126Es from "@/content/changelog/es/2026-11-20-v1-2-6.mdx";
import * as v126De from "@/content/changelog/de/2026-11-20-v1-2-6.mdx";
import * as v127En from "@/content/changelog/en/2026-11-22-v1-2-7.mdx";
import * as v127Fr from "@/content/changelog/fr/2026-11-22-v1-2-7.mdx";
import * as v127Es from "@/content/changelog/es/2026-11-22-v1-2-7.mdx";
import * as v127De from "@/content/changelog/de/2026-11-22-v1-2-7.mdx";
import * as v128En from "@/content/changelog/en/2026-11-26-v1-2-8.mdx";
import * as v128Fr from "@/content/changelog/fr/2026-11-26-v1-2-8.mdx";
import * as v128Es from "@/content/changelog/es/2026-11-26-v1-2-8.mdx";
import * as v128De from "@/content/changelog/de/2026-11-26-v1-2-8.mdx";
import * as v129En from "@/content/changelog/en/2026-11-28-v1-2-9.mdx";
import * as v129Fr from "@/content/changelog/fr/2026-11-28-v1-2-9.mdx";
import * as v129Es from "@/content/changelog/es/2026-11-28-v1-2-9.mdx";
import * as v129De from "@/content/changelog/de/2026-11-28-v1-2-9.mdx";
import * as v140En from "@/content/changelog/en/2026-12-31-v1-4-0.mdx";
import * as v140Fr from "@/content/changelog/fr/2026-12-31-v1-4-0.mdx";
import * as v140Es from "@/content/changelog/es/2026-12-31-v1-4-0.mdx";
import * as v140De from "@/content/changelog/de/2026-12-31-v1-4-0.mdx";
import * as v135En from "@/content/changelog/en/2026-12-17-v1-3-5.mdx";
import * as v135Fr from "@/content/changelog/fr/2026-12-17-v1-3-5.mdx";
import * as v135Es from "@/content/changelog/es/2026-12-17-v1-3-5.mdx";
import * as v135De from "@/content/changelog/de/2026-12-17-v1-3-5.mdx";
import * as v134En from "@/content/changelog/en/2026-12-15-v1-3-4.mdx";
import * as v134Fr from "@/content/changelog/fr/2026-12-15-v1-3-4.mdx";
import * as v134Es from "@/content/changelog/es/2026-12-15-v1-3-4.mdx";
import * as v134De from "@/content/changelog/de/2026-12-15-v1-3-4.mdx";
import * as v132En from "@/content/changelog/en/2026-12-10-v1-3-2.mdx";
import * as v132Fr from "@/content/changelog/fr/2026-12-10-v1-3-2.mdx";
import * as v132Es from "@/content/changelog/es/2026-12-10-v1-3-2.mdx";
import * as v132De from "@/content/changelog/de/2026-12-10-v1-3-2.mdx";
import * as v131En from "@/content/changelog/en/2026-12-07-v1-3-1.mdx";
import * as v131Fr from "@/content/changelog/fr/2026-12-07-v1-3-1.mdx";
import * as v131Es from "@/content/changelog/es/2026-12-07-v1-3-1.mdx";
import * as v131De from "@/content/changelog/de/2026-12-07-v1-3-1.mdx";
import * as v130En from "@/content/changelog/en/2026-12-01-v1-3-0.mdx";
import * as v130Fr from "@/content/changelog/fr/2026-12-01-v1-3-0.mdx";
import * as v130Es from "@/content/changelog/es/2026-12-01-v1-3-0.mdx";
import * as v130De from "@/content/changelog/de/2026-12-01-v1-3-0.mdx";
// 1.1.4 was a Chrome Web Store listing update only; the 1.1.5 entry covers it.
import * as v115En from "@/content/changelog/en/2026-08-29-v1-1-5.mdx";
import * as v115Fr from "@/content/changelog/fr/2026-08-29-v1-1-5.mdx";
import * as v115Es from "@/content/changelog/es/2026-08-29-v1-1-5.mdx";
import * as v115De from "@/content/changelog/de/2026-08-29-v1-1-5.mdx";

// Entries are registered by hand, one import per locale. listChangelog sorts by
// metadata.date descending, so the order here does not matter.
const CHANGELOG_MODULES_BY_LOCALE: Record<Locale, ChangelogModule[]> = {
  en: [
    v140En as unknown as ChangelogModule,
    v135En as unknown as ChangelogModule,
    v134En as unknown as ChangelogModule,
    v132En as unknown as ChangelogModule,
    v131En as unknown as ChangelogModule,
    v130En as unknown as ChangelogModule,
    v129En as unknown as ChangelogModule,
    v128En as unknown as ChangelogModule,
    v127En as unknown as ChangelogModule,
    v126En as unknown as ChangelogModule,
    v124En as unknown as ChangelogModule,
    v123En as unknown as ChangelogModule,
    v122En as unknown as ChangelogModule,
    v121En as unknown as ChangelogModule,
    v120En as unknown as ChangelogModule,
    v1112En as unknown as ChangelogModule,
    v1111En as unknown as ChangelogModule,
    v1110En as unknown as ChangelogModule,
    v119En as unknown as ChangelogModule,
    v118En as unknown as ChangelogModule,
    v117En as unknown as ChangelogModule,
    v116En as unknown as ChangelogModule,
    v115En as unknown as ChangelogModule,
    v113En as unknown as ChangelogModule,
    v112En as unknown as ChangelogModule,
    v110En as unknown as ChangelogModule,
    initialReleaseEn as unknown as ChangelogModule,
  ],
  fr: [
    v140Fr as unknown as ChangelogModule,
    v135Fr as unknown as ChangelogModule,
    v134Fr as unknown as ChangelogModule,
    v132Fr as unknown as ChangelogModule,
    v131Fr as unknown as ChangelogModule,
    v130Fr as unknown as ChangelogModule,
    v129Fr as unknown as ChangelogModule,
    v128Fr as unknown as ChangelogModule,
    v127Fr as unknown as ChangelogModule,
    v126Fr as unknown as ChangelogModule,
    v124Fr as unknown as ChangelogModule,
    v123Fr as unknown as ChangelogModule,
    v122Fr as unknown as ChangelogModule,
    v121Fr as unknown as ChangelogModule,
    v120Fr as unknown as ChangelogModule,
    v1112Fr as unknown as ChangelogModule,
    v1111Fr as unknown as ChangelogModule,
    v1110Fr as unknown as ChangelogModule,
    v119Fr as unknown as ChangelogModule,
    v118Fr as unknown as ChangelogModule,
    v117Fr as unknown as ChangelogModule,
    v116Fr as unknown as ChangelogModule,
    v115Fr as unknown as ChangelogModule,
    v113Fr as unknown as ChangelogModule,
    v112Fr as unknown as ChangelogModule,
    v110Fr as unknown as ChangelogModule,
    initialReleaseFr as unknown as ChangelogModule,
  ],
  es: [
    v140Es as unknown as ChangelogModule,
    v135Es as unknown as ChangelogModule,
    v134Es as unknown as ChangelogModule,
    v132Es as unknown as ChangelogModule,
    v131Es as unknown as ChangelogModule,
    v130Es as unknown as ChangelogModule,
    v129Es as unknown as ChangelogModule,
    v128Es as unknown as ChangelogModule,
    v127Es as unknown as ChangelogModule,
    v126Es as unknown as ChangelogModule,
    v124Es as unknown as ChangelogModule,
    v123Es as unknown as ChangelogModule,
    v122Es as unknown as ChangelogModule,
    v121Es as unknown as ChangelogModule,
    v120Es as unknown as ChangelogModule,
    v1112Es as unknown as ChangelogModule,
    v1111Es as unknown as ChangelogModule,
    v1110Es as unknown as ChangelogModule,
    v119Es as unknown as ChangelogModule,
    v118Es as unknown as ChangelogModule,
    v117Es as unknown as ChangelogModule,
    v116Es as unknown as ChangelogModule,
    v115Es as unknown as ChangelogModule,
    v113Es as unknown as ChangelogModule,
    v112Es as unknown as ChangelogModule,
    v110Es as unknown as ChangelogModule,
    initialReleaseEs as unknown as ChangelogModule,
  ],
  de: [
    v140De as unknown as ChangelogModule,
    v135De as unknown as ChangelogModule,
    v134De as unknown as ChangelogModule,
    v132De as unknown as ChangelogModule,
    v131De as unknown as ChangelogModule,
    v130De as unknown as ChangelogModule,
    v129De as unknown as ChangelogModule,
    v128De as unknown as ChangelogModule,
    v127De as unknown as ChangelogModule,
    v126De as unknown as ChangelogModule,
    v124De as unknown as ChangelogModule,
    v123De as unknown as ChangelogModule,
    v122De as unknown as ChangelogModule,
    v121De as unknown as ChangelogModule,
    v120De as unknown as ChangelogModule,
    v1112De as unknown as ChangelogModule,
    v1111De as unknown as ChangelogModule,
    v1110De as unknown as ChangelogModule,
    v119De as unknown as ChangelogModule,
    v118De as unknown as ChangelogModule,
    v117De as unknown as ChangelogModule,
    v116De as unknown as ChangelogModule,
    v115De as unknown as ChangelogModule,
    v113De as unknown as ChangelogModule,
    v112De as unknown as ChangelogModule,
    v110De as unknown as ChangelogModule,
    initialReleaseDe as unknown as ChangelogModule,
  ],
  // Changelog entries are not translated into Arabic or Chinese yet, so both
  // read the English ones. Add locale dirs under content/changelog to change
  // that, and add the locale to TRANSLATED_CHANGELOG_LOCALES below.
  ar: [
    v140En as unknown as ChangelogModule,
    v135En as unknown as ChangelogModule,
    v134En as unknown as ChangelogModule,
    v132En as unknown as ChangelogModule,
    v131En as unknown as ChangelogModule,
    v130En as unknown as ChangelogModule,
    v129En as unknown as ChangelogModule,
    v128En as unknown as ChangelogModule,
    v127En as unknown as ChangelogModule,
    v126En as unknown as ChangelogModule,
    v124En as unknown as ChangelogModule,
    v123En as unknown as ChangelogModule,
    v122En as unknown as ChangelogModule,
    v121En as unknown as ChangelogModule,
    v120En as unknown as ChangelogModule,
    v1112En as unknown as ChangelogModule,
    v1111En as unknown as ChangelogModule,
    v1110En as unknown as ChangelogModule,
    v119En as unknown as ChangelogModule,
    v118En as unknown as ChangelogModule,
    v117En as unknown as ChangelogModule,
    v116En as unknown as ChangelogModule,
    v115En as unknown as ChangelogModule,
    v113En as unknown as ChangelogModule,
    v112En as unknown as ChangelogModule,
    v110En as unknown as ChangelogModule,
    initialReleaseEn as unknown as ChangelogModule,
  ],
  zh: [
    v140En as unknown as ChangelogModule,
    v135En as unknown as ChangelogModule,
    v134En as unknown as ChangelogModule,
    v132En as unknown as ChangelogModule,
    v131En as unknown as ChangelogModule,
    v130En as unknown as ChangelogModule,
    v129En as unknown as ChangelogModule,
    v128En as unknown as ChangelogModule,
    v127En as unknown as ChangelogModule,
    v126En as unknown as ChangelogModule,
    v124En as unknown as ChangelogModule,
    v123En as unknown as ChangelogModule,
    v122En as unknown as ChangelogModule,
    v121En as unknown as ChangelogModule,
    v120En as unknown as ChangelogModule,
    v1112En as unknown as ChangelogModule,
    v1111En as unknown as ChangelogModule,
    v1110En as unknown as ChangelogModule,
    v119En as unknown as ChangelogModule,
    v118En as unknown as ChangelogModule,
    v117En as unknown as ChangelogModule,
    v116En as unknown as ChangelogModule,
    v115En as unknown as ChangelogModule,
    v113En as unknown as ChangelogModule,
    v112En as unknown as ChangelogModule,
    v110En as unknown as ChangelogModule,
    initialReleaseEn as unknown as ChangelogModule,
  ],
};

// Locales with actually translated changelog entries. ar and zh serve the
// English fallback above, so the changelog page and the sitemap must not
// claim hreflang (or a localized canonical) for them; see TRANSLATED_DOCS_LOCALES
// in lib/docs/manifest.ts for the same pattern on articles.
export const TRANSLATED_CHANGELOG_LOCALES: readonly Locale[] = [
  "en",
  "fr",
  "es",
  "de",
];

function modulesFor(locale: Locale): ChangelogModule[] {
  return CHANGELOG_MODULES_BY_LOCALE[locale] ?? CHANGELOG_MODULES_BY_LOCALE.en;
}

export function listChangelog(locale: Locale): ChangelogModule[] {
  return [...modulesFor(locale)].sort((a, b) =>
    b.metadata.date.localeCompare(a.metadata.date),
  );
}

export function getRecentChangelog(
  locale: Locale,
  limit = 3,
): ChangelogEntryMetadata[] {
  return listChangelog(locale)
    .slice(0, limit)
    .map((m) => m.metadata);
}

export function formatChangelogDate(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
