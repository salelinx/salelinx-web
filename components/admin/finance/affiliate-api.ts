"use client";

import { createBrowserClient } from "@/lib/supabase/client";

// The browser side of the admin-affiliates Edge Function: adding an affiliate
// and switching one on or off, the two writes that need Stripe. Sends the
// admin's own access token; the function runs the shared admin gate (AAL2
// plus admin_users) before touching anything.

export type AffiliateFunctionResult = { ok: boolean; id?: string; error?: string };

export async function callAffiliatesFunction(
  body: Record<string, unknown>,
): Promise<AffiliateFunctionResult> {
  const supabase = createBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return { ok: false, error: "not authorized" };

  let res: Response;
  try {
    res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-affiliates`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(body),
      },
    );
  } catch {
    return { ok: false, error: "Could not reach the admin-affiliates function." };
  }

  let answer: { ok?: boolean; id?: string; error?: string } = {};
  try {
    answer = await res.json();
  } catch {
    // A non-JSON body (the gate's plain 401 or 403): keep the status.
  }
  if (!res.ok || !answer.ok) {
    if (res.status === 401 || res.status === 403) {
      return { ok: false, error: answer.error ?? "not authorized" };
    }
    return { ok: false, error: answer.error ?? `Request failed (${res.status}).` };
  }
  return { ok: true, id: answer.id };
}
