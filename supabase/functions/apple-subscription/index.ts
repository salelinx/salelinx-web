// Called by the iOS app with { jws } and by App Store Server Notifications V2 with { signedPayload }.

import "npm:reflect-metadata@0.2.2";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import type {
  JWSRenewalInfoDecodedPayload,
  JWSTransactionDecodedPayload,
} from "npm:@apple/app-store-server-library@3.1.0";
import { X509Certificate } from "npm:@peculiar/x509@3.1.0";
import { corsHeaders as sharedCorsHeaders } from "../_shared/security.ts";
import { notifyStore, recordStorePayment } from "../_shared/store-payments.ts";

const BUNDLE_ID = "com.salelinx.ios";
const TIERS: Record<string, string> = {
  "com.salelinx.app.starter.monthly": "starter",
  "com.salelinx.app.pro.monthly": "pro",
  "com.salelinx.app.business.monthly": "business",
};

const corsHeaders = sharedCorsHeaders();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const ROOT = new X509Certificate(
  new Uint8Array(
    await (await fetch("https://www.apple.com/certificateauthority/AppleRootCA-G3.cer")).arrayBuffer(),
  ),
);

const b64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

// Apple's library needs node:crypto X509Certificate methods Supabase's Deno lacks.
async function verify<T>(jws: string): Promise<T> {
  const [h, p, s] = jws.split(".");
  const { alg, x5c } = JSON.parse(new TextDecoder().decode(b64url(h)));
  const [leaf, mid] = (x5c ?? []).map((c: string) => new X509Certificate(c));
  const date = new Date();
  if (
    alg !== "ES256" || !leaf || !mid ||
    !(await mid.verify({ publicKey: ROOT, date })) ||
    !(await leaf.verify({ publicKey: mid, date })) ||
    !mid.getExtension("1.2.840.113635.100.6.2.1") ||
    !leaf.getExtension("1.2.840.113635.100.6.11.1") ||
    !(await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      await leaf.publicKey.export({ name: "ECDSA", namedCurve: "P-256" }, ["verify"]),
      b64url(s),
      new TextEncoder().encode(`${h}.${p}`),
    ))
  ) throw new Error("invalid signature");
  return JSON.parse(new TextDecoder().decode(b64url(p)));
}

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

async function write(
  tx: JWSTransactionDecodedPayload,
  renewal?: JWSRenewalInfoDecodedPayload,
): Promise<void> {
  const tierId = TIERS[tx.productId ?? ""];
  if (tx.bundleId !== BUNDLE_ID || !tierId || !tx.appAccountToken || !tx.originalTransactionId) {
    throw new Error("not a SaleLinx subscription");
  }
  const { data: tier } = await admin
    .from("tier_limits")
    .select("version")
    .eq("tier_id", tierId)
    .order("version", { ascending: false })
    .limit(1)
    .single();
  const ended = !!tx.revocationDate || (tx.expiresDate ?? 0) < Date.now();
  const { error } = await admin.from("subscriptions").upsert(
    {
      user_id: tx.appAccountToken,
      tier_id: tierId,
      tier_version: tier?.version ?? 1,
      status: ended ? "canceled" : tx.offerDiscountType === "FREE_TRIAL" ? "trialing" : "active",
      current_period_end: new Date(tx.expiresDate!).toISOString(),
      first_paid_at: new Date(tx.originalPurchaseDate!).toISOString(),
      apple_original_transaction_id: tx.originalTransactionId,
      ...(renewal && { cancel_at_period_end: renewal.autoRenewStatus === 0 }),
    },
    { onConflict: "apple_original_transaction_id" },
  );
  // 23503: the account was deleted, and only the customer can stop Apple billing them.
  if (error && error.code !== "23503") throw new Error(error.message);
}

async function recordPayment(tx: JWSTransactionDecodedPayload): Promise<void> {
  if (!tx.price) return;
  // Apple sends thousandths of the currency.
  const amount = Math.round(tx.price / 10);
  await recordStorePayment(admin, {
    store: "apple",
    transaction_id: tx.transactionId!,
    user_id: tx.appAccountToken!,
    tier_id: TIERS[tx.productId!],
    reason: tx.transactionReason === "RENEWAL"
      ? "subscription_cycle"
      : tx.transactionId === tx.originalTransactionId
      ? "subscription_create"
      : null,
    amount,
    // Thousandths of a percent, absent on a full refund.
    refunded: tx.revocationDate ? Math.round(amount * (tx.revocationPercentage ?? 100_000) / 100_000) : 0,
    currency: tx.currency!.toLowerCase(),
    paid_at: new Date(tx.purchaseDate!).toISOString(),
  });
}

function eventOf(notificationType: string | undefined, tx: JWSTransactionDecodedPayload): string | null {
  switch (notificationType) {
    case "SUBSCRIBED":
      return tx.offerDiscountType === "FREE_TRIAL" ? "New trial" : null;
    case "DID_FAIL_TO_RENEW":
      return "Payment failed";
    case "EXPIRED":
      return "Subscription cancelled";
    default:
      return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const body = await req.json().catch(() => ({}));

  if (typeof body.signedPayload === "string") {
    try {
      const { notificationType, data } = await verify<{
        notificationType?: string;
        data?: { signedTransactionInfo?: string; signedRenewalInfo?: string };
      }>(body.signedPayload);
      if (!data?.signedTransactionInfo) return json({ ok: true });
      const tx = await verify<JWSTransactionDecodedPayload>(data.signedTransactionInfo);
      const renewal = data.signedRenewalInfo
        ? await verify<JWSRenewalInfoDecodedPayload>(data.signedRenewalInfo)
        : undefined;
      await write(tx, renewal);
      if (tx.environment !== "Production") return json({ ok: true });
      await recordPayment(tx);
      const event = eventOf(notificationType, tx);
      if (event) {
        await notifyStore(admin, event, {
          store: "apple",
          user_id: tx.appAccountToken!,
          tier_id: TIERS[tx.productId!],
        });
      }
      return json({ ok: true });
    } catch (err) {
      console.error("[apple-subscription] notification:", err);
      return json({ ok: false }, 500);
    }
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader || typeof body.jws !== "string") return json({ error: "bad_request" }, 400);
  const {
    data: { user },
  } = await createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  }).auth.getUser();
  if (!user) return json({ error: "unauthorized" }, 401);

  try {
    const tx = await verify<JWSTransactionDecodedPayload>(body.jws);
    if (tx.appAccountToken !== user.id) return json({ error: "forbidden" }, 403);
    await write(tx);
    return json({ ok: true });
  } catch (err) {
    console.error("[apple-subscription] app:", err);
    return json({ error: "invalid_transaction" }, 400);
  }
});
