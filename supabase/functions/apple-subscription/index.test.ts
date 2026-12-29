import "npm:reflect-metadata@0.2.2";
import { assertEquals } from "jsr:@std/assert@1";
import * as x509 from "npm:@peculiar/x509@3.1.0";
import { DELETED, emails, payments, storeStub } from "../_shared/store-payments.stub.ts";

const ec = (namedCurve: string) =>
  crypto.subtle.generateKey({ name: "ECDSA", namedCurve }, true, ["sign", "verify"]) as Promise<CryptoKeyPair>;
const ext = (oid: string) => new x509.Extension(oid, false, new Uint8Array([5, 0]));
const nb = new Date(Date.now() - 864e5), na = new Date(Date.now() + 864e5);
const s384 = { name: "ECDSA", hash: "SHA-384" };

const rootK = await ec("P-384"), midK = await ec("P-384"), leafK = await ec("P-256"), evilK = await ec("P-384");
const root = await x509.X509CertificateGenerator.createSelfSigned({ serialNumber: "01", name: "CN=Test Root", notBefore: nb, notAfter: na, signingAlgorithm: s384, keys: rootK, extensions: [new x509.BasicConstraintsExtension(true, undefined, true)] });
const mk = (cn: string, issuer: string, pub: CryptoKey, signKey: CryptoKey, exts: x509.Extension[]) =>
  x509.X509CertificateGenerator.create({ serialNumber: "02", subject: cn, issuer, notBefore: nb, notAfter: na, signingAlgorithm: s384, publicKey: pub, signingKey: signKey, extensions: exts });
const mid = await mk("CN=Test Mid", "CN=Test Root", midK.publicKey, rootK.privateKey, [new x509.BasicConstraintsExtension(true, 0, true), ext("1.2.840.113635.100.6.2.1")]);
const leaf = await mk("CN=Test Leaf", "CN=Test Mid", leafK.publicKey, midK.privateKey, [ext("1.2.840.113635.100.6.11.1")]);
const leafNoOid = await mk("CN=Test Leaf", "CN=Test Mid", leafK.publicKey, midK.privateKey, []);
const evilMid = await mk("CN=Test Mid", "CN=Test Root", midK.publicKey, evilK.privateKey, [new x509.BasicConstraintsExtension(true, 0, true), ext("1.2.840.113635.100.6.2.1")]);

const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const der = (c: x509.X509Certificate) => btoa(String.fromCharCode(...new Uint8Array(c.rawData)));
async function sign(payload: unknown, chain = [leaf, mid, root], key = leafK.privateKey) {
  const h = b64u(new TextEncoder().encode(JSON.stringify({ alg: "ES256", x5c: chain.map(der) })));
  const p = b64u(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`${h}.${p}`)));
  return `${h}.${p}.${b64u(sig)}`;
}

const USER = "11111111-1111-1111-1111-111111111111";
const tx = { bundleId: "com.salelinx.ios", productId: "com.salelinx.app.pro.monthly", appAccountToken: USER, originalTransactionId: "2000000", expiresDate: Date.now() + 7 * 864e5, originalPurchaseDate: Date.now(), offerDiscountType: "FREE_TRIAL", environment: "Sandbox" };

const upserts: unknown[] = [];
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  const method = init?.method ?? (input instanceof Request ? input.method : "GET");
  const stubbed = await storeStub(new Request(input instanceof Request ? input.clone() : input, init));
  if (stubbed) return stubbed;
  if (url.includes("AppleRootCA-G3")) return new Response(root.rawData);
  if (url.includes("/auth/v1/user")) return Response.json({ id: USER, aud: "authenticated" });
  if (url.includes("/rest/v1/tier_limits")) return Response.json({ version: 3 });
  if (url.includes("/rest/v1/subscriptions") && method === "POST") {
    const body = init?.body ?? (input instanceof Request ? await input.text() : "");
    upserts.push(JSON.parse(String(body)));
    if (String(body).includes(DELETED)) return Response.json({ code: "23503" }, { status: 409 });
    return new Response(null, { status: 201 });
  }
  return realFetch(input, init);
}) as typeof fetch;

Deno.env.set("SUPABASE_URL", "http://stub.local");
Deno.env.set("SUPABASE_ANON_KEY", "anon");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service");
let handler!: (r: Request) => Promise<Response>;
(Deno as any).serve = (h: typeof handler) => { handler = h; };
await import("./index.ts");

