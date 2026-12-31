// The API stops at 1,000 rows without saying so (lib/admin/rpc-all.ts), so
// what is pinned here is that a longer list comes back whole or as an error,
// never short.
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { rpcAll } from "@/lib/admin/rpc-all";

type Row = { id: string; n: number };
type Call = { from: number; to: number; count: boolean; order: [string, boolean][] };

// A server holding `rows`, returning at most `max` of them per request.
function server(
  rows: Row[],
  opts: { max?: number; failFrom?: number; total?: null; shift?: boolean } = {},
) {
  const calls: Call[] = [];
  const client = {
    rpc(_fn: string, _args: object, options?: { count?: string }) {
      const order: [string, boolean][] = [];
      const query = {
        order(column: string, o: { ascending: boolean }) {
          order.push([column, o.ascending]);
          return query;
        },
        async range(from: number, to: number) {
          calls.push({ from, to, count: options?.count === "exact", order });
          if (opts.failFrom !== undefined && from >= opts.failFrom) {
            return { data: null, error: { message: "boom" }, count: null };
          }
          // A row added at the front after the first page moves the rest along.
          const list = opts.shift && from > 0 ? [{ id: "new", n: 0 }, ...rows] : rows;
          return {
            data: list.slice(from, Math.min(to + 1, from + (opts.max ?? 1000))),
            error: null,
            count: options?.count === "exact" && opts.total !== null ? rows.length : null,
          };
        },
      };
      return query;
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}

const make = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: `r${i}`, n: i }));

describe("rpcAll", () => {
  it("reads a short list in one request", async () => {
    const { client, calls } = server(make(3));
    expect((await rpcAll<Row>(client, "f", {}, ["id"])).data).toHaveLength(3);
    expect(calls).toHaveLength(1);
  });

  it("does not ask again for exactly one full page", async () => {
    const { client, calls } = server(make(1000));
    expect((await rpcAll<Row>(client, "f", {}, ["id"])).data).toHaveLength(1000);
    expect(calls).toHaveLength(1);
  });

  it("returns every row of a long list, in order, sorted the same on every page", async () => {
    const rows = make(7345);
    const { client, calls } = server(rows);
    expect((await rpcAll<Row>(client, "f", {}, ["-n", "id"])).data).toEqual(rows);
    expect(calls).toHaveLength(8);
    for (const c of calls) expect(c.order).toEqual([["n", false], ["id", true]]);
  });

  it("follows a server limit smaller than the page it asked for", async () => {
    const rows = make(1234);
    const { client } = server(rows, { max: 500 });
    expect((await rpcAll<Row>(client, "f", {}, ["id"])).data).toEqual(rows);
  });

  it("counts a row once when the list moves between pages", async () => {
    const rows = make(2500);
    const { client } = server(rows, { shift: true });
    const { data } = await rpcAll<Row>(client, "f", {}, ["id"]);
    expect(new Set(data!.map((r) => r.id)).size).toBe(data!.length);
    for (const r of rows.slice(0, 2499)) expect(data).toContainEqual(r);
  });

  it("gives an error, not part of the list, when a page fails or the total is missing", async () => {
    const failed = await rpcAll<Row>(server(make(2500), { failFrom: 2000 }).client, "f", {}, ["id"]);
    expect(failed).toEqual({ data: null, error: { message: "boom" } });
    const untold = await rpcAll<Row>(server(make(5), { total: null }).client, "f", {}, ["id"]);
    expect(untold.data).toBeNull();
    expect(untold.error).not.toBeNull();
  });
});
