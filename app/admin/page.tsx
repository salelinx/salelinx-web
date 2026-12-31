import { createServerClient } from "@/lib/supabase/server";
import { SUBSCRIPTIONS_ORDER, USERS_ORDER, rpcAll } from "@/lib/admin/rpc-all";
import type { AdminSubscriptionRow, AdminAuditRow, AdminUserRow } from "@/lib/types/admin";
import { countAccountsByPlan } from "@/lib/admin/account-plan";
import { loadOpenTicketCounts } from "@/lib/admin/needs-reply";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { loadHealthRows } from "@/lib/admin/health-data";
import { resolveAdoptionWindow } from "@/lib/admin/adoption";
import { loadAdoptionReport } from "@/lib/admin/adoption-data";

// /admin home dashboard. The admin layout has already gated access (and RLS /
// the is_admin()-gated RPCs gate the reads below regardless). We gather a few
// cheap summaries - open + needs-reply tickets, subscriber/tier counts, the
// latest audit entries - and render link-out cards. All reads are read-only.

export default async function AdminHomePage() {
  const supabase = await createServerClient();

  // Independent reads: tickets, subscriptions and the audit log do not depend
  // on each other, so they resolve together instead of in series.
  const now = new Date();
  const [ticketCounts, subsRes, usersRes, auditRes, health, adoption] = await Promise.all([
    loadOpenTicketCounts(supabase),
    rpcAll<AdminSubscriptionRow>(supabase, "admin_list_subscriptions", {}, SUBSCRIPTIONS_ORDER),
    rpcAll<AdminUserRow>(supabase, "admin_list_users", {}, USERS_ORDER),
    supabase
      .from("admin_audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10),
    // Marketplace health, so a breakage is visible on the landing page rather
    // than only to someone who thought to open /admin/health. Fails soft to an
    // all-unknown rollup, matching the module itself.
    loadHealthRows(24),
    // This month's feature adoption, so "what are people using" is one glance
    // away. Same bounded read as /admin/usage/features with the default window.
    loadAdoptionReport(resolveAdoptionWindow({}, now)),
  ]);

  const openTickets = ticketCounts?.open ?? 0;
  const needsReply = ticketCounts?.needsReply ?? 0;

  // Subscriptions: total + a per-tier breakdown, via the is_admin()-gated RPC
  // (the subscriptions table is own-row-only under RLS).
  const subs = subsRes.data ?? [];
  const activeSubs = subs.filter((s) => s.status === "active").length;

  // Accounts by the plan they are on now, one per account: a tier, Free (no
  // plan but using the extension) or None. Counting subscription rows instead
  // left out every account without a plan: one that never trialed has no
  // row, and an ended trial or plan kept counting under its old tier.
  const users = usersRes.data ?? [];
  const planCounts = countAccountsByPlan(users);

  // Recent audit entries (admin_audit_log has an is_admin() SELECT policy).
  const recentAudit = (auditRes.data as AdminAuditRow[] | null) ?? [];

  // Resolve actor emails for the recent audit entries.
  const actorIds = Array.from(
    new Set(
      recentAudit
        .map((a) => a.actor_id)
        .filter((id): id is string => id !== null),
    ),
  );
  const actorEmails: Record<string, string> = {};
  if (actorIds.length > 0) {
    const { data: emailRows } = await supabase.rpc("admin_user_emails", {
      p_user_ids: actorIds,
    });
    for (const row of (emailRows as
      { user_id: string; email: string }[] | null) ?? []) {
      actorEmails[row.user_id] = row.email;
    }
  }

  return (
    <AdminDashboard
      openTickets={openTickets}
      needsReply={needsReply}
      totalSubscriptions={subs.length}
      activeSubscriptions={activeSubs}
      planCounts={planCounts}
      recentAudit={recentAudit}
      actorEmails={actorEmails}
      features={health.features}
      healthReporting={health.reporting}
      adoption={{
        monthLabel: adoption.window.label,
        activeUsers: adoption.activeUsers,
        activeDelta:
          adoption.compareActiveUsers === null
            ? null
            : adoption.activeUsers - adoption.compareActiveUsers,
        topFeatures: adoption.features
          .filter((f) => f.users > 0)
          .slice(0, 3)
          .map((f) => ({ label: f.label, users: f.users })),
        unusedFeatures: adoption.featuresTotal - adoption.featuresUsed,
      }}
    />
  );
}
