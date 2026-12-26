import { describe, expect, it } from "vitest";
import {
  limitTone,
  quotaRows,
  systemLimits,
  type DatabaseUsage,
  type SystemStatus,
} from "../lib/admin/system-limits";
import { emailUsage, serverLoad } from "../supabase/functions/admin-system-status/status";

const GB = 1024 ** 3;

const usage: DatabaseUsage = {
  database_bytes: GB,
  file_bytes: 80 * GB,
  connections: 57,
  max_connections: 60,
  active_users: 145,
  failing_jobs: [],
  calls: 100,
  failed_calls: 0,
};
const status: SystemStatus = {
  server: { load: 0.25, cores: 2, memory_used: GB / 2, memory_total: GB },
  emails: { month: 900, today: 20 },
};

describe("quotaRows", () => {
  it("skips a resource with no rates, which broke /admin/ebay", () => {
    const rows = quotaRows([
      { apiContext: "sell", apiName: "nothing" },
      {
        apiContext: "buy",
        apiName: "browse",
        apiVersion: "v1",
        resources: [
          { name: "none" },
          { name: "empty", rates: [{}] },
          { name: "quiet", rates: [{ limit: 5000, remaining: 5000 }] },
          { name: "busy", rates: [{ limit: 5000, remaining: 1000, timeWindow: 86400 }] },
        ],
      },
    ]);
    expect(rows.map((r) => [r.api, r.resource, r.used, r.percent])).toEqual([
      ["buy browse v1", "busy", 4000, 80],
      ["buy browse v1", "quiet", 0, 0],
    ]);
  });
});

describe("systemLimits", () => {
  const byName = (limits: ReturnType<typeof systemLimits>, name: string) =>
    limits.find((l) => l.name === name);

  it("puts the fullest first and says how full each is", () => {
    const limits = systemLimits(usage, status, []);
    expect(limits.slice(1, 3).map((l) => l.name)).toEqual([
      "Database connections",
      "File storage",
    ]);
    expect(byName(limits, "File storage")).toMatchObject({ percent: 80, detail: "80 GB of 100 GB" });
    expect(limitTone(80)).toBe("near");
    expect(limitTone(95)).toBe("high");
  });

  it("lists what it could not read first, never as fine", () => {
    const [first, ...rest] = systemLimits(usage, status, { error: "eBay is down" });
    expect(first).toMatchObject({ service: "eBay", percent: null, detail: "eBay is down" });
    expect(limitTone(first.percent)).toBe("unknown");
    expect(rest.every((l) => l.percent !== null)).toBe(true);

    const none = systemLimits({ error: "x" }, { error: "y" }, { error: "z" });
    expect(none).toHaveLength(8);
    expect(none.every((l) => limitTone(l.percent) === "unknown")).toBe(true);
  });

  it("uses Resend's free limits only when Resend sends a daily figure", () => {
    const free = systemLimits(usage, status, []);
    expect(byName(free, "Emails this month")?.percent).toBe(30);
    expect(byName(free, "Emails today")?.percent).toBe(20);

    const paid = systemLimits(usage, { ...status, emails: { month: 900, today: null } }, []);
    expect(byName(paid, "Emails this month")?.detail).toBe("900 of 50,000");
    expect(byName(paid, "Emails today")).toBeUndefined();
  });
});

describe("serverLoad", () => {
  const text = `# HELP node_load15 15m load average.
node_load1{service_type="db"} 9
node_load15{service_type="db"} 0.5
node_cpu_seconds_total{cpu="0",mode="idle",service_type="db"} 1.2e+06
node_cpu_seconds_total{cpu="0",mode="user",service_type="db"} 3
node_cpu_seconds_total{service_type="db",cpu="1",mode="idle"} 4
node_memory_MemTotal_bytes{service_type="db"} 1e+09
node_memory_MemAvailable_bytes{service_type="db"} 4e+08 1766793600000`;

  it("reads load per core and memory in use", () => {
    expect(serverLoad(text)).toEqual({
      load: 0.5,
      cores: 2,
      memory_used: 6e8,
      memory_total: 1e9,
    });
  });

  it("throws rather than report a missing metric as zero", () => {
    expect(() => serverLoad("")).toThrow("node_cpu_seconds_total");
    expect(() => serverLoad(text.replace(/node_load15/g, "x"))).toThrow("node_load15");
  });
});

describe("emailUsage", () => {
  it("reads the quota headers, whatever the status", () => {
    const headers = new Headers({ "x-resend-monthly-quota": "812", "x-resend-daily-quota": "0" });
    expect(emailUsage(200, headers)).toEqual({ month: 812, today: 0 });
    expect(emailUsage(401, new Headers({ "x-resend-monthly-quota": "812" }))).toEqual({
      month: 812,
      today: null,
    });
  });

  it("says why when Resend sends none", () => {
    expect(() => emailUsage(401, new Headers())).toThrow("RESEND_STATUS_API_KEY");
    expect(() => emailUsage(500, new Headers())).toThrow("500");
  });
});
