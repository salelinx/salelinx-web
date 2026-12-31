import { createServerClient } from "@/lib/supabase/server";
import {
  EVENTS_ORDER,
  SUBSCRIPTIONS_ORDER,
  USAGE_ORDER,
  USERS_ORDER,
  rpcAll,
} from "@/lib/admin/rpc-all";
import { getTierConfigs } from "@/lib/supabase/tier-config";
import { currentUsagePeriod } from "@/lib/admin/period";
import type { UsagePeriod } from "@/lib/admin/period";
import { capForFeature, percentOfCap } from "@/lib/admin/usage-caps";
import { usageSource, webCounterLimit } from "@/lib/admin/usage-sources";
import { EXTENSION_FEATURES } from "@/lib/admin/extension-features";
import type {
  AdminUsageEventRow,
  AdminUsageRow,
  AdminUserRow,
  AdminSubscriptionRow,
} from "@/lib/types/admin";
import type { UsageTableRow } from "@/components/admin/usage/AdminUsageTable";
import type {
  UserUsageFeatureRow,
  UserUsageGroup,
} from "@/components/admin/usage/AdminUserUsageGroups";
import type { UsageSource } from "@/lib/admin/usage-sources";

// Shared loader for the two usage modules. Both read the SAME usage_counters
// rows for the selected period and differ only in which source they keep and
// how the cap is resolved, so the query work lives here once. The default
// period is the current one (this month + today); the Extension usage page can
// pass a wider range resolved from its URL params.
//
// Every read below still goes through the is_admin()-gated RPCs; splitting the
// page did not add a data path (see docs/ADMIN.md).
export async function loadUsageRows(
  source: UsageSource,
  period: UsagePeriod = currentUsagePeriod(new Date()),
): Promise<{
  rows: UsageTableRow[];
  periodLabel: string;
}> {
  const supabase = await createServerClient();

  // Two sources answer the same question (count per user per feature): the
  // bucketed counters for period keys, or usage_events for a trailing window
  // (migration 017). The event totals are reshaped into the counter row type
  // here so everything below is source-agnostic.
  const usageQuery = period.window
    ? rpcAll<AdminUsageEventRow>(
        supabase,
        "admin_list_usage_events",
        { p_since: period.window.since, p_until: period.window.until },
        EVENTS_ORDER,
      ).then((res) => ({
          data: (res.data ?? []).map(
            (e): AdminUsageRow => ({
              user_id: e.user_id,
              feature: e.feature,
              period_key: "window",
              count: Number(e.count),
              updated_at: e.last_at,
            }),
          ),
        }))
    : rpcAll<AdminUsageRow>(
        supabase,
        "admin_list_usage",
        { p_period_keys: period.keys },
        USAGE_ORDER,
      );

  // These four reads are independent of each other, so they resolve together.
  const [usageRes, usersRes, subsRes, tiers] = await Promise.all([
    usageQuery,
    rpcAll<AdminUserRow>(supabase, "admin_list_users", {}, USERS_ORDER),
    rpcAll<AdminSubscriptionRow>(supabase, "admin_list_subscriptions", {}, SUBSCRIPTIONS_ORDER),
    getTierConfigs(),
  ]);

  const all = usageRes.data ?? [];
  const filtered = all.filter((u) => usageSource(u.feature) === source);

  // A range spans many period keys (and even the current period is a month key
  // plus a day key), so a (user, feature) can come back as several rows. Merge
  // them here: every consumer wants "total in the selected period" per user
  // per feature, and percent-of-cap must be computed on the summed count.
  const mergedByKey = new Map<string, AdminUsageRow>();
  for (const u of filtered) {
    const k = `${u.user_id}:${u.feature}`;
    const existing = mergedByKey.get(k);
    if (existing) {
      existing.count += u.count;
    } else {
      mergedByKey.set(k, { ...u });
    }
  }
  const usage = Array.from(mergedByKey.values()).sort(
    (a, b) => b.count - a.count,
  );

  const users = usersRes.data ?? [];
  const tierByUser: Record<string, string> = {};
  for (const u of users) tierByUser[u.user_id] = u.tier_id ?? "none";

  const subs = subsRes.data ?? [];
  const versionByUser: Record<string, number> = {};
  for (const s of subs) versionByUser[s.user_id] = s.tier_version;

  // Resolve emails only for the users who survived the source filter.
  const emails: Record<string, string> = {};
  const userIds = Array.from(new Set(usage.map((u) => u.user_id)));
  if (userIds.length > 0) {
    const { data: emailRows } = await rpcAll<{ user_id: string; email: string }>(
      supabase,
      "admin_user_emails",
      { p_user_ids: userIds },
      ["user_id"],
    );
    for (const row of emailRows ?? []) {
      emails[row.user_id] = row.email;
    }
  }

  const rows: UsageTableRow[] = usage.map((u) => {
    const tierId = tierByUser[u.user_id] ?? "none";
    const version = versionByUser[u.user_id];
    const tierConfig =
      (version !== undefined &&
        tiers.find((t) => t.tier_id === tierId && t.version === version)) ||
      tiers.find((t) => t.tier_id === tierId) ||
      null;

    // Extension counters are capped by the user's tier. Web counters are capped
    // by a fixed constant in the calling code, identical for every tier, so the
    // tier config is irrelevant to them. Caps are per-period, so a multi-period
    // range carries no cap at all (see UsagePeriod.capped).
    const cap = !period.capped
      ? null
      : source === "web"
        ? webCounterLimit(u.feature)
        : capForFeature(u.feature, tierConfig);

    return {
      key: `${u.user_id}:${u.feature}:${u.period_key}`,
      user_id: u.user_id,
      email: emails[u.user_id] ?? null,
      tier_id: tierId,
      feature: u.feature,
      period_key: u.period_key,
      count: u.count,
      cap,
      percent: percentOfCap(u.count, cap),
    };
  });

  return { rows, periodLabel: period.label };
}

