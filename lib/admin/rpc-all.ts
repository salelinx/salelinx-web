// Reads every row of a list RPC. The API returns at most 1,000 rows per request
// and says nothing when it stops there, so a list with one row per user (or per
// user per feature) read in one go comes back short once it grows past that.
import type { SupabaseClient } from "@supabase/supabase-js";

const PAGE = 1000;
// Each page runs the whole function again, so not all of them at once.
const PARALLEL = 5;

export type RpcAll<T> = { data: T[] | null; error: { message: string } | null };

// `order` lists the sort columns, "-" in front for descending. Together they
// must be unique per row: pages would overlap otherwise, and a row that moves to
// another page mid-read is dropped by that key instead of counted twice.
export async function rpcAll<T extends object>(
  supabase: SupabaseClient,
  fn: string,
  args: Record<string, unknown>,
  order: string[],
  pageSize = PAGE,
): Promise<RpcAll<T>> {
  const columns = order.map((o) => o.replace(/^-/, ""));
  const page = (from: number, size: number, count?: "exact") => {
    let query = supabase.rpc(fn, args, count && { count });
    order.forEach((o, i) => {
      query = query.order(columns[i], { ascending: !o.startsWith("-") });
    });
    return query.range(from, from + size - 1);
  };

  const first = await page(0, pageSize, "exact");
  if (first.error) return { data: null, error: first.error };
  const rows = (first.data ?? []) as T[];
  const total = first.count;
  if (total === null) {
    return { data: null, error: { message: `${fn} came back without a total` } };
  }
  if (rows.length >= total) return { data: rows, error: null };

  // A server limit below pageSize shows up as a short first page.
  const step = rows.length;
  if (step === 0) {
    return { data: null, error: { message: `${fn} came back empty of ${total}` } };
  }
  const starts: number[] = [];
  for (let from = step; from < total; from += step) starts.push(from);
  for (let i = 0; i < starts.length; i += PARALLEL) {
    const pages = await Promise.all(
      starts.slice(i, i + PARALLEL).map((from) => page(from, step)),
    );
    for (const p of pages) {
      if (p.error) return { data: null, error: p.error };
      rows.push(...((p.data ?? []) as T[]));
    }
  }

  const byKey = new Map<string, T>();
  for (const row of rows) {
    const values = row as Record<string, unknown>;
    byKey.set(JSON.stringify(columns.map((c) => values[c])), row);
  }
  return { data: [...byKey.values()], error: null };
}

// The lists read from more than one place, newest first as the functions sort.
export const USERS_ORDER = ["-created_at", "user_id"];
export const SUBSCRIPTIONS_ORDER = ["-updated_at", "id"];
export const EVENTS_ORDER = ["-count", "user_id", "feature"];
// By key, not count: counts change while the pages are being read.
export const USAGE_ORDER = ["user_id", "feature", "period_key"];
export const RECIPIENTS_ORDER = ["announcement_id", "email"];
