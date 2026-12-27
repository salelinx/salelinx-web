import { formatBytes } from "./format-bytes";

const NEAR = 75;
const HIGH = 90;

const GB = 1024 ** 3;

// Supabase Pro's included amounts, and Resend's (its paid plans start at 50,000).
const FILES = 100 * GB;
const DATABASE = 8 * GB;
const ACTIVE_USERS = 100_000;
const EMAILS_FREE = 3_000;
const EMAILS_FREE_DAY = 100;
const EMAILS_PAID = 50_000;

export type Failed = { error: string };

export type DatabaseUsage = {
  database_bytes: number;
  file_bytes: number;
  connections: number;
  max_connections: number;
  active_users: number;
  failing_jobs: string[];
  calls: number;
  failed_calls: number;
};

export type SystemStatus = {
  server: { load: number; cores: number; memory_used: number; memory_total: number } | Failed;
  emails: { month: number; today: number | null } | Failed;
};

type EbayRate = { limit?: number; remaining?: number; reset?: string; timeWindow?: number };
export type EbayApi = {
  apiContext?: string;
  apiName?: string;
  apiVersion?: string;
  resources?: { name: string; rates?: EbayRate[] }[];
};
export type QuotaRow = {
  api: string;
  resource: string;
  used: number;
  limit: number;
  percent: number;
  reset?: string;
  timeWindow?: number;
};

export type Limit = {
  service: "Supabase" | "eBay" | "Resend";
  name: string;
  percent: number | null;
  // "8.2 GB of 100 GB", or why it could not be read.
  detail: string;
  fix: string;
  href?: string;
};

export type LimitTone = "ok" | "near" | "high" | "unknown";

export function limitTone(percent: number | null): LimitTone {
  if (percent === null) return "unknown";
  return percent >= HIGH ? "high" : percent >= NEAR ? "near" : "ok";
}

// eBay leaves `rates` out for a resource it has no limit for, so every level is optional.
export function quotaRows(apis: EbayApi[]): QuotaRow[] {
  return apis
    .flatMap((a) =>
      (a.resources ?? []).flatMap((r) =>
        (r.rates ?? []).flatMap(({ limit, remaining, reset, timeWindow }) => {
          if (limit === undefined || remaining === undefined) return [];
          const used = limit - remaining;
          return {
            api: [a.apiContext, a.apiName, a.apiVersion].filter(Boolean).join(" "),
            resource: r.name,
            used,
            limit,
            percent: limit ? (used / limit) * 100 : 0,
            reset,
            timeWindow,
          };
        }),
      ),
    )
    .sort((x, y) => y.percent - x.percent);
}

const count = (n: number) => n.toLocaleString("en-GB");

export function isFailed(x: object): x is Failed {
  return "error" in x;
}

function limit<T extends object>(
  base: Pick<Limit, "service" | "name" | "fix" | "href">,
  source: T | Failed,
  read: (source: T) => [used: number, max: number],
  format: (n: number) => string = count,
): Limit {
  if (isFailed(source)) return { ...base, percent: null, detail: source.error };
  const [used, max] = read(source);
  return {
    ...base,
    percent: max ? (used / max) * 100 : 0,
    detail: `${format(used)} of ${format(max)}`,
  };
}

const SPEND_CAP =
  "Past this, Supabase blocks more use if the spend cap is on, and bills for it if the cap is off.";
const BIGGER_SERVER =
  "Move the project to the next compute size in Supabase. The database restarts to do it.";

export function systemLimits(
  database: DatabaseUsage | Failed,
  status: SystemStatus | Failed,
  ebay: QuotaRow[] | Failed,
): Limit[] {
  const server = isFailed(status) ? status : status.server;
  const emails = isFailed(status) ? status : status.emails;
  const freePlan = !isFailed(emails) && emails.today !== null;
  const busiest = isFailed(ebay) ? ebay : (ebay[0] ?? { error: "eBay sent no limits" });

  const supabase = (name: string, fix: string) => ({ service: "Supabase" as const, name, fix });
  const resend = (name: string) => ({
    service: "Resend" as const,
    name,
    fix: "Move up a Resend plan. Past the limit, sign-up and password emails stop sending.",
  });

  return [
    limit(
      supabase("File storage", `Delete old planner videos, the largest files. ${SPEND_CAP}`),
      database,
      (d) => [d.file_bytes, FILES],
      formatBytes,
    ),
    limit(
      supabase("Database size", SPEND_CAP),
      database,
      (d) => [d.database_bytes, DATABASE],
      formatBytes,
    ),
    limit(supabase("Active users, 30 days", SPEND_CAP), database, (d) => [
      d.active_users,
      ACTIVE_USERS,
    ]),
    limit(supabase("Database connections", BIGGER_SERVER), database, (d) => [
      d.connections,
      d.max_connections,
    ]),
    limit(supabase("CPU cores, 15 minute average", BIGGER_SERVER), server, (s) => [
      s.load,
      s.cores,
    ]),
    limit(
      supabase("Memory", BIGGER_SERVER),
      server,
      (s) => [s.memory_used, s.memory_total],
      formatBytes,
    ),
    limit(
      {
        service: "eBay",
        name: isFailed(busiest) ? "API calls" : `Busiest API: ${busiest.resource}`,
        fix: "Ask eBay for a higher limit in its developer portal (Application Growth Check).",
        href: "/admin/ebay",
      },
      busiest,
      (r) => [r.used, r.limit],
    ),
    limit(resend("Emails this month"), emails, (e) => [
      e.month,
      freePlan ? EMAILS_FREE : EMAILS_PAID,
    ]),
    ...(freePlan
      ? [limit(resend("Emails today"), emails, (e) => [e.today ?? 0, EMAILS_FREE_DAY])]
      : []),
  ].sort((a, b) => (b.percent ?? Infinity) - (a.percent ?? Infinity));
}
