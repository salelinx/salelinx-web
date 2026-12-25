import { describe, expect, it } from "vitest";
import { selectAll } from "@/lib/social/data";

const source = (total: number, failAt = -1) => (from: number, to: number) =>
  Promise.resolve(
    from === failAt
      ? { data: null, error: { message: "boom" } }
      : { data: Array.from({ length: Math.max(0, Math.min(total, to + 1) - from) }, (_, i) => from + i), error: null },
  );

describe("selectAll", () => {
  it.each([0, 1, 999, 1000, 1001, 6999, 7000, 7001, 17199])("returns all %i rows once, in order", async (total) => {
    const res = await selectAll<number>(source(total));
    expect(res).toEqual({ data: Array.from({ length: total }, (_, i) => i), error: null });
  });

  it("reports a failed page and keeps only the rows before it", async () => {
    const res = await selectAll<number>(source(5000, 2000));
    expect(res.error).toBe("boom");
    expect(res.data).toHaveLength(2000);
  });
});
