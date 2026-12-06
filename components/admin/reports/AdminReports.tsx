"use client";

import { useState } from "react";
import { AdminRefreshButton } from "@/components/admin/AdminRefreshButton";
import { UserEmailLink } from "@/components/admin/UserEmailLink";
import { LocalTime } from "@/components/admin/social/LocalTime";
import type { TaskReportGroup } from "@/lib/admin/task-reports";

type Props = {
  groups: TaskReportGroup[];
  total: number;
  capped: boolean;
  emails: Record<string, string>;
  error: string | null;
};

export function AdminReports({ groups, total, capped, emails, error }: Props) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-12 shrink-0 items-center justify-between gap-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
        <h1 className="text-sm font-semibold">
          Reports
          <span className="ml-2 font-normal text-zinc-400">
            {total}
            {capped ? "+" : ""} reports, {groups.length} errors, last 90 days
          </span>
        </h1>
        <AdminRefreshButton />
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        {error ? (
          <p className="px-4 py-8 text-sm text-red-600">{error}</p>
        ) : groups.length === 0 ? (
          <p className="px-4 py-8 text-sm text-zinc-500">
            No failed tasks reported.
          </p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-[var(--admin-surface)] text-left text-xs text-zinc-500">
              <tr className="border-b border-[var(--admin-border)]">
                <th className="px-3 py-2 font-medium">Reports</th>
                <th className="px-3 py-2 font-medium">Users</th>
                <th className="px-3 py-2 font-medium">Task</th>
                <th className="px-3 py-2 font-medium">Error</th>
                <th className="px-3 py-2 font-medium">Latest</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <GroupRows
                  key={g.key}
                  group={g}
                  emails={emails}
                  open={open === g.key}
                  onToggle={() => setOpen(open === g.key ? null : g.key)}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function GroupRows({
  group: g,
  emails,
  open,
  onToggle,
}: {
  group: TaskReportGroup;
  emails: Record<string, string>;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className="cursor-pointer border-b border-[var(--admin-border)] align-top hover:bg-zinc-50"
      >
        <td className="px-3 py-2 font-semibold tabular-nums">
          {g.reports.length}
        </td>
        <td className="px-3 py-2 tabular-nums text-zinc-500">{g.users}</td>
        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
          {g.feature}
        </td>
        <td className="px-3 py-2 text-zinc-700">{g.reason || "-"}</td>
        <td className="whitespace-nowrap px-3 py-2 text-zinc-500">
          <LocalTime iso={g.latest} />
        </td>
      </tr>
      {open &&
        g.reports.map((r) => (
          <tr
            key={r.id}
            className="border-b border-[var(--admin-border)] bg-zinc-50 align-top"
          >
            <td className="px-3 py-2" />
            <td colSpan={2} className="px-3 py-2 text-xs">
              <UserEmailLink userId={r.user_id} email={emails[r.user_id]} />
              <div className="text-zinc-400">v{r.app_version ?? "?"}</div>
            </td>
            <td className="px-3 py-2">
              <div className="text-xs text-zinc-700">{r.reason}</div>
              <pre className="mt-1 max-w-xl whitespace-pre-wrap break-all font-mono text-[11px] text-zinc-500">
                {JSON.stringify(r.details, null, 2)}
              </pre>
            </td>
            <td className="whitespace-nowrap px-3 py-2 text-xs text-zinc-500">
              <LocalTime iso={r.created_at} />
            </td>
          </tr>
        ))}
    </>
  );
}
