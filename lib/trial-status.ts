import type { SupabaseClient } from "@supabase/supabase-js";
import { isDisposableEmail } from "@/lib/auth/disposable-domains";

export type TrialStatus = { eligible: boolean; trialing: boolean };

export const NEW_VISITOR: TrialStatus = { eligible: true, trialing: false };

// Must match the gates in create-checkout-session, or someone expecting a trial is charged.
export async function loadTrialStatus(supabase: SupabaseClient): Promise<TrialStatus> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return NEW_VISITOR;

  const [subscriptions, trialled] = await Promise.all([
    supabase.from("subscriptions").select("status").eq("user_id", session.user.id),
    supabase.rpc("has_trialed_platform_account"),
  ]);
  const rows = subscriptions.data ?? [];
  return {
    // Fails open: hiding a genuine trial is worse than showing one checkout refuses.
    eligible: !rows.length && !isDisposableEmail(session.user.email ?? "") && trialled.data !== true,
    trialing: rows.some((r) => r.status === "trialing"),
  };
}
