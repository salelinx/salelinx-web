export const PACKAGE = "com.salelinx.app";
export const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases`;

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

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// An access token for the service account in GOOGLE_PLAY_SERVICE_ACCOUNT (its JSON key), which
// has access to the app in Play Console.
let cached: { token: string; until: number } | undefined;
export async function accessToken(): Promise<string> {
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

export class Gone extends Error {}

export async function read(token: string): Promise<PlaySubscription> {
  const res = await fetch(`${API}/subscriptionsv2/tokens/${encodeURIComponent(token)}`, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
  });
  // An unknown token, or a purchase too old to read.
  if (res.status === 400 || res.status === 404 || res.status === 410) throw new Gone(`Play: ${res.status}`);
  if (!res.ok) throw new Error(`Play: ${res.status}`);
  return await res.json();
}

export async function cancelRenewal(token: string): Promise<void> {
  try {
    const sub = await read(token);
    if (!sub.lineItems?.some((i) => i.autoRenewingPlan?.autoRenewEnabled)) return;
  } catch (err) {
    if (err instanceof Gone) return;
    throw err;
  }
  const res = await fetch(`${API}/subscriptionsv2/tokens/${encodeURIComponent(token)}:cancel`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ cancellationContext: { cancellationType: "DEVELOPER_REQUESTED_STOP_PAYMENTS" } }),
  });
  if (!res.ok) throw new Error(`Play cancel: ${res.status}`);
}
