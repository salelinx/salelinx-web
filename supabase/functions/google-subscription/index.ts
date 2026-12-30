// Called by the Android app with { token } (a Google Play purchase token) and by Google Play's
// real-time developer notifications, a Pub/Sub push with { message }. Either way the purchase is
// read from Google's Play Developer API, which is the only thing trusted, then upserted onto
// `subscriptions` by `google_purchase_token` and acknowledged (Google refunds a purchase left
// unacknowledged for 3 days, so one we never recorded is never charged).
//
// Notifications are not authenticated: one only names a token, and the token's state is read from
// Google, so a forged one can do no more than re-read a real purchase.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders as sharedCorsHeaders } from "../_shared/security.ts";
import { notifyStore, recordStorePayment } from "../_shared/store-payments.ts";

const PACKAGE = "com.salelinx.app";
const TIERS: Record<string, string> = {
  "com.salelinx.app.starter.monthly": "starter",
  "com.salelinx.app.pro.monthly": "pro",
  "com.salelinx.app.business.monthly": "business",
};
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases`;

const corsHeaders = sharedCorsHeaders();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

export interface LineItem {
  productId?: string;
  expiryTime?: string;
  latestSuccessfulOrderId?: string;
  autoRenewingPlan?: { autoRenewEnabled?: boolean };
  offerDetails?: { offerId?: string };
  offerPhase?: { freeTrial?: unknown; basePrice?: unknown; introductoryPrice?: unknown; prorationPeriod?: unknown };
}
export interface PlaySubscription {
  subscriptionState?: string;
  startTime?: string;
  linkedPurchaseToken?: string;
  acknowledgementState?: string;
  externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string };
  lineItems?: LineItem[];
  testPurchase?: unknown;
  canceledStateContext?: { replacementCancellation?: unknown };
}
interface Money {
  currencyCode?: string;
  units?: string;
  nanos?: number;
}
interface PlayOrder {
  purchaseToken?: string;
  state?: string;
  createTime: string;
  total?: Money;
  orderHistory?: { partialRefundEvents?: { refundDetails?: { total?: Money } }[] };
}

// A trial is the offer's free first phase. Google names the phase each period is in
// (`offerPhase`); without it, the trial offer's first 14 days.
function inTrial(item: LineItem, startTime: string | undefined, now: number): boolean {
  if (item.offerPhase) return item.offerPhase.freeTrial !== undefined;
  return /trial/i.test(item.offerDetails?.offerId ?? "") &&
    now < Date.parse(startTime ?? "") + 15 * 864e5;
}

/**
 * The `subscriptions` status for a Play subscription, or null while it is not paid for yet (a
 * pending payment, as cash at a shop). In grace (a failed renewal Google is retrying) the seller
 * keeps the plan, as Google asks, and `expiryTime` is the grace period's end. Cancelled means
 * renewal is off: the plan runs to the end of the period. On hold, paused and expired have no plan.
 */
export function statusOf(sub: PlaySubscription, now = Date.now()): "active" | "trialing" | "canceled" | null {
  const item = sub.lineItems?.[0];
  if (!item) return null;
  const running = Date.parse(item.expiryTime ?? "") > now;
  switch (sub.subscriptionState) {
    case "SUBSCRIPTION_STATE_ACTIVE":
    case "SUBSCRIPTION_STATE_IN_GRACE_PERIOD":
    case "SUBSCRIPTION_STATE_CANCELED":
      if (!running) return "canceled";
      return inTrial(item, sub.startTime, now) ? "trialing" : "active";
    case "SUBSCRIPTION_STATE_ON_HOLD":
    case "SUBSCRIPTION_STATE_PAUSED":
    case "SUBSCRIPTION_STATE_EXPIRED":
      return "canceled";
    default:
      return null;
  }
}

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// An access token for the service account in GOOGLE_PLAY_SERVICE_ACCOUNT (its JSON key), which
// has access to the app in Play Console.
let cached: { token: string; until: number } | undefined;
async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const key = JSON.parse(Deno.env.get("GOOGLE_PLAY_SERVICE_ACCOUNT") || "{}");
  if (!key.client_email || !key.private_key) throw new Error("GOOGLE_PLAY_SERVICE_ACCOUNT is not set");
  const now = Math.floor(Date.now() / 1000);
  const part = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = `${part({ alg: "RS256", typ: "JWT" })}.${part({
    iss: key.client_email,
    scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const der = Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const signer = await crypto.subtle.importKey(
    "pkcs8",
    der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", signer, new TextEncoder().encode(unsigned)));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${b64url(sig)}`,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) throw new Error(`Google token: ${res.status}`);
  cached = { token: body.access_token, until: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return cached.token;
}

class Gone extends Error {}

async function read(token: string): Promise<PlaySubscription> {
  const res = await fetch(`${API}/subscriptionsv2/tokens/${encodeURIComponent(token)}`, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
  });
  // An unknown token, or a purchase too old to read.
  if (res.status === 400 || res.status === 404 || res.status === 410) throw new Gone(`Play: ${res.status}`);
  if (!res.ok) throw new Error(`Play: ${res.status}`);
  return await res.json();
}

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

class NotOurs extends Error {}

// Writes the purchase's row and acknowledges it. `expectUser`: the account the app is signed in
// as, which must be the one the purchase was made for.
async function write(token: string, sub: PlaySubscription, expectUser?: string): Promise<"ok" | "pending"> {
  const item = sub.lineItems?.[0];
  const tierId = TIERS[item?.productId ?? ""];
  const userId = sub.externalAccountIdentifiers?.obfuscatedExternalAccountId;
  if (!item?.productId || !tierId || !userId || !item.expiryTime) throw new NotOurs("not a SaleLinx subscription");
  if (expectUser && userId !== expectUser) throw new NotOurs("another account's purchase");
  const status = statusOf(sub);
  if (!status) return "pending";

  const { data: tier } = await admin
    .from("tier_limits")
    .select("version")
    .eq("tier_id", tierId)
    .order("version", { ascending: false })
    .limit(1)
    .single();
  // A plan change makes a new purchase that names the one it replaced, which Google ends.
  if (sub.linkedPurchaseToken && sub.linkedPurchaseToken !== token) {
    const { error } = await admin
      .from("subscriptions")
      .update({ status: "canceled" })
      .eq("google_purchase_token", sub.linkedPurchaseToken)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  }
  const { error } = await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      tier_id: tierId,
      tier_version: tier?.version ?? 1,
      status,
      current_period_end: new Date(item.expiryTime).toISOString(),
      first_paid_at: new Date(sub.startTime ?? item.expiryTime).toISOString(),
      // Google leaves autoRenewEnabled out once renewal is off, rather than sending false.
      cancel_at_period_end: item.autoRenewingPlan?.autoRenewEnabled !== true,
      google_purchase_token: token,
    },
    { onConflict: "google_purchase_token" },
  );
  // Google still notifies us about a purchase after its account is deleted.
  if (error?.code === "23503") throw new NotOurs("no such account");
  if (error) throw new Error(error.message);

  if (sub.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING" && status !== "canceled") {
    const res = await fetch(
      `${API}/subscriptions/${encodeURIComponent(item.productId)}/tokens/${encodeURIComponent(token)}:acknowledge`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
        body: "{}",
      },
    );
    if (!res.ok) throw new Error(`Play acknowledge: ${res.status}`);
  }
  return "ok";
}

