import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  AUTO_CLOSE_HOURS,
  autoCloseLabel,
  autoCloseRunning,
} from "../lib/admin/auto-close";

// Support's "Send and close in 48h" (migration 082_support_auto_close.sql).
// The database sets the deadline, the console labels the button and the
// reply email states the hours, so the three numbers are checked here.

const root = path.resolve(__dirname, "..");
const read = (rel: string) => readFileSync(path.join(root, rel), "utf8");

describe("auto-close hours agree everywhere", () => {
  it("082's reply trigger uses AUTO_CLOSE_HOURS", () => {
    const sql = read("supabase/migrations/082_support_auto_close.sql");
    expect(sql).toContain(`NOW() + INTERVAL '${AUTO_CLOSE_HOURS} hours'`);
  });

  it("send-support-email states AUTO_CLOSE_HOURS", () => {
    const fn = read("supabase/functions/send-support-email/index.ts");
    expect(fn).toMatch(
      new RegExp(`const AUTO_CLOSE_HOURS = ${AUTO_CLOSE_HOURS};`),
    );
  });
});

describe("autoCloseRunning", () => {
  it("is true for an open ticket with a deadline", () => {
    expect(
      autoCloseRunning({ status: "open", auto_close_at: "2026-12-19T12:00:00Z" }),
    ).toBe(true);
  });

  it("is false without a deadline, or before 082 adds the column", () => {
    expect(autoCloseRunning({ status: "open", auto_close_at: null })).toBe(false);
    expect(autoCloseRunning({ status: "open" })).toBe(false);
  });

  it("is false on a closed ticket even if state still holds a deadline", () => {
    expect(
      autoCloseRunning({
        status: "closed",
        auto_close_at: "2026-12-19T12:00:00Z",
      }),
    ).toBe(false);
  });
});

describe("autoCloseLabel", () => {
  const deadline = "2026-12-19T12:00:00Z";
  const at = (iso: string) => new Date(iso).getTime();

  it("counts whole hours down from 48", () => {
    expect(autoCloseLabel(deadline, at("2026-12-17T12:00:00Z"))).toBe(
      "Closes in 48h",
    );
    expect(autoCloseLabel(deadline, at("2026-12-17T12:30:00Z"))).toBe(
      "Closes in 47h",
    );
    expect(autoCloseLabel(deadline, at("2026-12-19T11:00:00Z"))).toBe(
      "Closes in 1h",
    );
  });

  it("switches to minutes in the last hour, rounding up", () => {
    expect(autoCloseLabel(deadline, at("2026-12-19T11:01:00Z"))).toBe(
      "Closes in 59m",
    );
    expect(autoCloseLabel(deadline, at("2026-12-19T11:45:00Z"))).toBe(
      "Closes in 15m",
    );
    expect(autoCloseLabel(deadline, at("2026-12-19T11:59:59Z"))).toBe(
      "Closes in 1m",
    );
  });

  it("says closing soon once past the deadline, before the job runs", () => {
    expect(autoCloseLabel(deadline, at("2026-12-19T12:00:00Z"))).toBe(
      "Closing soon",
    );
    expect(autoCloseLabel(deadline, at("2026-12-19T12:05:00Z"))).toBe(
      "Closing soon",
    );
  });
});
