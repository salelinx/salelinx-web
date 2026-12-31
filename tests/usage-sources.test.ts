// Which counters are feature use, which are only looking, and which are
// website limits (lib/admin/usage-sources.ts). Every "used a feature" and
// "active users" number in the console depends on this split.
import { describe, expect, it } from "vitest";
import { EXTENSION_FEATURES } from "@/lib/admin/extension-features";
import { usageSource, WEB_COUNTERS } from "@/lib/admin/usage-sources";

describe("usageSource", () => {
  it("files opens, tabs, prompts and active days as engagement", () => {
    for (const c of [
      "active_day",
      "panel_open",
      "tab_relist",
      "tab_automarkdown",
      "paywall_crosslist",
      "upgrade_click_pro",
      "onboard_tour_skip_3",
    ]) {
      expect(usageSource(c), c).toBe("engagement");
    }
  });

  it("files every known feature as use, and a new counter too", () => {
    for (const { counter } of EXTENSION_FEATURES) {
      expect(usageSource(counter), counter).toBe("extension");
    }
    expect(usageSource("brand_new_thing")).toBe("extension");
    expect(usageSource("table_export")).toBe("extension");
  });

  it("files the website limits as web", () => {
    for (const c of Object.keys(WEB_COUNTERS)) expect(usageSource(c), c).toBe("web");
  });
});
