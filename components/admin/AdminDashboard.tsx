import Link from "next/link";
import type { AdminAuditRow } from "@/lib/types/admin";
import type { FeatureStatus } from "@/lib/admin/feature-status";
import { FeatureStatusGrid } from "@/components/admin/health/FeatureStatusGrid";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminRefreshButton } from "@/components/admin/AdminRefreshButton";
import { UserEmailLink } from "@/components/admin/UserEmailLink";
import { LatestPayments } from "@/components/admin/LatestPayments";
import { FREE_PLAN, NO_PLAN, planLabel } from "@/lib/admin/account-plan";

// The /admin home dashboard. Pure presentation (server component): summary
// cards that link into each live module, plus a recent-activity list from the
// audit log. No interactivity beyond links. The one exception is
// LatestPayments, a client component that loads its own rows from Stripe after
// render so the rest of the page never waits on it.

type Props = {
  openTickets: number;
  needsReply: number;
  totalSubscriptions: number;
  activeSubscriptions: number;
  // Every account by the plan it is on now, in ladder order: None, Free, then
  // the tiers (lib/admin/account-plan.ts).
  planCounts: [string, number][];
  recentAudit: AdminAuditRow[];
  actorEmails: Record<string, string>;
  features: FeatureStatus[];
  healthReporting: boolean;
  // This month's feature adoption summary (lib/admin/adoption.ts); the module
  // itself is /admin/usage/features.
  adoption: {
    monthLabel: string;
    activeUsers: number;
    activeDelta: number | null;
    topFeatures: { label: string; users: number }[];
    unusedFeatures: number;
  };
};

