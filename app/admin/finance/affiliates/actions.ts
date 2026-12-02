"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";

// Server actions behind /admin/finance/affiliates.
//
// They call the is_admin()-gated RPCs from migration 074, which are the real
// boundary (the web app never holds the service-role key) and write their own
// audit entries. These wrappers marshal arguments and revalidate; they
// enforce nothing the RPCs do not. Adding an affiliate and switching one on
// or off need Stripe, so those go to the admin-affiliates Edge Function from
// the browser instead.

export type AffiliateActionResult = {
  ok: boolean;
  error?: string;
  // For amount_changed: what is owed now.
  owed?: number;
};

type RpcAnswer = { ok?: boolean; error?: string; owed?: number };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function call(fn: string, args: Record<string, unknown>): Promise<AffiliateActionResult> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: error.message };
  const answer = (data ?? null) as RpcAnswer | null;
  if (!answer?.ok) {
    return {
      ok: false,
      error: answer?.error ?? "failed",
      ...(typeof answer?.owed === "number" ? { owed: answer.owed } : {}),
    };
  }
  return { ok: true };
}

function refresh(affiliateId?: string) {
  revalidatePath("/admin/finance/affiliates");
  if (affiliateId) revalidatePath(`/admin/finance/affiliates/${affiliateId}`);
}

export async function recordAffiliatePayout(
  affiliateId: string,
  expected: number,
  paidOn: string,
  reference: string,
): Promise<AffiliateActionResult> {
  if (!UUID_RE.test(affiliateId)) return { ok: false, error: "not_found" };
  if (!Number.isInteger(expected) || expected <= 0) return { ok: false, error: "nothing_owed" };
  if (!DATE_RE.test(paidOn)) return { ok: false, error: "invalid_date" };
  const result = await call("admin_record_affiliate_payout", {
    p_affiliate_id: affiliateId,
    p_expected: expected,
    p_paid_on: paidOn,
    p_reference: typeof reference === "string" ? reference : "",
  });
  refresh(affiliateId);
  return result;
}

export async function deleteAffiliatePayout(
  affiliateId: string,
  payoutId: string,
): Promise<AffiliateActionResult> {
  if (!UUID_RE.test(payoutId)) return { ok: false, error: "not_found" };
  const result = await call("admin_delete_affiliate_payout", { p_payout_id: payoutId });
  refresh(UUID_RE.test(affiliateId) ? affiliateId : undefined);
  return result;
}

export async function updateAffiliate(
  affiliateId: string,
  name: string,
  contactEmail: string,
  notes: string,
): Promise<AffiliateActionResult> {
  if (!UUID_RE.test(affiliateId)) return { ok: false, error: "not_found" };
  const result = await call("admin_update_affiliate", {
    p_affiliate_id: affiliateId,
    p_name: typeof name === "string" ? name : "",
    p_contact_email: typeof contactEmail === "string" ? contactEmail : "",
    p_notes: typeof notes === "string" ? notes : "",
  });
  refresh(affiliateId);
  return result;
}
