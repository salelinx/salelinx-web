import { Suspense } from "react";
import { notFound } from "next/navigation";
import sitemap from "@/app/sitemap";
import { createServerClient } from "@/lib/supabase/server";
import {
  aggregateQueries,
  fetchIndexStatuses,
  fetchSearchConsole,
  indexOrder,
  mergeWithSitemap,
  planIndexRequests,
} from "@/lib/admin/search-console";
import { AdminRefreshButton } from "@/components/admin/AdminRefreshButton";
import { AdminIndexList } from "@/components/admin/search/AdminIndexList";
import { SearchTabs } from "@/components/admin/search/SearchTabs";
import {
  AdminSearchTable,
  type SearchTableRow,
} from "@/components/admin/search/AdminSearchTable";
import { routing } from "@/i18n/routing";
import { BLOG_LOCALES, listPosts } from "@/lib/blog/posts";
import { LANDING_PAGES } from "@/lib/landing/pages";
import { CATEGORIES } from "@/lib/docs/categories";
import { ARTICLE_MODULES_BY_LOCALE } from "@/lib/docs/manifest";

// The first visit of the day asks Google about every page.
export const maxDuration = 60;

const PERIODS = [7, 28, 90] as const;

const STATIC_TITLES: Record<string, string> = {
  "/": "Homepage",
  "/features": "Features overview",
  "/pricing": "Plans and prices",
  "/roadmap": "Public roadmap",
  "/help": "Help centre",
  "/help/faq": "FAQ",
  "/help/support": "Contact support",
  "/docs": "Docs home",
  "/docs/changelog": "Changelog",
  "/docs/status": "Marketplace status",
  "/blog": "Blog index",
  "/affiliates": "Affiliate program",
  "/legal/privacy": "Privacy policy",
  "/legal/terms": "Terms of service",
  "/legal/dpa": "Data processing agreement",
  "/legal/referral-terms": "Referral terms",
  "/legal/affiliate-terms": "Affiliate terms",
};

function pageTitles(): Map<string, string> {
  const titles = new Map(Object.entries(STATIC_TITLES));
  for (const p of LANDING_PAGES) titles.set(`/features/${p.slug}`, p.title);
  // French and German post slugs differ from the English ones, so one
  // unprefixed map holds all three (titleFor strips the locale).
  for (const locale of BLOG_LOCALES)
    for (const { metadata } of listPosts(locale))
      titles.set(`/blog/${metadata.slug}`, metadata.title);
  for (const { slug } of CATEGORIES)
    titles.set(`/docs/${slug}`, `Docs: ${slug.replace(/-/g, " ")}`);
  for (const { metadata } of ARTICLE_MODULES_BY_LOCALE[routing.defaultLocale])
    titles.set(`/docs/${metadata.category}/${metadata.slug}`, metadata.title);
  return titles;
}