const post = (body: unknown, auth?: string) =>
  handler(new Request("http://x", { method: "POST", body: JSON.stringify(body), headers: auth ? { Authorization: auth } : {} }));
const note = async (txJws: string, notificationType = "SUBSCRIBED") => ({ signedPayload: await sign({ notificationType, data: { bundleId: "com.salelinx.ios", environment: "Sandbox", signedTransactionInfo: txJws, signedRenewalInfo: await sign({ autoRenewStatus: 0 }) } }) });

Deno.test("verifies the App Store chain and signature", async () => {
  const cases: [string, Promise<Response>, number][] = [
    ["app jws", post({ jws: await sign(tx) }, "Bearer u"), 200],
    ["notification", post(await note(await sign(tx))), 200],
    ["tampered payload", post({ jws: (await sign(tx)).replace(/\.([^.]+)\./, (_m, p) => "." + p.slice(0, -2) + "AA.") }, "Bearer u"), 400],
    ["leaf without Apple OID", post({ jws: await sign(tx, [leafNoOid, mid, root]) }, "Bearer u"), 400],
    ["chain from another root", post({ jws: await sign(tx, [leaf, evilMid, root]) }, "Bearer u"), 400],
    ["wrong bundle", post({ jws: await sign({ ...tx, bundleId: "com.other" }) }, "Bearer u"), 400],
    ["other user", post({ jws: await sign({ ...tx, appAccountToken: "22222222-2222-2222-2222-222222222222" }) }, "Bearer u"), 403],
    ["notification with bad inner tx", post(await note(await sign(tx, [leafNoOid, mid, root]))), 500],
  ];
  for (const [name, res, want] of cases) assertEquals([name, (await res).status], [name, want]);
  assertEquals(upserts.map((u: any) => [u.status, u.tier_version, u.cancel_at_period_end]), [["trialing", 3, undefined], ["trialing", 3, true]]);
});

Deno.test("records real App Store payments and emails staff once for each change", async () => {
  const at = Date.UTC(2026, 11, 29, 13);
  const paid = { ...tx, environment: "Production", offerDiscountType: undefined, transactionId: "390", originalTransactionId: "390", transactionReason: "PURCHASE", price: 16990, currency: "EUR", purchaseDate: at };
  const send = async (t: unknown, type?: string) => {
    emails.length = 0;
    assertEquals((await post(await note(await sign(t), type))).status, 200);
    return [...emails];
  };
  const who = " - seller@example.com";

  assertEquals(await send({ ...paid, environment: "Sandbox" }), []);
  assertEquals(await send({ ...tx, environment: "Production", price: 0 }), [`New trial (App Store)${who}`]);
  assertEquals(payments.size, 0);

  assertEquals(await send(paid), [`New subscription (App Store)${who}, €16.99`]);
  assertEquals(await send(paid), []);
  const row = { store: "apple", transaction_id: "390", user_id: USER, tier_id: "pro", reason: "subscription_create", amount: 1699, refunded: 0, currency: "eur", paid_at: "2026-12-29T13:00:00.000Z" };
  assertEquals(payments.get("390"), row);

  assertEquals(await send({ ...paid, transactionId: "391" }), [`Payment received (App Store)${who}, €16.99`]);
  assertEquals(payments.get("391")?.reason, null);
  assertEquals(await send({ ...paid, transactionId: "392", transactionReason: "RENEWAL", appAccountToken: DELETED }, "DID_RENEW"), ["Payment received (App Store), €16.99"]);
  assertEquals(payments.get("392"), { ...row, transaction_id: "392", user_id: null, reason: "subscription_cycle" });

  assertEquals(await send({ ...paid, revocationDate: at, revocationPercentage: 50_000 }, "REFUND"), [`Refund issued (App Store)${who}, €8.50`]);
  assertEquals(await send({ ...paid, revocationDate: at }, "REFUND"), [`Refund issued (App Store)${who}, €16.99`]);
  assertEquals(await send(paid, "REFUND_REVERSED"), []);
  assertEquals(payments.get("390"), row);

  assertEquals(await send(paid, "DID_FAIL_TO_RENEW"), [`Payment failed (App Store)${who}`]);
  assertEquals(await send(paid, "EXPIRED"), [`Subscription cancelled (App Store)${who}`]);
});
