import type { SupabaseClient } from "@supabase/supabase-js";
import { isDisposableEmail } from "@/lib/auth/disposable-domains";

export type TrialStatus = { eligible: boolean; trialing: boolean };

export const NEW_VISITOR: TrialStatus = { eligible: true, trialing: false };

// Must match the gates in create-checkout-session, or someone expecting a trial is charged.
export async function loadTrialStatus(supabase: SupabaseClient): Promise<TrialStatus> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NEW_VISITOR;

  const { data: rows, count } = await supabase
    .from("subscriptions")
    .select("status", { count: "exact" })
    .eq("user_id", user.id);
  const trialing = (rows ?? []).some((r) => r.status === "trialing");
  if ((count ?? 0) > 0 || isDisposableEmail(user.email ?? "")) return { eligible: false, trialing };

  // Fails open: hiding a genuine trial is worse than showing one checkout refuses.
  const { data: trialled, error } = await supabase.rpc("has_trialed_platform_account");
  return { eligible: Boolean(error) || trialled !== true, trialing };
}
