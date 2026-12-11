import { unstable_cache } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { listChangelog } from "@/lib/docs/changelog";
import {
  changelogCheck,
  newestChangelogVersion,
  parseStoreVersion,
  type AlertCheck,
} from "./alerts";

// Runs every check for /admin/alerts and the sidebar badge. The rules live in
// lib/admin/alerts.ts; this file only gathers what they compare.
//
// To add a check: write its pure rule in alerts.ts (returning an AlertCheck,
// with tests), gather its inputs here, and add it to the list in
// loadAdminAlerts. Nothing else changes: the page and the badge read the list.

const STORE_UPDATE_URL =
  "https://clients2.google.com/service/update2/crx?response=updatecheck&acceptformat=crx3&prodversion=140.0&x=id%3Doichfmfogobecihmhlgkfcfbdceomenj%26uc";

// Cached for 15 minutes, as often as release-watch asks. A failure throws, and
// unstable_cache keeps nothing that threw, so the next request asks again.
const storeVersion = unstable_cache(
  async (): Promise<string> => {
    const res = await fetch(STORE_UPDATE_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`store answered ${res.status}`);
    const version = parseStoreVersion(await res.text());
    if (!version) throw new Error("no version in the store's reply");
    return version;
  },
  ["admin-alerts-store-version"],
  { revalidate: 900 },
);

async function checkChangelog(): Promise<AlertCheck> {
  const store = await storeVersion().catch(() => null);
  const site = newestChangelogVersion(
    listChangelog("en").map((m) => m.metadata.summary),
  );
  return changelogCheck(store, site);
}

// Null for anyone is_admin() turns down (signed out, not an admin, or not at
// AAL2). Today's checks only read public facts, but later ones may not, so the
// gate is here rather than left to the layout.
export async function loadAdminAlerts(): Promise<AlertCheck[] | null> {
  const supabase = await createServerClient();
  const { data: admin } = await supabase.rpc("is_admin");
  if (admin !== true) return null;

  return Promise.all([checkChangelog()]);
}
