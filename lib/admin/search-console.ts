import { createSign } from "node:crypto";
import { unstable_cache } from "next/cache";
import { routing } from "@/i18n/routing";

export type SearchRow = {
  url: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number | null;
  inSitemap: boolean;
  title?: string;
};

export type ApiRow = {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

function base64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

// A token for the service account in GOOGLE_SERVICE_ACCOUNT_JSON. Search
// Console by default; the Funnel page also asks for the Chrome Web Store's
// read-only scope with the same account (lib/admin/before-signup.ts).
export async function googleAccessToken(scope = SCOPE): Promise<string> {
  let key: { client_email: string; private_key: string };
  try {
    key = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON ?? "");
  } catch {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_JSON in Vercel is not valid JSON. Paste the whole key file again, from the first { to the last }, then redeploy.",
    );
  }
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${base64url(
    JSON.stringify({
      iss: key.client_email,
      scope,
      aud: TOKEN_URL,
      iat: now,
      exp: now + 600,
    }),
  )}`;
  const signature = createSign("RSA-SHA256")
    .update(unsigned)
    .sign(key.private_key);
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${base64url(signature)}`,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google token request failed (${res.status})`);
  return ((await res.json()) as { access_token: string }).access_token;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const siteUrl = () => process.env.GSC_SITE_URL ?? "sc-domain:salelinx.com";

export async function fetchSearchConsole(
  days: number,
  dimensions: ("page" | "query")[],
  now = new Date(),
): Promise<{ rows: ApiRow[]; startDate: string; endDate: string }> {
  const end = new Date(now.getTime() - 86400000);
  const start = new Date(end.getTime() - (days - 1) * 86400000);
  const body = {
    startDate: isoDate(start),
    endDate: isoDate(end),
    dimensions,
    rowLimit: 25000,
  };
  const res = await fetch(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl())}/searchAnalytics/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await googleAccessToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );
  if (!res.ok)
    throw new Error(
      `Search Console query failed (${res.status}): ${await res.text()}`,
    );
  const json = (await res.json()) as { rows?: ApiRow[] };
  return {
    rows: json.rows ?? [],
    startDate: body.startDate,
    endDate: body.endDate,
  };
}

const normalize = (url: string) => url.replace(/\/$/, "");

export function mergeWithSitemap(
  sitemapUrls: string[],
  rows: ApiRow[],
): SearchRow[] {
  const byUrl = new Map<string, SearchRow>();
  for (const url of sitemapUrls) {
    byUrl.set(normalize(url), {
      url,
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: null,
      inSitemap: true,
    });
  }
  for (const r of rows) {
    const key = normalize(r.keys[0]);
    const existing = byUrl.get(key);
    byUrl.set(key, {
      url: existing?.url ?? r.keys[0],
      clicks: r.clicks,
      impressions: r.impressions,
      ctr: r.ctr,
      position: r.position,
      inSitemap: Boolean(existing),
    });
  }
  return [...byUrl.values()].sort(
    (a, b) =>
      b.clicks - a.clicks ||
      b.impressions - a.impressions ||
      a.url.localeCompare(b.url),
  );
}

export type QueryRow = {
  query: string;
  topPage: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  brand: boolean;
};

const BRAND = /sale\s*linx|salelink/i;

export function aggregateQueries(
  queryRows: ApiRow[],
  queryPageRows: ApiRow[],
): QueryRow[] {
  const top = new Map<string, ApiRow>();
  for (const r of queryPageRows) {
    const best = top.get(r.keys[0]);
    if (
      !best ||
      r.clicks > best.clicks ||
      (r.clicks === best.clicks && r.impressions > best.impressions)
    )
      top.set(r.keys[0], r);
  }
  return queryRows.map((r) => ({
    query: r.keys[0],
    topPage: top.get(r.keys[0])?.keys[1] ?? "",
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
    position: r.position,
    brand: BRAND.test(r.keys[0]),
  }));
}

export type IndexStatus = {
  state: string;
  indexed: boolean;
  visited: boolean;
  link: string;
};

async function inspect(url: string, token: string): Promise<IndexStatus> {
  const res = await fetch(
    "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ inspectionUrl: url, siteUrl: siteUrl() }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!res.ok)
    throw new Error(`URL check failed (${res.status}): ${await res.text()}`);
  const { inspectionResult } = (await res.json()) as {
    inspectionResult: {
      inspectionResultLink: string;
      indexStatusResult: {
        verdict: string;
        coverageState: string;
        lastCrawlTime?: string;
      };
    };
  };
  const status = inspectionResult.indexStatusResult;
  return {
    state: status.coverageState,
    indexed: status.verdict === "PASS",
    visited: Boolean(status.lastCrawlTime),
    link: inspectionResult.inspectionResultLink,
  };
}

// Starts no new checks after 45s, inside the page's 60s limit: a refresh carries on.
export async function fetchIndexStatuses(
  urls: string[],
): Promise<{ statuses: Map<string, IndexStatus>; error?: string }> {
  const token = await googleAccessToken();
  const deadline = Date.now() + 45_000;
  const day = isoDate(new Date());
  const statuses = new Map<string, IndexStatus>();
  const queue = [...urls];
  let error: string | undefined;
  async function worker() {
    while (queue.length && Date.now() < deadline) {
      const url = queue.shift()!;
      try {
        const cached = unstable_cache(
          () => inspect(url, token),
          ["index-status", url, day],
          { revalidate: 86400 },
        );
        statuses.set(url, await cached());
      } catch (e) {
        error ??= e instanceof Error ? e.message : "URL check failed";
      }
    }
  }
  await Promise.all(Array.from({ length: 50 }, worker));
  return { statuses, error };
}

// English first, then the other languages, each by its sitemap priority.
export function indexOrder(
  entries: { url: string; priority?: number }[],
): string[] {
  const rank = (url: string) =>
    Math.max(
      0,
      (routing.locales as readonly string[]).indexOf(
        new URL(url).pathname.split("/")[1],
      ),
    );
  return [...entries]
    .sort(
      (a, b) =>
        rank(a.url) - rank(b.url) || (b.priority ?? 0) - (a.priority ?? 0),
    )
    .map((e) => e.url);
}

// Each has its own Search Console property, and Google limits requests per property.
const SECTIONS = ["tools", "features", "blog", "docs", "fr", "es", "de"];
const DAILY_REQUESTS = 10;
const ASK_AGAIN_MS = 30 * 86400000;

export function searchProperty(url: string): string {
  const { origin, pathname } = new URL(url);
  const section = SECTIONS.find((s) => pathname.startsWith(`/${s}/`));
  return section ? `${origin}/${section}/` : siteUrl();
}

export function planIndexRequests(
  urls: string[],
  statuses: Map<string, IndexStatus>,
  requestedAt: Map<string, string>,
  now = new Date(),
) {
  const waiting: string[] = [];
  const leftOut: string[] = [];
  let indexed = 0;
  for (const url of urls) {
    const s = statuses.get(url);
    if (!s) continue;
    if (s.indexed) indexed++;
    else if (s.visited) leftOut.push(url);
    else waiting.push(url);
  }
  const at = (url: string) => new Date(requestedAt.get(url) ?? 0);
  const doneToday = new Set(
    waiting.filter((u) => isoDate(at(u)) === isoDate(now)),
  );
  const today = [...new Set(waiting.map(searchProperty))]
    .map((property) => {
      const pages = waiting.filter((u) => searchProperty(u) === property);
      const done = pages.filter((u) => doneToday.has(u));
      const next = pages
        .filter((u) => +now - +at(u) > ASK_AGAIN_MS)
        .slice(0, Math.max(0, DAILY_REQUESTS - done.length));
      return { property, urls: [...done, ...next] };
    })
    .filter((group) => group.urls.length > 0);
  return {
    indexed,
    leftOut,
    waiting: waiting.length,
    today,
    doneToday,
  };
}
