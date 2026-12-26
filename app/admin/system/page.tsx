import Link from "next/link";
import { AdminRefreshButton } from "@/components/admin/AdminRefreshButton";
import { loadSystem, type SystemCheck } from "@/lib/admin/system-data";
import { limitTone, type Limit, type LimitTone } from "@/lib/admin/system-limits";

export const dynamic = "force-dynamic";

const TONE: Record<LimitTone, { label: string; text: string; bar: string }> = {
  ok: { label: "OK", text: "text-emerald-700", bar: "bg-[var(--admin-chart-accent)]" },
  near: { label: "Getting close", text: "text-amber-700", bar: "bg-amber-500" },
  high: { label: "Act now", text: "text-red-600", bar: "bg-red-500" },
  unknown: { label: "Could not read", text: "text-red-600", bar: "" },
};

function CheckRow({ check }: { check: SystemCheck }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm">
      <span className="w-36 shrink-0 font-medium">
        {check.href ? (
          <Link href={check.href} className="underline">
            {check.name}
          </Link>
        ) : (
          check.name
        )}
      </span>
      <span className="min-w-0 flex-1 text-zinc-600">{check.detail}</span>
      <span className={`font-medium ${check.ok ? "text-emerald-700" : "text-red-600"}`}>
        {check.ok ? "OK" : "Problem"}
      </span>
    </li>
  );
}

function LimitRow({ limit }: { limit: Limit }) {
  const state = limitTone(limit.percent);
  const tone = TONE[state];
  const name = `${limit.service}: ${limit.name}`;
  return (
    <li className="px-4 py-3 text-sm">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="min-w-0 flex-1 break-words font-medium">
          {limit.href ? (
            <Link href={limit.href} className="underline">
              {name}
            </Link>
          ) : (
            name
          )}
        </span>
        {limit.percent !== null && (
          <span className="tabular-nums text-zinc-600">{limit.detail}</span>
        )}
        <span className={`w-36 whitespace-nowrap text-right font-medium tabular-nums ${tone.text}`}>
          {limit.percent !== null && `${Math.round(limit.percent)}% `}
          {tone.label}
        </span>
      </div>
      {limit.percent === null ? (
        <p className="mt-1 break-words text-zinc-600">{limit.detail}</p>
      ) : (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-200">
          <div
            className={`h-full rounded-full ${tone.bar}`}
            style={{ width: `${Math.min(limit.percent, 100)}%` }}
          />
        </div>
      )}
      {(state === "near" || state === "high") && (
        <p className="mt-2 text-zinc-800">
          <span className="font-medium">What to do: </span>
          {limit.fix}
        </p>
      )}
    </li>
  );
}

const CARD =
  "divide-y divide-[var(--admin-border)] rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]";

export default async function AdminSystemPage() {
  const { checks, limits } = await loadSystem();
  const attention =
    checks.filter((c) => !c.ok).length +
    limits.filter((l) => limitTone(l.percent) !== "ok").length;

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-12 shrink-0 items-center justify-between gap-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
        <h1 className="text-sm font-semibold">
          System
          <span className="ml-2 font-normal text-zinc-400">
            {attention ? `needs attention: ${attention}` : "all running, no limit is close"}
          </span>
        </h1>
        <AdminRefreshButton />
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        <div className="mx-auto max-w-3xl space-y-6">
          <section>
            <h2 className="mb-2 text-sm font-semibold">Running</h2>
            <ul className={CARD}>
              {checks.map((c) => (
                <CheckRow key={c.name} check={c} />
              ))}
            </ul>
          </section>
          <section>
            <h2 className="mb-2 text-sm font-semibold">Limits, fullest first</h2>
            <ul className={CARD}>
              {limits.map((l) => (
                <LimitRow key={`${l.service} ${l.name}`} limit={l} />
              ))}
            </ul>
            <p className="mt-3 text-sm text-zinc-500">
              Not shown, because only their own dashboards have the figures:{" "}
              <a
                href="https://supabase.com/dashboard/org/_/usage"
                target="_blank"
                rel="noopener"
                className="underline"
              >
                Supabase bandwidth and function calls
              </a>{" "}
              and{" "}
              <a
                href="https://vercel.com/dashboard/usage"
                target="_blank"
                rel="noopener"
                className="underline"
              >
                Vercel usage
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
