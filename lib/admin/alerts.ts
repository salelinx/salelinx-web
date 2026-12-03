// The checks behind /admin/alerts and the sidebar's Alerts badge: the pure
// part, kept apart from the loaders in lib/admin/alerts-data.ts so tests can
// import it without pulling in the changelog's MDX.
//
// Each check returns one result. "ok" means nothing to do; "alert" means
// someone should act, and says what to do; "error" means the check itself
// could not run, which counts as an alert too, so a broken check never reads
// as all clear. See docs/ADMIN.md "Alerts".

export type AlertStatus = "ok" | "alert" | "error";

export type AlertCheck = {
  key: string;
  // What is checked, the same whatever the outcome ("Changelog").
  name: string;
  status: AlertStatus;
  // One line on the outcome.
  title: string;
  detail: string;
  // What to do about it. Only for "alert" and "error".
  fix?: string;
  link?: { label: string; href: string };
};

export function needsAttention(check: AlertCheck): boolean {
  return check.status !== "ok";
}

// Compares dotted versions number by number: 1.10.0 is newer than 1.9.3.
// Missing parts count as 0, so 1.3 and 1.3.0 are the same version.
export function compareVersions(a: string, b: string): number {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

const VERSION = /^\d+(\.\d+)+$/;

// The version the Chrome Web Store serves now, from its update check reply
// (the same request release-watch makes). Null when the reply has none.
export function parseStoreVersion(xml: string): string | null {
  const version = xml.match(/<updatecheck[^>]*\sversion="([\d.]+)"/)?.[1];
  return version && VERSION.test(version) ? version : null;
}

// The newest extension version the changelog covers. Every entry's summary
// starts "Version X.Y.Z" (the changelog skill writes them that way, and
// tests/admin-alerts.test.ts checks every file), except the first release,
// which has no number. A folded version (1.2.5) has no entry of its own, but
// the next entry is newer, so the newest number still says how far it goes.
export function newestChangelogVersion(summaries: string[]): string | null {
  let newest: string | null = null;
  for (const summary of summaries) {
    const version = summary.match(/^Version (\d+(?:\.\d+)+)\b/)?.[1];
    if (version && (!newest || compareVersions(version, newest) > 0)) {
      newest = version;
    }
  }
  return newest;
}

const CHANGELOG_LINK = { label: "Open the changelog", href: "/docs/changelog" };

// Whether the changelog on this site has caught up with the store. A null
// version means that side could not be read, which is an "error", not "ok".
export function changelogCheck(
  storeVersion: string | null,
  siteVersion: string | null,
): AlertCheck {
  const base = { key: "changelog", name: "Changelog", link: CHANGELOG_LINK };

  if (!storeVersion) {
    return {
      ...base,
      status: "error",
      title: "Could not read the Chrome Web Store's version",
      detail:
        "The store's update check did not answer with a version, so the changelog could not be compared with it.",
      fix: "This usually clears by itself within 15 minutes. If it stays, the store's update check reply may have changed: see lib/admin/alerts.ts.",
    };
  }
  if (!siteVersion) {
    return {
      ...base,
      status: "error",
      title: "Could not tell which version the changelog covers",
      detail:
        "No changelog entry has a summary starting with \"Version X.Y.Z\".",
      fix: "Check the newest file in content/changelog/en: its summary should start with its version.",
    };
  }
  if (compareVersions(storeVersion, siteVersion) <= 0) {
    return {
      ...base,
      status: "ok",
      title: `Up to date with ${siteVersion}`,
      detail: `The Chrome Web Store serves ${storeVersion}, and the changelog covers it.`,
    };
  }
  return {
    ...base,
    status: "alert",
    title: `Changelog is missing ${storeVersion}`,
    detail: `The Chrome Web Store serves ${storeVersion}, but the newest changelog entry on this site is ${siteVersion}.`,
    fix: "In Claude Code, run /salelinx:changelog and merge the PR it opens. This clears once the new entry is live on this site. A version with nothing sellers would notice gets no entry of its own, so this stays until the next version's entry covers it.",
  };
}
