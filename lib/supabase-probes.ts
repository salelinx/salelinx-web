/** Per-probe timeout. Do not lower: at 5s this sat under PostgREST's own
 *  schema reload (measured peak 5.4s on Nano compute), so a healthy database
 *  timed out here and the watchdog restarted production seven times on
 *  2026-09-22. scripts/supabase-watchdog.mjs waits longer still. */
const PROBE_TIMEOUT_MS = 10_000;

/** Sent to /token deliberately. It is not a credential and never matches a
 *  real token; the point is to make auth perform a database lookup and tell us
 *  it found nothing. */
const SENTINEL_REFRESH_TOKEN = "salelinx-healthcheck-not-a-real-token";

export interface ProbeResult {
  name: string;
  ok: boolean;
  /** HTTP status the probe saw, or null if it never got one (timeout, DNS). */
  status: number | null;
  ms: number;
  /** Short failure reason. Never contains keys, tokens or response bodies. */
  detail?: string;
}

export async function runProbe(
  name: string,
  url: string,
  init: RequestInit,
  isHealthy: (status: number) => boolean,
): Promise<ProbeResult> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
    const ms = Date.now() - started;
    const ok = isHealthy(res.status);
    return ok
      ? { name, ok, status: res.status, ms }
      : {
          name,
          ok,
          status: res.status,
          ms,
          detail: `unexpected status ${res.status}`,
        };
  } catch (err) {
    // An abort here is the signal, not an error to swallow: a probe that never
    // came back within 5s is precisely the outage symptom.
    const aborted = err instanceof Error && err.name === "AbortError";
    return {
      name,
      ok: false,
      status: null,
      ms: Date.now() - started,
      detail: aborted
        ? `timeout after ${PROBE_TIMEOUT_MS}ms`
        : "request failed",
    };
  } finally {
    clearTimeout(timer);
  }
}

/** What each probe proves, and why a 400 is healthy: app/api/health/supabase/route.ts. */
export function probeSupabase(baseUrl: string, anonKey: string): Promise<ProbeResult[]> {
  return Promise.all([
    runProbe(
      "auth_token_refresh",
      `${baseUrl}/auth/v1/token?grant_type=refresh_token`,
      {
        method: "POST",
        headers: { apikey: anonKey, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: SENTINEL_REFRESH_TOKEN }),
      },
      (status) => status === 400,
    ),
    runProbe(
      "rest_read",
      `${baseUrl}/rest/v1/tier_limits?select=tier_id&limit=1`,
      { method: "GET", headers: { apikey: anonKey } },
      (status) => status === 200,
    ),
  ]);
}
