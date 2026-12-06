import { describe, expect, it } from "vitest";
import { groupTaskReports, type TaskReport } from "@/lib/admin/task-reports";

const report = (
  id: string,
  user: string,
  reason: string,
  at: string,
): TaskReport => ({
  id,
  user_id: user,
  feature: "bulkEdit",
  reason,
  details: {},
  app_version: "1.3.1",
  created_at: at,
});

describe("groupTaskReports", () => {
  it("groups one error across item ids, most reported first", () => {
    const groups = groupTaskReports([
      report(
        "1",
        "a",
        "eBay 267852488125: Set your package size",
        "2026-12-06T17:03:00Z",
      ),
      report("2", "b", "No Depop tab", "2026-12-06T17:02:00Z"),
      report(
        "3",
        "a",
        "eBay 306012345678: Set your package size",
        "2026-12-06T17:01:00Z",
      ),
    ]);
    expect(groups.map((g) => [g.reports.length, g.users])).toEqual([
      [2, 1],
      [1, 1],
    ]);
    expect(groups[0].latest).toBe("2026-12-06T17:03:00Z");
  });
});