function titleFor(
  url: string,
  titles: Map<string, string>,
): string | undefined {
  const path = url.replace(/^https?:\/\/[^/]+/, "").replace(/[?#].*$/, "");
  const [, first, ...rest] = path.split("/");
  const unprefixed = (routing.locales as readonly string[]).includes(first)
    ? `/${rest.join("/")}`
    : path;
  return titles.get(unprefixed.replace(/(.)\/$/, "$1") || "/");
}

const path = (url: string) => url.replace(/^https?:\/\/[^/]+/, "") || "/";

async function IndexRequests() {
  const supabase = await createServerClient();
  const urls = indexOrder(sitemap());
  let checks: Awaited<ReturnType<typeof fetchIndexStatuses>>;
  try {
    checks = await fetchIndexStatuses(urls);
  } catch (e) {
    checks = {
      statuses: new Map(),
      error: e instanceof Error ? e.message : "Search Console request failed",
    };
  }
  const { statuses } = checks;
  const saved = await supabase
    .from("index_requests")
    .select("url, requested_at");
  const plan = planIndexRequests(
    urls,
    statuses,
    new Map(saved.data?.map((r) => [r.url, r.requested_at])),
  );
  const titles = pageTitles();
  const row = (url: string) => ({
    url,
    path: path(url),
    title: titleFor(url, titles),
    state: statuses.get(url)!.state,
    link: statuses.get(url)!.link,
    requested: plan.doneToday.has(url),
  });
  const unchecked = urls.length - statuses.size;
  const errors = [
    unchecked &&
      `${unchecked} pages not checked. Refresh to carry on. ${checks.error ?? ""}`,
    saved.error && `Requested pages could not be read: ${saved.error.message}`,
  ].filter(Boolean);

  return (
    <>
      {errors.length > 0 && (
        <p className="border-b border-[var(--admin-border)] bg-amber-50 px-4 py-2 text-xs text-amber-800">
          {errors.join(" ")}
        </p>
      )}
      <p className="border-b border-[var(--admin-border)] px-4 py-2 text-xs text-zinc-500">
        <strong className="text-zinc-800">
          English pages left to request: {plan.englishLeft}.
        </strong>{" "}
        {plan.indexed} of {statuses.size} pages are on Google. {plan.waiting}{" "}
        are waiting for its first visit. Checked once a day.
      </p>
      <AdminIndexList
        today={plan.today.map(row)}
        leftOut={plan.leftOut.map(row)}
      />
    </>
  );
}

export default async function AdminSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; view?: string }>;
}) {
  // The page reads a server-held Google key, so it checks is_admin() itself
  // rather than relying on the layout, which renders in parallel with it.
  const supabase = await createServerClient();
  const { data: admin } = await supabase.rpc("is_admin");
  if (admin !== true) notFound();

  const params = await searchParams;
  const days = PERIODS.find((p) => p === Number(params.days)) ?? 28;
  if (params.view === "index")
    return (
      <div className="flex h-full flex-col">
        <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
          <h1 className="text-sm font-semibold">
            Search
            <span className="ml-2 font-normal text-zinc-400">
              Pages waiting for Google
            </span>
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <SearchTabs view="index" days={days} />
            <AdminRefreshButton />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-auto">
          <Suspense
            fallback={
              <p role="status" className="px-4 py-3 text-sm text-zinc-500">
                Asking Google about every page. The first visit of the day can
                take up to a minute.
              </p>
            }
          >
            <IndexRequests />
          </Suspense>
        </div>
      </div>
    );
  const view = params.view === "searches" ? "searches" : "pages";
  const titles = pageTitles();

  let rows: SearchTableRow[] = [];
  let range: string | undefined;
  let summary = "";
  let error: string | undefined;
  try {
    if (view === "searches") {
      const [byQuery, byQueryPage] = await Promise.all([
        fetchSearchConsole(days, ["query"]),
        fetchSearchConsole(days, ["query", "page"]),
      ]);
      range = `${byQuery.startDate} to ${byQuery.endDate}`;
      const queries = aggregateQueries(byQuery.rows, byQueryPage.rows);
      const brandClicks = queries
        .filter((q) => q.brand)
        .reduce((s, q) => s + q.clicks, 0);
      const allClicks = queries.reduce((s, q) => s + q.clicks, 0);
      summary = `${queries.length} searches, ${brandClicks} of ${allClicks} clicks from searches for the brand. Google hides rare searches for privacy, so these totals are lower than the Pages view.`;
      rows = queries.map((q) => ({
        key: q.query,
        label: q.query,
        sub: q.topPage
          ? `${path(q.topPage)}${titleFor(q.topPage, titles) ? `, ${titleFor(q.topPage, titles)}` : ""}`
          : undefined,
        tag: q.brand ? "brand" : undefined,
        clicks: q.clicks,
        impressions: q.impressions,
        ctr: q.ctr,
        position: q.position,
      }));
    } else {
      const sitemapUrls = sitemap().flatMap((e) => [
        e.url,
        ...Object.values(e.alternates?.languages ?? {}).filter(
          (u): u is string => typeof u === "string",
        ),
      ]);
      let result: Awaited<ReturnType<typeof fetchSearchConsole>> | null = null;
      try {
        result = await fetchSearchConsole(days, ["page"]);
      } catch (e) {
        error =
          e instanceof Error ? e.message : "Search Console request failed";
      }
      range = result ? `${result.startDate} to ${result.endDate}` : undefined;
      const pages = mergeWithSitemap(sitemapUrls, result?.rows ?? []);
      const clicks = pages.reduce((s, r) => s + r.clicks, 0);
      const impressions = pages.reduce((s, r) => s + r.impressions, 0);
      const unseen = pages.filter((r) => r.inSitemap && !r.impressions).length;
      summary = `${clicks} clicks, ${impressions} impressions, ${unseen} sitemap pages not shown in Google yet.`;
      rows = pages.map((r) => ({
        key: r.url,
        label: path(r.url),
        href: r.url,
        sub: titleFor(r.url, titles),
        tag: r.inSitemap ? undefined : "not in sitemap",
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      }));
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Search Console request failed";
  }

  return (
    <AdminSearchTable
      rows={rows}
      view={view}
      days={days}
      periods={[...PERIODS]}
      range={range}
      summary={summary}
      error={error}
    />
  );
}
