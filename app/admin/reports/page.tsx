import { createServerClient } from "@/lib/supabase/server";
import { groupTaskReports, type TaskReport } from "@/lib/admin/task-reports";
import { AdminReports } from "@/components/admin/reports/AdminReports";

// /admin/reports - failed tasks users reported from the extension's Report
// button (migration 076_task_reports.sql), grouped by error, most reported first.

const LIMIT = 2000;

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("task_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  const reports = (data as TaskReport[] | null) ?? [];

  const emails: Record<string, string> = {};
  const userIds = [...new Set(reports.map((r) => r.user_id))];
  if (userIds.length > 0) {
    const { data: rows } = await supabase.rpc("admin_user_emails", {
      p_user_ids: userIds,
    });
    for (const row of (rows as { user_id: string; email: string }[] | null) ??
      []) {
      emails[row.user_id] = row.email;
    }
  }

  return (
    <AdminReports
      groups={groupTaskReports(reports)}
      total={reports.length}
      capped={reports.length === LIMIT}
      emails={emails}
      error={error?.message ?? null}
    />
  );
}
