import { loadEbayQuota } from "@/lib/admin/system-data";
import { isFailed } from "@/lib/admin/system-limits";

function windowLabel(seconds: number): string {
  return seconds % 3600 === 0 ? `${seconds / 3600}h` : `${Math.round(seconds / 60)}m`;
}

export default async function AdminEbayQuotaPage() {
  const quota = await loadEbayQuota();

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-12 shrink-0 items-center border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
        <h1 className="text-sm font-semibold">
          eBay quota
          <span className="ml-2 font-normal text-zinc-400">shared by every user, busiest first</span>
        </h1>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        {isFailed(quota) ? (
          <p className="px-4 py-8 text-sm text-red-600">{quota.error}</p>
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
              {quota.map((r) => (
                <tr
                  key={`${r.api} ${r.resource} ${r.timeWindow}`}
                  className="border-b border-[var(--admin-border)] hover:bg-zinc-50"
                >
                  <td className="whitespace-nowrap px-3 py-2 text-zinc-600">{r.api}</td>
                  <td className="px-3 py-2 font-mono text-xs text-zinc-800">{r.resource}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums">{r.used.toLocaleString("en-GB")}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums text-zinc-500">
                    {r.limit.toLocaleString("en-GB")}
                  </td>
                  <td
                    className={
                      "whitespace-nowrap px-3 py-2 font-medium tabular-nums " +
                      (r.percent >= 90 ? "text-red-600" : r.percent >= 75 ? "text-amber-700" : "text-zinc-600")
                    }
                  >
                    {Math.round(r.percent)}%
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-zinc-500">{r.timeWindow ? windowLabel(r.timeWindow) : "-"}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-zinc-500">
                    {r.reset
                      ? new Date(r.reset).toLocaleString("en-GB", { timeZone: "Europe/London" })
                      : "-"}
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
