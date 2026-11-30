"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";

type Rate = { limit: number; remaining: number; reset: string; timeWindow: number };
type Api = {
  apiContext: string;
  apiName: string;
  apiVersion: string;
  resources: { name: string; rates: Rate[] }[];
};
type Row = Rate & { api: string; resource: string; used: number; percent: number };

function windowLabel(seconds: number): string {
  return seconds % 3600 === 0 ? `${seconds / 3600}h` : `${Math.round(seconds / 60)}m`;
}

export default function AdminEbayQuotaPage() {
  const [state, setState] = useState<{ rows: Row[] } | { error: string } | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = createBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return setState({ error: "Sign in again to load the eBay quota." });
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ebay`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action: "rateLimits" }),
        });
        const body = (await res.json().catch(() => null)) as { rateLimits?: Api[] } | null;
        if (!res.ok || !body?.rateLimits) return setState({ error: "Could not load the quota from eBay." });
        const rows = body.rateLimits.flatMap((a) =>
          a.resources.flatMap((r) =>
            r.rates.map((rate) => {
              const used = rate.limit - rate.remaining;
              return {
                ...rate,
                api: `${a.apiContext} ${a.apiName} ${a.apiVersion}`,
                resource: r.name,
                used,
                percent: rate.limit ? (used / rate.limit) * 100 : 0,
              };
            }),
          ),
        );
        setState({ rows: rows.sort((x, y) => y.percent - x.percent) });
      } catch {
        setState({ error: "Could not reach the ebay function." });
      }
    })();
  }, []);

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-12 shrink-0 items-center border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
        <h1 className="text-sm font-semibold">
          eBay quota
          <span className="ml-2 font-normal text-zinc-400">shared by every user, busiest first</span>
        </h1>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        {state === null ? (
          <p className="px-4 py-8 text-sm text-zinc-500">Loading from eBay...</p>
        ) : "error" in state ? (
          <p className="px-4 py-8 text-sm text-red-600">{state.error}</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-[var(--admin-surface)] text-left text-xs text-zinc-500">
              <tr className="border-b border-[var(--admin-border)]">
                <th className="px-3 py-2 font-medium">API</th>
                <th className="px-3 py-2 font-medium">Resource</th>
                <th className="px-3 py-2 font-medium">Used</th>
                <th className="px-3 py-2 font-medium">Limit</th>
                <th className="px-3 py-2 font-medium">Used %</th>
                <th className="px-3 py-2 font-medium">Window</th>
                <th className="px-3 py-2 font-medium">Resets</th>
              </tr>
            </thead>
            <tbody>
              {state.rows.map((r) => (
                <tr
                  key={`${r.api} ${r.resource} ${r.timeWindow}`}
                  className="border-b border-[var(--admin-border)] hover:bg-zinc-50"
                >
                  <td className="whitespace-nowrap px-3 py-2 text-zinc-600">{r.api}</td>
                  <td className="px-3 py-2 font-mono text-xs text-zinc-800">{r.resource}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums">{r.used.toLocaleString()}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums text-zinc-500">
                    {r.limit.toLocaleString()}
                  </td>
                  <td
                    className={
                      "whitespace-nowrap px-3 py-2 font-medium tabular-nums " +
                      (r.percent >= 90 ? "text-red-600" : r.percent >= 75 ? "text-amber-700" : "text-zinc-600")
                    }
                  >
                    {Math.round(r.percent)}%
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-zinc-500">{windowLabel(r.timeWindow)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-zinc-500">
                    {new Date(r.reset).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
