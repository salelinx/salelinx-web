import { notFound } from "next/navigation";
import { loadAdminAlerts } from "@/lib/admin/alerts-data";
import { needsAttention, type AlertCheck } from "@/lib/admin/alerts";

// /admin/alerts - things that need someone to act, one card per check, with
// what to do. The checks live in lib/admin/alerts.ts and alerts-data.ts; the
// sidebar badge counts the same list (AlertsProvider). See docs/ADMIN.md
// "Alerts".

const TONE: Record<AlertCheck["status"], { card: string; label: string; text: string }> = {
  alert: {
    card: "border-amber-300 bg-amber-50",
    label: "Needs action",
    text: "text-amber-700",
  },
  error: {
    card: "border-red-300 bg-red-50",
    label: "Check failed",
    text: "text-red-700",
  },
  ok: {
    card: "border-[var(--admin-border)] bg-[var(--admin-surface)]",
    label: "OK",
    text: "text-emerald-700",
  },
};

function CheckCard({ check }: { check: AlertCheck }) {
  const tone = TONE[check.status];
  return (
    <li className={`rounded-lg border p-4 ${tone.card}`}>
      <p className="text-xs text-zinc-500">
        {check.name}
        <span className={`ml-2 font-medium ${tone.text}`}>{tone.label}</span>
      </p>
      <p className="mt-1 text-sm font-semibold">{check.title}</p>
      <p className="mt-1 text-sm text-zinc-600">{check.detail}</p>
      {check.fix && needsAttention(check) && (
        <p className="mt-2 text-sm text-zinc-800">
          <span className="font-medium">What to do: </span>
          {check.fix}
        </p>
      )}
      {check.link && (
        // A plain <a>: the public site is a separate <html> root from /admin.
        <a
          href={check.link.href}
          target="_blank"
          rel="noopener"
          className="mt-2 inline-block text-sm text-zinc-500 underline hover:text-zinc-800"
        >
          {check.link.label}
        </a>
      )}
    </li>
  );
}

export default async function AdminAlertsPage() {
  const checks = await loadAdminAlerts();
  if (!checks) notFound();

  const open = checks.filter(needsAttention);
  const clear = checks.filter((c) => !needsAttention(c));

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-12 shrink-0 items-center border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
        <h1 className="text-sm font-semibold">
          Alerts
          <span className="ml-2 font-normal text-zinc-400">
            {open.length === 0
              ? "nothing needs attention"
              : open.length === 1
                ? "1 needs attention"
                : `${open.length} need attention`}
          </span>
        </h1>
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        <div className="mx-auto max-w-2xl space-y-6">
          {open.length > 0 && (
            <ul className="space-y-3">
              {open.map((check) => (
                <CheckCard key={check.key} check={check} />
              ))}
            </ul>
          )}
          {clear.length > 0 && (
            <section>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                All clear
              </h2>
              <ul className="space-y-3">
                {clear.map((check) => (
                  <CheckCard key={check.key} check={check} />
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
