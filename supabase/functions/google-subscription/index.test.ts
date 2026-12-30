import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1";
import { DELETED, emails, payments, storeStub } from "../_shared/store-payments.stub.ts";

const USER = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";
const day = 864e5;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();

// A service account key for the token exchange.
const pair = await crypto.subtle.generateKey(
  { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
  true,
  ["sign", "verify"],
) as CryptoKeyPair;
const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
const pem = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...pkcs8))}\n-----END PRIVATE KEY-----\n`;

const sub = (over: Record<string, unknown> = {}, item: Record<string, unknown> = {}) => ({
  subscriptionState: "SUBSCRIPTION_STATE_ACTIVE",
  startTime: at(-day),
  acknowledgementState: "ACKNOWLEDGEMENT_STATE_PENDING",
  externalAccountIdentifiers: { obfuscatedExternalAccountId: USER },
  lineItems: [{
    productId: "com.salelinx.app.pro.monthly",
    expiryTime: at(13 * day),
    autoRenewingPlan: { autoRenewEnabled: true },
    offerDetails: { basePlanId: "monthly", offerId: "free-trial" },
    offerPhase: { freeTrial: {} },
    ...item,
  }],
  ...over,
});

const purchases = new Map<string, unknown>();
const orders = new Map<string, unknown>();
const upserts: Record<string, unknown>[] = [];
const patches: { url: string; body: Record<string, unknown> }[] = [];
const acks: string[] = [];
const cancels: { token: string; body: unknown }[] = [];
let cancelStatus = 200;
let upsertError: { code: string } | undefined;
let tokenExchanges = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  const method = init?.method ?? (input instanceof Request ? input.method : "GET");
  const stubbed = await storeStub(new Request(input instanceof Request ? input.clone() : input, init));
  if (stubbed) return stubbed;
  const text = async () => String(init?.body ?? (input instanceof Request ? await input.text() : ""));
  if (url === "https://oauth2.googleapis.com/token") {
    const assertion = new URLSearchParams(await text()).get("assertion")!;
    const [h, p, s] = assertion.split(".");
    const unb64 = (x: string) => Uint8Array.from(atob(x.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pair.publicKey, unb64(s), new TextEncoder().encode(`${h}.${p}`));
    if (!ok) return new Response("{}", { status: 400 });
    tokenExchanges++;
    return Response.json({ access_token: "play-token", expires_in: 3600 });
  }
  if (url.includes("androidpublisher.googleapis.com")) {
    if (new Headers(init?.headers).get("Authorization") !== "Bearer play-token") return new Response("{}", { status: 401 });
    if (url.endsWith(":acknowledge")) {
      acks.push(decodeURIComponent(url.split("/tokens/")[1].replace(":acknowledge", "")));
      return new Response("{}");
    }
    if (url.endsWith(":cancel")) {
      cancels.push({ token: decodeURIComponent(url.split("/tokens/")[1].replace(":cancel", "")), body: JSON.parse(await text()) });
      return new Response("{}", { status: cancelStatus });
    }
    const found = url.includes("/com.salelinx.app/orders/")
      ? orders.get(url.split("/orders/")[1])
      : purchases.get(decodeURIComponent(url.split("/tokens/")[1]));
    return found ? Response.json(found) : new Response("{}", { status: 404 });
  }
  if (url.includes("/auth/v1/user")) return Response.json({ id: USER, aud: "authenticated" });
  if (url.includes("/rest/v1/tier_limits")) return Response.json({ version: 3 });
  if (url.includes("/rest/v1/subscriptions") && method === "POST") {
    if (upsertError) return Response.json(upsertError, { status: 409 });
    upserts.push(JSON.parse(await text()));
    if (upserts.at(-1)!.user_id === DELETED) return Response.json({ code: "23503" }, { status: 409 });
    return new Response(null, { status: 201 });
  }
  if (url.includes("/rest/v1/subscriptions") && method === "PATCH") {
    patches.push({ url: decodeURIComponent(url), body: JSON.parse(await text()) });
    return new Response(null, { status: 204 });
  }
  return realFetch(input, init);
}) as typeof fetch;

Deno.env.set("SUPABASE_URL", "http://stub.local");
Deno.env.set("SUPABASE_ANON_KEY", "anon");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service");
Deno.env.set("GOOGLE_PLAY_SERVICE_ACCOUNT", JSON.stringify({ client_email: "play@test.iam.gserviceaccount.com", private_key: pem }));
let handler!: (r: Request) => Promise<Response>;
(Deno as unknown as { serve: unknown }).serve = (h: typeof handler) => {
  handler = h;
};
const { statusOf } = await import("./index.ts");
const { cancelRenewal } = await import("../_shared/google-play.ts");

const post = (body: unknown, auth?: string) =>
  handler(new Request("http://x", { method: "POST", body: JSON.stringify(body), headers: auth ? { Authorization: auth } : {} }));
const push = (note: unknown) => post({ message: { data: btoa(JSON.stringify(note)), messageId: "1" }, subscription: "s" });
const reset = () => {
  upserts.length = 0;
  patches.length = 0;
  acks.length = 0;
};

Deno.test("maps Play states to subscription statuses", () => {
  assertEquals(statusOf(sub()), "trialing");
  assertEquals(statusOf(sub({}, { offerPhase: { basePrice: {} } })), "active");
  assertEquals(statusOf(sub({ subscriptionState: "SUBSCRIPTION_STATE_IN_GRACE_PERIOD" }, { offerPhase: { basePrice: {} } })), "active");
  assertEquals(statusOf(sub({ subscriptionState: "SUBSCRIPTION_STATE_CANCELED" }, { offerPhase: { basePrice: {} } })), "active");
  assertEquals(statusOf(sub({ subscriptionState: "SUBSCRIPTION_STATE_CANCELED" }, { expiryTime: at(-day) })), "canceled");
  assertEquals(statusOf(sub({ subscriptionState: "SUBSCRIPTION_STATE_ON_HOLD" })), "canceled");
  assertEquals(statusOf(sub({ subscriptionState: "SUBSCRIPTION_STATE_EXPIRED" })), "canceled");
  assertEquals(statusOf(sub({ subscriptionState: "SUBSCRIPTION_STATE_PENDING" })), null);
  // No offerPhase: the trial offer's first 14 days.
  assertEquals(statusOf(sub({}, { offerPhase: undefined })), "trialing");
  assertEquals(statusOf(sub({ startTime: at(-20 * day) }, { offerPhase: undefined })), "active");
});

Deno.test("the app's purchase is checked, recorded and acknowledged", async () => {
  reset();
  purchases.set("tok-1", sub());
  const res = await post({ token: "tok-1" }, "Bearer user-jwt");
  assertEquals(res.status, 200);
  assertEquals(upserts.length, 1);
  const row = upserts[0];
  assertEquals(row.user_id, USER);
  assertEquals(row.tier_id, "pro");
  assertEquals(row.tier_version, 3);
  assertEquals(row.status, "trialing");
  assertEquals(row.cancel_at_period_end, false);
  assertEquals(row.google_purchase_token, "tok-1");
  assertEquals(acks, ["tok-1"]);
  assert(tokenExchanges >= 1);
});

Deno.test("an already acknowledged purchase is not acknowledged again", async () => {
  reset();
  purchases.set("tok-2", sub({ acknowledgementState: "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED" }));
  assertEquals((await post({ token: "tok-2" }, "Bearer user-jwt")).status, 200);
  assertEquals(upserts.length, 1);
  assertEquals(acks, []);
});

Deno.test("refuses another account's purchase, a bad token, no sign-in and other products", async () => {
  reset();
  purchases.set("tok-other", sub({ externalAccountIdentifiers: { obfuscatedExternalAccountId: OTHER } }));
  purchases.set("tok-foreign", sub({}, { productId: "com.example.other" }));
  assertEquals((await post({ token: "tok-other" }, "Bearer user-jwt")).status, 403);
  assertEquals((await post({ token: "tok-foreign" }, "Bearer user-jwt")).status, 403);
  assertEquals((await post({ token: "tok-missing" }, "Bearer user-jwt")).status, 400);
  assertEquals((await post({ token: "tok-1" })).status, 400);
  assertEquals((await post({}, "Bearer user-jwt")).status, 400);
  assertEquals(upserts.length, 0);
  assertEquals(acks, []);
});

Deno.test("a pending payment is not recorded yet", async () => {
  reset();
  purchases.set("tok-pending", sub({ subscriptionState: "SUBSCRIPTION_STATE_PENDING" }));
  const res = await post({ token: "tok-pending" }, "Bearer user-jwt");
  assertEquals(await res.json(), { ok: true, pending: true });
  assertEquals(upserts.length, 0);
});

Deno.test("notifications re-read the purchase from Google", async () => {
  reset();
  purchases.set("tok-3", sub({ subscriptionState: "SUBSCRIPTION_STATE_CANCELED", acknowledgementState: "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED" }, {
    autoRenewingPlan: { autoRenewEnabled: false },
    offerPhase: { basePrice: {} },
  }));
  const res = await push({ packageName: "com.salelinx.app", subscriptionNotification: { notificationType: 3, purchaseToken: "tok-3" } });
  assertEquals(res.status, 200);
  assertEquals(upserts[0].status, "active");
  assertEquals(upserts[0].cancel_at_period_end, true);

  purchases.set("tok-3", sub({ subscriptionState: "SUBSCRIPTION_STATE_EXPIRED" }, { expiryTime: at(-day) }));
  await push({ packageName: "com.salelinx.app", voidedPurchaseNotification: { purchaseToken: "tok-3" } });
  assertEquals(upserts[1].status, "canceled");
  assertEquals(acks, []);
});

Deno.test("notifications for other apps, tests and unknown tokens are answered and ignored", async () => {
  reset();
  assertEquals((await push({ packageName: "com.example", subscriptionNotification: { purchaseToken: "tok-1" } })).status, 200);
  assertEquals((await push({ packageName: "com.salelinx.app", testNotification: { version: "1.0" } })).status, 200);
  assertEquals((await push({ packageName: "com.salelinx.app", subscriptionNotification: { purchaseToken: "tok-missing" } })).status, 200);
  assertEquals(upserts.length, 0);
});

Deno.test("a plan change ends the purchase it replaced", async () => {
  reset();
  purchases.set("tok-new", sub({ linkedPurchaseToken: "tok-1" }, { productId: "com.salelinx.app.business.monthly", offerPhase: { basePrice: {} } }));
  assertEquals((await post({ token: "tok-new" }, "Bearer user-jwt")).status, 200);
  assertEquals(patches.length, 1);
  assertEquals(patches[0].body, { status: "canceled" });
  assert(patches[0].url.includes("google_purchase_token=eq.tok-1"));
  assert(patches[0].url.includes(`user_id=eq.${USER}`));
  assertEquals(upserts[0].tier_id, "business");
  assertEquals(upserts[0].google_purchase_token, "tok-new");
});

Deno.test("a notification for a deleted account is answered, not retried", async () => {
  reset();
  purchases.set("tok-deleted", sub());
  const note = { packageName: "com.salelinx.app", subscriptionNotification: { purchaseToken: "tok-deleted" } };
  upsertError = { code: "23503" };
  assertEquals((await push(note)).status, 200);
  upsertError = { code: "57014" };
  assertEquals((await push(note)).status, 500);
  upsertError = undefined;
});

Deno.test("deleting an account cancels only a purchase that still renews", async () => {
  purchases.set("tok-renews", sub());
  purchases.set("tok-off", sub({}, { autoRenewingPlan: {} }));
  await cancelRenewal("tok-renews");
  await cancelRenewal("tok-off");
  await cancelRenewal("tok-missing");
  assertEquals(cancels, [{
    token: "tok-renews",
    body: { cancellationContext: { cancellationType: "DEVELOPER_REQUESTED_STOP_PAYMENTS" } },
  }]);
  cancelStatus = 500;
  await assertRejects(() => cancelRenewal("tok-renews"));
});

Deno.test("records real Google Play payments and emails staff once for each change", async () => {
  const order = (over = {}) => ({ purchaseToken: "tok-pay", state: "PROCESSED", createTime: "2026-12-29T13:00:00Z", total: { currencyCode: "GBP", units: "14", nanos: 990000000 }, ...over });
  const paid = (latestSuccessfulOrderId: string, over = {}) => sub({ acknowledgementState: "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED", ...over }, { offerPhase: { basePrice: {} }, latestSuccessfulOrderId });
  const send = async (purchase: unknown, note: Record<string, unknown>, status = 200) => {
    emails.length = 0;
    purchases.set("tok-pay", purchase);
    assertEquals((await push({ packageName: "com.salelinx.app", ...note })).status, status);
    return [...emails];
  };
  const type = (notificationType: number) => ({ subscriptionNotification: { notificationType, purchaseToken: "tok-pay" } });
  const voided = (orderId: string) => ({ voidedPurchaseNotification: { purchaseToken: "tok-pay", orderId } });
  const who = " - seller@example.com";
  orders.set("GPA.1", order());
  orders.set("GPA.1..0", order({ createTime: "2027-01-29T13:00:00Z" }));

  assertEquals(await send(paid("GPA.1", { testPurchase: {} }), type(4)), []);
  assertEquals(payments.size, 0);
  assertEquals(await send(sub(), type(4)), [`New trial (Google Play)${who}`]);

  assertEquals(await send(paid("GPA.1"), type(4)), [`New subscription (Google Play)${who}, £14.99`]);
  assertEquals(await send(paid("GPA.1"), type(4)), []);
  const row = { store: "google", transaction_id: "GPA.1", user_id: USER, tier_id: "pro", reason: "subscription_create", amount: 1499, refunded: 0, currency: "gbp", paid_at: "2026-12-29T13:00:00Z" };
  assertEquals(payments.get("GPA.1"), row);

  const deleted = paid("GPA.1..0", { externalAccountIdentifiers: { obfuscatedExternalAccountId: DELETED } });
  assertEquals(await send(deleted, type(2)), ["Payment received (Google Play), £14.99"]);
  assertEquals(payments.get("GPA.1..0"), { ...row, transaction_id: "GPA.1..0", user_id: null, reason: "subscription_cycle", paid_at: "2027-01-29T13:00:00Z" });

  orders.set("GPA.1", order({ state: "PARTIALLY_REFUNDED", orderHistory: { partialRefundEvents: [{ refundDetails: { total: { currencyCode: "GBP", units: "5" } } }] } }));
  assertEquals(await send(paid("GPA.1..0"), voided("GPA.1")), [`Refund issued (Google Play)${who}, £5.00`]);
  orders.set("GPA.1", order({ state: "REFUNDED" }));
  assertEquals(await send(paid("GPA.1..0"), voided("GPA.1")), [`Refund issued (Google Play)${who}, £14.99`]);
  assertEquals(payments.get("GPA.1")?.refunded, 1499);

  assertEquals(await send(paid("GPA.1..0"), type(6)), [`Payment failed (Google Play)${who}`]);
  assertEquals(await send(paid("GPA.1..0"), type(13)), [`Subscription cancelled (Google Play)${who}`]);
  assertEquals(await send(paid("GPA.1..0", { canceledStateContext: { replacementCancellation: {} } }), type(13)), []);

  // Another purchase's order, then one Google cannot return yet.
  orders.set("GPA.2", order({ purchaseToken: "tok-other" }));
  assertEquals(await send(paid("GPA.1..0"), voided("GPA.2")), []);
  assertEquals(await send(paid("GPA.3"), type(2), 500), []);
  assertEquals([...payments.keys()], ["GPA.1", "GPA.1..0"]);
});
