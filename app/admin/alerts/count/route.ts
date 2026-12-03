import { NextResponse } from "next/server";
import { loadAdminAlerts } from "@/lib/admin/alerts-data";
import { needsAttention } from "@/lib/admin/alerts";

// How many alerts need attention, for the sidebar badge (AlertsProvider). A
// route rather than a server action because Next runs a page's server actions
// one at a time, and a slow store check should never hold up a save.
//
// proxy.ts already answers 404 here for anyone who is not an admin; this
// answers the same if is_admin() turns the caller down.
export async function GET() {
  const checks = await loadAdminAlerts();
  if (!checks) return new NextResponse(null, { status: 404 });
  return NextResponse.json(
    { count: checks.filter(needsAttention).length },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
