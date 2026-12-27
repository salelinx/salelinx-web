import { describe, expect, it } from "vitest";
import {
  aggregateQueries,
  indexOrder,
  mergeWithSitemap,
  planIndexRequests,
  searchProperty,
} from "@/lib/admin/search-console";

const row = (url: string, clicks: number, impressions: number) => ({
  keys: [url],
  clicks,
  impressions,
  ctr: impressions ? clicks / impressions : 0,
  position: 4.2,
});

describe("mergeWithSitemap", () => {
  it("keeps sitemap pages Google has not shown, at zero", () => {
    const out = mergeWithSitemap(["https://salelinx.com/blog/a"], []);
    expect(out).toEqual([
      {
        url: "https://salelinx.com/blog/a",
        clicks: 0,
        impressions: 0,
        ctr: 0,
        position: null,
        inSitemap: true,
      },
    ]);
  });

  it("matches Google rows to sitemap URLs regardless of a trailing slash", () => {
    const out = mergeWithSitemap(
      ["https://salelinx.com"],
      [row("https://salelinx.com/", 3, 30)],
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      url: "https://salelinx.com",
      clicks: 3,
      inSitemap: true,
    });
  });

  it("flags pages Google reports that the sitemap lacks, and sorts by clicks", () => {
    const out = mergeWithSitemap(
      ["https://salelinx.com/pricing"],
      [
        row("https://salelinx.com/old", 1, 5),
        row("https://salelinx.com/pricing", 9, 50),
      ],
    );
    expect(out.map((r) => [r.url, r.inSitemap])).toEqual([
      ["https://salelinx.com/pricing", true],
      ["https://salelinx.com/old", false],
    ]);
  });
});

describe("aggregateQueries", () => {
  const r = (
    keys: string[],
    clicks: number,
    impressions: number,
    position = 3,
  ) => ({
    keys,
    clicks,
    impressions,
    ctr: impressions ? clicks / impressions : 0,
    position,
  });

  it("keeps Google's per-search totals and picks the page with most clicks", () => {
    const out = aggregateQueries(
      [r(["vinted relist"], 2, 40, 8.5)],
      [
        r(["vinted relist", "https://salelinx.com/blog/a"], 0, 30),
        r(["vinted relist", "https://salelinx.com/docs/b"], 2, 10),
      ],
    );
    expect(out).toEqual([
      {
        query: "vinted relist",
        topPage: "https://salelinx.com/docs/b",
        clicks: 2,
        impressions: 40,
        ctr: 0.05,
        position: 8.5,
        brand: false,
      },
    ]);
  });

  it("flags searches for the brand, however it is spelled", () => {
    const out = aggregateQueries(
      [
        r(["salelinx"], 1, 1),
        r(["sale linx app"], 0, 1),
        r(["depop fees"], 0, 1),
      ],
      [],
    );
    expect(out.map((q) => q.brand)).toEqual([true, true, false]);
  });
});

describe("indexOrder", () => {
  it("puts English first, then other languages, each by sitemap priority", () => {
    const at = (path: string, priority: number) => ({
      url: `https://salelinx.com${path}`,
      priority,
    });
    expect(
      indexOrder([
        at("/zh/pricing", 0.9),
        at("/fr/docs", 0.8),
        at("/blog/a", 0.7),
        at("/tools/b", 0.8),
        at("", 0.1),
      ]).map((u) => u.replace("https://salelinx.com", "")),
    ).toEqual(["/tools/b", "/blog/a", "", "/fr/docs", "/zh/pricing"]);
  });
});

describe("searchProperty", () => {
  it("keeps a section's index page, which its property leaves out, on the main one", () => {
    expect(
      ["/blog/a", "/fr/blog/a", "/blog", "/fr", "/pricing", ""].map((p) =>
        searchProperty(`https://salelinx.com${p}`),
      ),
    ).toEqual([
      "https://salelinx.com/blog/",
      "https://salelinx.com/fr/",
      ...Array(4).fill("sc-domain:salelinx.com"),
    ]);
  });
});

describe("planIndexRequests", () => {
  const now = new Date("2026-12-28T09:00:00Z");
  const status = (indexed: boolean, visited: boolean) => ({
    state: "",
    indexed,
    visited,
    link: "",
  });
  const page = (slug: string) => `https://salelinx.com/blog/${slug}`;
  const urls = Array.from({ length: 14 }, (_, i) => page(`p${i}`));
  const statuses = new Map(urls.map((u) => [u, status(false, false)]));

  it("splits pages by what Google has done with them, and skips unchecked ones", () => {
    const plan = planIndexRequests(
      ["on", "left-out", "new", "unchecked"].map(page),
      new Map([
        [page("on"), status(true, true)],
        [page("left-out"), status(false, true)],
        [page("new"), status(false, false)],
      ]),
      new Map(),
      now,
    );
    expect(plan).toMatchObject({
      indexed: 1,
      leftOut: [page("left-out")],
      waiting: 1,
      today: [{ urls: [page("new")] }],
    });
  });

  it("keeps a section at ten a day, counting the ones already done", () => {
    const plan = planIndexRequests(
      urls,
      statuses,
      new Map([
        [page("p0"), "2026-12-28T08:00:00+00:00"],
        [page("p1"), "2026-12-27T08:00:00+00:00"],
      ]),
      now,
    );
    expect(plan.today[0].urls).toEqual([page("p0"), ...urls.slice(2, 11)]);
    expect([...plan.doneToday]).toEqual([page("p0")]);
  });

  it("gives each section its own ten", () => {
    const docs = urls.map((u) => u.replace("/blog/", "/docs/"));
    const plan = planIndexRequests(
      [...urls, ...docs],
      new Map([...urls, ...docs].map((u) => [u, status(false, false)])),
      new Map(urls.slice(0, 10).map((u) => [u, "2026-12-28T08:00:00+00:00"])),
      now,
    );
    expect(plan.today).toEqual([
      { property: "https://salelinx.com/blog/", urls: urls.slice(0, 10) },
      { property: "https://salelinx.com/docs/", urls: docs.slice(0, 10) },
    ]);
  });

  it("brings a page back when it is still waiting after 30 days", () => {
    const asked = (date: string) =>
      planIndexRequests(
        [page("p0")],
        statuses,
        new Map([[page("p0"), date]]),
        now,
      ).today.flatMap((group) => group.urls);
    expect(asked("2026-11-29T09:00:00+00:00")).toEqual([]);
    expect(asked("2026-11-27T09:00:00+00:00")).toEqual([page("p0")]);
  });
});