// Grouped loader for the Extension usage page: one entry per user, and inside
// it one row per feature in the FULL extension roster (zero-count rows
// included, so an unused feature reads as "0" rather than being invisible).
// Counters the roster does not know about yet are appended after it, so a new
// extension counter still shows up before this file learns its label.
export async function loadExtensionUsageByUser(period?: UsagePeriod): Promise<{
  groups: UserUsageGroup[];
  periodLabel: string;
}> {
  const { rows, periodLabel } = await loadUsageRows("extension", period);

  // A feature can surface under several period keys (month + many days in a
  // range view); sum them so each (user, feature) renders once.
  const byUser = new Map<string, Map<string, UsageTableRow[]>>();
  for (const r of rows) {
    const features = byUser.get(r.user_id) ?? new Map<string, UsageTableRow[]>();
    const list = features.get(r.feature) ?? [];
    list.push(r);
    features.set(r.feature, list);
    byUser.set(r.user_id, features);
  }

  const rosterOrder = EXTENSION_FEATURES.map((f) => f.counter);

  const groups: UserUsageGroup[] = Array.from(byUser.entries()).map(
    ([userId, features]) => {
      const anyRow = features.values().next().value![0];

      const featureRows: UserUsageFeatureRow[] = [];
      const emit = (counter: string) => {
        const forFeature = features.get(counter) ?? [];
        const count = forFeature.reduce((sum, r) => sum + r.count, 0);
        // The cap was resolved server-side on whichever row exists; a
        // zero-count roster feature has no row, and only the five metered
        // verbs have caps anyway, so null is correct for those.
        const cap = forFeature[0]?.cap ?? null;
        featureRows.push({
          feature: counter,
          count,
          cap,
          percent: percentOfCap(count, cap),
        });
      };
      for (const counter of rosterOrder) emit(counter);
      for (const counter of Array.from(features.keys()).sort()) {
        if (!rosterOrder.includes(counter)) emit(counter);
      }

      return {
        user_id: userId,
        email: anyRow.email,
        tier_id: anyRow.tier_id,
        features: featureRows,
        totalCount: featureRows.reduce((sum, f) => sum + f.count, 0),
        maxPercent: featureRows.reduce<number | null>(
          (max, f) =>
            f.percent === null ? max : Math.max(max ?? 0, f.percent),
          null,
        ),
      };
    },
  );

  groups.sort((a, b) => b.totalCount - a.totalCount);
  return { groups, periodLabel };
}
