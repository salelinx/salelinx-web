export type TaskReport = {
  id: string;
  user_id: string;
  feature: string;
  reason: string;
  details: Record<string, unknown>;
  app_version: string | null;
  created_at: string;
};

export type TaskReportGroup = {
  key: string;
  feature: string;
  reason: string;
  users: number;
  latest: string;
  reports: TaskReport[];
};

// Item and listing ids differ per report, so they would split one error into many groups.
const errorKey = (r: TaskReport) =>
  `${r.feature}|${r.reason.replace(/\d{5,}/g, "#")}`;

/** Most reported first; reports arrive newest first and keep that order. */
export function groupTaskReports(reports: TaskReport[]): TaskReportGroup[] {
  const groups = new Map<string, TaskReportGroup>();
  for (const r of reports) {
    const key = errorKey(r);
    const g = groups.get(key);
    if (g) g.reports.push(r);
    else
      groups.set(key, {
        key,
        feature: r.feature,
        reason: r.reason,
        users: 0,
        latest: r.created_at,
        reports: [r],
      });
  }
  for (const g of groups.values())
    g.users = new Set(g.reports.map((r) => r.user_id)).size;
  return [...groups.values()].sort(
    (a, b) =>
      b.reports.length - a.reports.length || b.latest.localeCompare(a.latest),
  );
}
