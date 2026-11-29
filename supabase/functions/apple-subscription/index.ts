// Called by the iOS app with { jws } and by App Store Server Notifications V2 with { signedPayload }.

import { Buffer } from "node:buffer";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  Environment,
  type JWSRenewalInfoDecodedPayload,
  type JWSTransactionDecodedPayload,
  SignedDataVerifier,
} from "npm:@apple/app-store-server-library@3.1.0";
import { corsHeaders as sharedCorsHeaders } from "../_shared/security.ts";

const BUNDLE_ID = "com.salelinx.app";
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

const roots = await Promise.all(
  ["AppleRootCA-G3", "AppleRootCA-G2", "AppleIncRootCertificate"].map(async (name) =>
    Buffer.from(
      await (await fetch(`https://www.apple.com/certificateauthority/${name}.cer`)).arrayBuffer(),
    )
  ),
);
// No Xcode environment: the library skips verification for it, so it would accept anything.
const verifiers: Record<string, SignedDataVerifier> = {
  Production: new SignedDataVerifier(
    roots,
    true,
    Environment.PRODUCTION,
    BUNDLE_ID,
    Number(Deno.env.get("APPLE_APP_ID")),
  ),
  Sandbox: new SignedDataVerifier(roots, true, Environment.SANDBOX, BUNDLE_ID),
};

function verifierFor(jws: string): SignedDataVerifier {
  const b64 = jws.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const payload = JSON.parse(atob(b64));
  const verifier = verifiers[payload.environment ?? payload.data?.environment];
  if (!verifier) throw new Error("unsupported environment");
  return verifier;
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
  if (!tierId || !tx.appAccountToken || !tx.originalTransactionId) {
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
  if (error) throw new Error(error.message);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const body = await req.json().catch(() => ({}));

  if (typeof body.signedPayload === "string") {
    try {
      const verifier = verifierFor(body.signedPayload);
      const { data } = await verifier.verifyAndDecodeNotification(body.signedPayload);
      if (!data?.signedTransactionInfo) return json({ ok: true });
      const tx = await verifier.verifyAndDecodeTransaction(data.signedTransactionInfo);
      const renewal = data.signedRenewalInfo
        ? await verifier.verifyAndDecodeRenewalInfo(data.signedRenewalInfo)
        : undefined;
      await write(tx, renewal);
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
    const tx = await verifierFor(body.jws).verifyAndDecodeTransaction(body.jws);
    if (tx.appAccountToken !== user.id) return json({ error: "forbidden" }, 403);
    await write(tx);
    return json({ ok: true });
  } catch (err) {
    console.error("[apple-subscription] app:", err);
    return json({ error: "invalid_transaction" }, 400);
  }
});