const hundredths = (m?: Money) => Number(m?.units ?? 0) * 100 + Math.round((m?.nanos ?? 0) / 1e7);

async function recordPayment(
  token: string,
  sub: PlaySubscription,
  orderId = sub.lineItems?.[0]?.latestSuccessfulOrderId,
): Promise<void> {
  const tierId = TIERS[sub.lineItems?.[0]?.productId ?? ""];
  if (!tierId || !orderId || sub.testPurchase) return;
  const res = await fetch(
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/orders/${encodeURIComponent(orderId)}`,
    { headers: { Authorization: `Bearer ${await accessToken()}` } },
  );
  if (!res.ok) throw new Error(`Play order: ${res.status}`);
  const order: PlayOrder = await res.json();
  const amount = hundredths(order.total);
  // The order id can come from the notification, which anyone could send.
  if (order.purchaseToken !== token || !amount || order.state === "PENDING" || order.state === "CANCELED") return;
  await recordStorePayment(admin, {
    store: "google",
    transaction_id: orderId,
    user_id: sub.externalAccountIdentifiers?.obfuscatedExternalAccountId ?? null,
    tier_id: tierId,
    // Google numbers renewals after the first order: GPA.1234..0, GPA.1234..1.
    reason: orderId.includes("..") ? "subscription_cycle" : sub.linkedPurchaseToken ? null : "subscription_create",
    amount,
    refunded: order.state === "REFUNDED"
      ? amount
      : (order.orderHistory?.partialRefundEvents ?? []).reduce((sum, e) => sum + hundredths(e.refundDetails?.total), 0),
    currency: order.total!.currencyCode!.toLowerCase(),
    paid_at: order.createTime,
  });
}

function eventOf(notificationType: number | undefined, sub: PlaySubscription): string | null {
  switch (notificationType) {
    case 4: // purchased
      return statusOf(sub) === "trialing" ? "New trial" : null;
    case 5: // on hold
    case 6: // in grace period
      return "Payment failed";
    case 13: // expired
      return sub.canceledStateContext?.replacementCancellation ? null : "Subscription cancelled";
    default:
      return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const body = await req.json().catch(() => ({}));

  if (body.message && typeof body.message === "object") {
    try {
      const data = typeof body.message.data === "string" ? atob(body.message.data) : "";
      const note = JSON.parse(data || "{}");
      const voided = note.voidedPurchaseNotification;
      const token = note.subscriptionNotification?.purchaseToken ?? voided?.purchaseToken;
      if (note.packageName !== PACKAGE || typeof token !== "string") return json({ ok: true });
      const sub = await read(token);
      try {
        await write(token, sub);
      } finally {
        // Money taken for a deleted account is still recorded.
        await recordPayment(token, sub, voided?.orderId);
      }
      const event = eventOf(note.subscriptionNotification?.notificationType, sub);
      if (event && !sub.testPurchase) {
        await notifyStore(admin, event, {
          store: "google",
          user_id: sub.externalAccountIdentifiers!.obfuscatedExternalAccountId!,
          tier_id: TIERS[sub.lineItems![0].productId!],
        });
      }
      return json({ ok: true });
    } catch (err) {
      console.error("[google-subscription] notification:", err);
      // Pub/Sub sends it again on an error; a purchase that isn't ours never will be.
      return err instanceof NotOurs || err instanceof Gone ? json({ ok: true }) : json({ ok: false }, 500);
    }
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader || typeof body.token !== "string") return json({ error: "bad_request" }, 400);
  const {
    data: { user },
  } = await createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  }).auth.getUser();
  if (!user) return json({ error: "unauthorized" }, 401);

  try {
    const result = await write(body.token, await read(body.token), user.id);
    return json({ ok: true, ...(result === "pending" && { pending: true }) });
  } catch (err) {
    console.error("[google-subscription] app:", err);
    if (err instanceof NotOurs) return json({ error: "forbidden" }, 403);
    if (err instanceof Gone) return json({ error: "invalid_purchase" }, 400);
    return json({ error: "failed" }, 500);
  }
});
