import { createServerClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/site";
import { probeSupabase, runProbe, type ProbeResult } from "@/lib/supabase-probes";
import { loadHealthRows } from "./health-data";
import {
  isFailed,
  quotaRows,
  systemLimits,
  type DatabaseUsage,
  type EbayApi,
  type Failed,
  type Limit,
  type QuotaRow,
  type SystemStatus,
} from "./system-limits";

export type SystemCheck = {
  name: string;
  ok: boolean;
  detail: string;
  href?: string;
};

async function callFunction<T>(name: string, body: object): Promise<T | Failed> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (!error && data) return data;
  const status = (error?.context as Response | undefined)?.status;
  return {
    error: status ? `The ${name} function answered ${status}` : `Could not reach the ${name} function`,
  };
}

// Read here, not in the browser, so a blocker matching "ebay" in the URL cannot stop it.
export async function loadEbayQuota(): Promise<QuotaRow[] | Failed> {
  const body = await callFunction<{ rateLimits?: EbayApi[] }>("ebay", { action: "rateLimits" });
  return isFailed(body) ? body : quotaRows(body.rateLimits ?? []);
}

async function loadDatabaseUsage(): Promise<DatabaseUsage | Failed> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("admin_system_usage");
  return error ? { error: "Could not read the database's usage" } : (data as DatabaseUsage);
}

function probeCheck(name: string, probe: ProbeResult): SystemCheck {
  return {
    name,
    ok: probe.ok,
    detail: probe.ok ? `Answered in ${probe.ms} ms` : `Not working: ${probe.detail}`,
  };
}

function scheduledCheck(usage: DatabaseUsage | Failed): SystemCheck {
  const name = "Scheduled jobs";
  if (isFailed(usage)) return { name, ok: false, detail: usage.error };
  const problems = [
    usage.failing_jobs.length > 0 && `Last run failed: ${usage.failing_jobs.join(", ")}`,
    usage.calls === 0 && "No calls in the last 6 hours",
    usage.failed_calls > 0 &&
      `${usage.failed_calls} of ${usage.calls} calls in the last 6 hours failed or took too long to answer`,
  ].filter(Boolean);
  return {
    name,
    ok: problems.length === 0,
    detail: problems.join(". ") || `${usage.calls} calls in the last 6 hours, all answered`,
  };
}

export async function loadSystem(): Promise<{ checks: SystemCheck[]; limits: Limit[] }> {
  const [site, [auth, rest], usage, status, ebay, health] = await Promise.all([
    runProbe("site", SITE_URL, {}, (s) => s === 200),
    probeSupabase(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    ),
    loadDatabaseUsage(),
    callFunction<SystemStatus>("admin-system-status", {}),
    loadEbayQuota(),
    loadHealthRows(24),
  ]);

  const { brokenCount, warnCount, reporting } = health;
  return {
    checks: [
      probeCheck("Website", site),
      probeCheck("Sign-in", auth),
      probeCheck("Database", rest),
      scheduledCheck(usage),
      {
        name: "Marketplaces",
        ok: reporting && brokenCount === 0,
        detail: reporting
          ? `${brokenCount} broken and ${warnCount} degraded endpoints in the last 24 hours`
          : "No reports from the extension in the last 24 hours",
        href: "/admin/health",
      },
    ],
    limits: systemLimits(usage, status, ebay),
  };
}
