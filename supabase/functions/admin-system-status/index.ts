// deno-lint-ignore-file
import { createClient } from "jsr:@supabase/supabase-js@2";
import { requireAdmin } from "../_shared/admin-gate.ts";
import { corsHeaders as sharedCorsHeaders } from "../_shared/security.ts";
import { emailUsage, serverLoad } from "./status.ts";

const corsHeaders = sharedCorsHeaders();
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function readServer() {
  const res = await fetch(`${SUPABASE_URL}/customer/v1/privileged/metrics`, {
    headers: { Authorization: `Basic ${btoa(`service_role:${SERVICE_ROLE_KEY}`)}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Supabase metrics answered ${res.status}`);
  return serverLoad(await res.text());
}

async function readEmails() {
  const key = Deno.env.get("RESEND_STATUS_API_KEY") ?? Deno.env.get("RESEND_API_KEY");
  const res = await fetch("https://api.resend.com/emails?limit=1", {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(15_000),
  });
  // The body names a recipient, so it is dropped unread.
  await res.body?.cancel();
  return emailUsage(res.status, res.headers);
}

async function orError<T>(name: string, read: Promise<T>): Promise<T | { error: string }> {
  try {
    return await read;
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`[admin-system-status] ${name}: ${error}`);
    return { error };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  const gate = await requireAdmin(req, createClient(SUPABASE_URL, SERVICE_ROLE_KEY), corsHeaders);
  if (gate instanceof Response) return gate;

  const [server, emails] = await Promise.all([
    orError("server", readServer()),
    orError("emails", readEmails()),
  ]);
  return new Response(JSON.stringify({ server, emails }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