const PLAN_HINTS: Record<string, string> = {
  [FREE_PLAN]: "No plan, and has used the extension since having none",
  [NO_PLAN]: "No plan, and has not used the extension since signing up or since the plan ended",
};

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AdminDashboard({
  openTickets,
  needsReply,
  totalSubscriptions,
  activeSubscriptions,
  planCounts,
  recentAudit,
  actorEmails,
  features,
  healthReporting,
  adoption,
}: Props) {
  // Shown in the collapsed header, so a breakage is visible without opening it.
  const healthBroken = features.filter((f) => f.status === "broken").length;
  const healthDegraded = features.filter((f) => f.status === "warn").length;

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
        <h1 className="text-sm font-semibold">Overview</h1>
        <div className="ml-auto">
          <AdminRefreshButton />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card href="/admin/usage/features" label="Feature adoption">
              <p className="text-2xl font-semibold tabular-nums">
                {adoption.activeUsers}
                <span className="ml-1.5 text-xs font-normal text-zinc-500">
                  active {adoption.monthLabel}
                  {adoption.activeDelta !== null && adoption.activeDelta !== 0 && (
                    <span
                      className={
                        "ml-1 font-medium " +
                        (adoption.activeDelta > 0
                          ? "text-emerald-700"
                          : "text-red-600")
                      }
                    >
                      {adoption.activeDelta > 0 ? "+" : "-"}
                      {Math.abs(adoption.activeDelta)}
                    </span>
                  )}
                </span>
              </p>
              {adoption.topFeatures.length === 0 ? (
                <p className="mt-1 text-xs text-zinc-500">
                  No extension activity yet this month.
                </p>
              ) : (
                <ul className="mt-1 space-y-0.5">
                  {adoption.topFeatures.map((f) => (
                    <li
                      key={f.label}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="truncate text-zinc-700">{f.label}</span>
                      <span className="ml-2 font-mono text-zinc-900">
                        {f.users}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {adoption.unusedFeatures > 0 && (
                <p className="mt-1 text-xs font-medium text-amber-700">
                  {adoption.unusedFeatures} unused
                </p>
              )}
            </Card>
            <StatCard
              href="/admin/support"
              label="Open tickets"
              value={openTickets}
              hint={
                needsReply > 0
                  ? `${needsReply} awaiting your reply`
                  : "All caught up"
              }
              accent={needsReply > 0}
            />
            <StatCard
              href="/admin/users"
              label="Active subscriptions"
              value={activeSubscriptions}
              hint={`${totalSubscriptions} total`}
            />
            <Card href="/admin/users" label="Accounts by plan">
              {planCounts.length === 0 ? (
                <p className="text-sm text-zinc-500">No accounts yet.</p>
              ) : (
                <ul className="space-y-1">
                  {planCounts.map(([plan, count]) => (
                    <li
                      key={plan}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-zinc-700" title={PLAN_HINTS[plan]}>
                        {planLabel(plan)}
                      </span>
                      <span className="font-mono text-zinc-900">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <LatestPayments />

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <NavCard
              href="/admin/users"
              label="Users"
              hint="Browse the roster"
            />
            <NavCard
              href="/admin/usage"
              label="Usage"
              hint="Consumption this period"
            />
            <NavCard
              href="/admin/audit"
              label="Audit log"
              hint="Admin actions"
            />
          </div>

          <section className="mt-6 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] px-4 py-2.5">
              <h2 className="text-sm font-semibold">Recent admin activity</h2>
              <Link
                href="/admin/audit"
                className="text-xs text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline"
              >
                View all
              </Link>
            </div>
            {recentAudit.length === 0 ? (
              <p className="px-4 py-6 text-sm text-zinc-500">
                No admin actions recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--admin-border)]">
                {recentAudit.map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-4 py-2 text-sm"
                  >
                    <span className="font-mono text-xs text-zinc-700">
                      {a.action}
                    </span>
                    {a.target_id && (
                      <span className="font-mono text-xs text-zinc-400">
                        {a.target_table ? `${a.target_table}:` : ""}
                        {a.target_id}
                      </span>
                    )}
                    <span className="ml-auto text-xs text-zinc-500">
                      {a.actor_id ? (
                        <UserEmailLink
                          userId={a.actor_id}
                          email={actorEmails[a.actor_id]}
                          className=""
                          fallbackClassName=""
                        />
                      ) : (
                        "Deleted admin"
                      )}{" "}
                      | {formatWhen(a.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Below the summaries and collapsed by default: the grid is tall,
              and this page is read top-down for tickets and subscriptions. The
              detail lives at /admin/health; this is a glance, not the module. */}
          {healthReporting && (
            <div className="mt-6 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <AdminSection
                storageKey="overview-health"
                title="Marketplace feature status"
                defaultOpen={false}
                summary={
                  healthBroken > 0
                    ? `${healthBroken} broken`
                    : healthDegraded > 0
                      ? `${healthDegraded} degraded`
                      : "All operational"
                }
              >
                <FeatureStatusGrid features={features} />
                {/* Link lives INSIDE the panel, not in the header: the header
                    is a <button>, and nesting an anchor in it is invalid and
                    swallows the click. */}
                <div className="px-4 pb-3">
                  <Link
                    href="/admin/health"
                    className="text-xs text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline"
                  >
                    Open endpoint health
                  </Link>
                </div>
              </AdminSection>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  href,
  label,
  value,
  hint,
  accent,
}: {
  href: string;
  label: string;
  value: number;
  hint: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 transition-colors hover:border-zinc-300"
    >
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p
        className={
          accent
            ? "mt-1 text-xs font-medium text-amber-700"
            : "mt-1 text-xs text-zinc-500"
        }
      >
        {hint}
      </p>
    </Link>
  );
}

function Card({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 transition-colors hover:border-zinc-300"
    >
      <p className="mb-2 text-xs font-medium text-zinc-500">{label}</p>
      {children}
    </Link>
  );
}

function NavCard({
  href,
  label,
  hint,
}: {
  href: string;
  label: string;
  hint: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3 transition-colors hover:border-zinc-300"
    >
      <div>
        <p className="text-sm font-medium text-zinc-900">{label}</p>
        <p className="text-xs text-zinc-500">{hint}</p>
      </div>
      <span aria-hidden className="text-zinc-400">
        &rarr;
      </span>
    </Link>
  );
}
