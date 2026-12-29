import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { notifyPayment } from "./payment-notify.ts";

const STORES = { apple: "App Store", google: "Google Play" };

/** A `store_payments` row (088). */
export interface StorePayment {
  store: keyof typeof STORES;
  transaction_id: string;
  user_id: string | null;
  tier_id: string;
  reason: "subscription_create" | "subscription_cycle" | null;
  amount: number;
  refunded: number;
  currency: string;
  paid_at: string;
}

/** Emails staff about a store subscription, as stripe-webhook does for Stripe's. */
export async function notifyStore(
  admin: SupabaseClient,
  event: string,
  { store, user_id, tier_id, ...money }:
    & Pick<StorePayment, "store" | "user_id" | "tier_id">
    & Partial<Pick<StorePayment, "amount" | "currency">>,
): Promise<void> {
  const user = user_id ? (await admin.auth.admin.getUserById(user_id)).data.user : null;
  await notifyPayment({ event: `${event} (${STORES[store]})`, email: user?.email, tier: tier_id, ...money });
}

/** Records a payment and what has been refunded of it. The stores repeat themselves, so staff are emailed only on a change. */
export async function recordStorePayment(admin: SupabaseClient, payment: StorePayment): Promise<void> {
  const add = (user_id: string | null) =>
    admin
      .from("store_payments")
      .upsert({ ...payment, user_id, refunded: 0 }, { onConflict: "transaction_id", ignoreDuplicates: true })
      .select("transaction_id");
  let added = await add(payment.user_id);
  // A store goes on billing after the account is deleted.
  if (added.error?.code === "23503") added = await add(null);
  if (added.error) throw new Error(added.error.message);
  if (added.data?.length) {
    await notifyStore(
      admin,
      payment.reason === "subscription_create" ? "New subscription" : "Payment received",
      payment,
    );
  }

  const { data: changed, error } = await admin
    .from("store_payments")
    .update({ refunded: payment.refunded })
    .eq("transaction_id", payment.transaction_id)
    .neq("refunded", payment.refunded)
    .select("transaction_id");
  if (error) throw new Error(error.message);
  if (changed.length && payment.refunded) {
    await notifyStore(admin, "Refund issued", { ...payment, amount: payment.refunded });
  }
}
