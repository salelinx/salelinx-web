import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  changelogCheck,
  compareVersions,
  needsAttention,
  newestChangelogVersion,
  parseStoreVersion,
} from "../lib/admin/alerts";

describe("compareVersions", () => {
  it("compares number by number, not as text", () => {
    expect(compareVersions("1.10.0", "1.9.3")).toBe(1);
    expect(compareVersions("1.2.9", "1.3.0")).toBe(-1);
    expect(compareVersions("1.3", "1.3.0")).toBe(0);
  });
});

describe("parseStoreVersion", () => {
  it("reads the version from the store's update check reply", () => {
    const xml =
      '<?xml version="1.0" encoding="UTF-8"?><gupdate xmlns="http://www.google.com/update2/response" protocol="2.0" server="prod"><daystart elapsed_days="7000"/><app appid="oichfmfogobecihmhlgkfcfbdceomenj" cohort="1::" cohortname="" status="ok"><updatecheck codebase="https://clients2.googleusercontent.com/crx/blobs/x.crx" fp="1.abc" hash_sha256="abc" protected="0" size="123" status="ok" version="1.3.0"/></app></gupdate>';
    expect(parseStoreVersion(xml)).toBe("1.3.0");
  });

  it("gives null when there is no version", () => {
    expect(parseStoreVersion('<updatecheck status="noupdate"/>')).toBeNull();
    expect(parseStoreVersion("")).toBeNull();
  });
});

describe("newestChangelogVersion", () => {
  it("takes the highest version named at the start of a summary", () => {
    expect(
      newestChangelogVersion([
        "First public release. Crosslisting between Depop and Vinted.",
        "Version 1.2.9 spaces posts further apart.",
        "Version 1.10.0 adds things.",
        "Version 1.3.0 adds Analytics.",
      ]),
    ).toBe("1.10.0");
  });

  it("gives null when no summary names a version", () => {
    expect(newestChangelogVersion(["First public release."])).toBeNull();
  });
});

describe("changelogCheck", () => {
  it("is ok when the changelog covers the store's version", () => {
    expect(changelogCheck("1.3.0", "1.3.0").status).toBe("ok");
    // The site can be ahead between a merge and Google's review.
    expect(changelogCheck("1.3.0", "1.3.1").status).toBe("ok");
  });

  it("alerts with what to do when the store is ahead", () => {
    const check = changelogCheck("1.3.1", "1.3.0");
    expect(check.status).toBe("alert");
    expect(needsAttention(check)).toBe(true);
    expect(check.title).toContain("1.3.1");
    expect(check.fix).toContain("/salelinx:changelog");
  });

  it("counts a side it could not read as a failed check, never as ok", () => {
    expect(changelogCheck(null, "1.3.0").status).toBe("error");
    expect(changelogCheck("1.3.0", null).status).toBe("error");
    expect(needsAttention(changelogCheck(null, "1.3.0"))).toBe(true);
  });
});

// The check reads each entry's version from its summary, so every English
// entry but the first release must start its summary with the version in its
// file name.
describe("changelog entries", () => {
  const dir = join(__dirname, "..", "content", "changelog", "en");
  const files = readdirSync(dir).filter((f) => f.endsWith(".mdx"));

  it.each(files.filter((f) => f !== "2026-04-15-initial-release.mdx"))(
    "%s starts its summary with its version",
    (file) => {
      const fromName = file.match(/-v(\d+(?:-\d+)+)\.mdx$/)?.[1]?.replaceAll("-", ".");
      expect(fromName, "file name should end -v<major>-<minor>-<patch>.mdx").toBeTruthy();
      const summary = readFileSync(join(dir, file), "utf8").match(
        /summary:\s*["']([^"']*)/,
      )?.[1];
      expect(summary?.startsWith(`Version ${fromName} `)).toBe(true);
    },
  );
});
