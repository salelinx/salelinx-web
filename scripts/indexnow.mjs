// Tells Bing (and the other IndexNow engines) to recrawl URLs from the live
// sitemap. ChatGPT search reads Bing's index, so this is how new pages reach it
// quickly. When a guide is among them, it also tells Google's WebSub hub that
// /feed.xml changed. Two modes:
//
//   npm run indexnow
//     Every URL in the sitemap. For a manual push, e.g. after a big rewrite.
//
//   git diff --name-only <from> <to> | node scripts/indexnow.mjs --changed
//     Only the pages whose content those files feed. This is what the
//     .github/workflows/indexnow.yml job runs after each production deploy.
//     IndexNow asks for changed URLs only, and resubmitting the whole site on
//     every deploy would teach the engines to ignore our pings. A deploy that
//     touches no content (code, styling) submits nothing.
//
// The key is public by design: IndexNow proves ownership by fetching
// public/<key>.txt from the site.

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const SITE = "https://salelinx.com";
const KEY = "f7438242411d6f73914f9bad92604b53";
// Non-default locales, which prefix their paths (/fr/docs/...). English has
// no prefix. Keep in step with i18n/routing.ts.
const LOCALE_PREFIX = /^\/(fr|es|de|ar|zh)(?=\/|$)/;

// Source file -> the site paths (locale prefix stripped) whose content it
// feeds. A path ending in "/*" means every page under it. Content only: a
// change to app/ or components/ code alters how pages look, not what they say.
const RULES = [
  [/^content\/blog\/(en|fr|de)\/([^/]+)\.mdx$/, (m) => [`/blog/${m[2]}`, "/blog"]],
  [/^content\/docs\/[^/]+\/([^/]+)\/([^/]+)\.mdx$/, (m) => [`/docs/${m[1]}/${m[2]}`, `/docs/${m[1]}`]],
  [/^content\/changelog\//, () => ["/docs/changelog"]],
  [/^lib\/blog\/posts\.ts$/, () => ["/blog"]],
  [/^lib\/landing\//, () => ["/features/*"]],
  [/^lib\/(tools\/pages\.tsx|calculators\/)/, () => ["/tools", "/tools/*"]],
  [/^lib\/faq\/data\./, () => ["/help/faq", "/"]],
  [/^lib\/pricing\.ts$/, () => ["/pricing", "/"]],
  [/^app\/\[locale\]\/legal\/([^/]+)\//, (m) => [`/legal/${m[1]}`]],
];

export function pathsForChangedFiles(files) {
  const paths = new Set();
  for (const file of files) {
    for (const [re, toPaths] of RULES) {
      const m = file.match(re);
      if (m) toPaths(m).forEach((p) => paths.add(p));
    }
  }
  return paths;
}

export function matchUrls(urls, paths) {
  return urls.filter((u) => {
    const path = new URL(u).pathname.replace(LOCALE_PREFIX, "") || "/";
    for (const p of paths) {
      if (p.endsWith("/*") ? path.startsWith(p.slice(0, -1)) : path === p) return true;
    }
    return false;
  });
}

async function main() {
  const changedMode = process.argv.includes("--changed");

  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  const sitemapUrls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (sitemapUrls.length === 0) throw new Error("sitemap.xml has no <loc> entries");

  let urlList = sitemapUrls;
  if (changedMode) {
    const files = readFileSync(0, "utf8").split("\n").map((f) => f.trim()).filter(Boolean);
    urlList = matchUrls(sitemapUrls, pathsForChangedFiles(files));
    if (urlList.length === 0) {
      console.log(`IndexNow: no content pages changed in ${files.length} files, nothing sent`);
      return;
    }
  }

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE).host,
      key: KEY,
      keyLocation: `${SITE}/${KEY}.txt`,
      urlList,
    }),
  });
  console.log(`IndexNow: ${res.status} for ${urlList.length} URLs`);
  urlList.forEach((u) => console.log(`  ${u}`));
  if (!res.ok) {
    console.error(await res.text());
    process.exitCode = 1;
  }

  if (urlList.some((u) => u.includes("/blog/"))) {
    const hub = await fetch("https://pubsubhubbub.appspot.com/", {
      method: "POST",
      body: new URLSearchParams({ "hub.mode": "publish", "hub.url": `${SITE}/feed.xml` }),
    });
    console.log(`WebSub: ${hub.status}`);
    if (!hub.ok) process.exitCode = 1;
  }
}

// Imported by the tests for the two helpers above; only run when executed.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
