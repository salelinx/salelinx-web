// deno-lint-ignore-file
import Stripe from "https://esm.sh/stripe@17.0.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  apiVersion: "2025-02-24.acacia",
  httpClient: Stripe.createFetchHttpClient(),
});

import { corsHeaders as sharedCorsHeaders } from "../_shared/security.ts";

const corsHeaders = sharedCorsHeaders();

// Built here rather than taken from the request body: a caller-supplied
// return_url sends the customer wherever it likes once they leave the portal.
const SITE_URL = (Deno.env.get("SITE_URL") ?? "https://salelinx.com").replace(
  /\/$/,
  "",
);
const RETURN_URL = `${SITE_URL}/account`;

// Same price allowlist as checkout. A trial is left out: switching keeps its
// trial_end, which would hand out a free Pro or Business trial.
async function planSwitchFlow(
  subscriptionId: string | undefined,
  priceId: unknown,
): Promise<
  { flow_data?: Stripe.BillingPortal.SessionCreateParams.FlowData }
> {
  if (!subscriptionId || typeof priceId !== "string") return {};
  try {
    const price = await stripe.prices.retrieve(priceId);
    if (!price.active || price.type !== "recurring" || !price.metadata?.tier_id) {
      return {};
    }
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    const item = sub.items.data[0];
    if (sub.status !== "active" || !item || item.price.id === price.id) return {};
    return {
      flow_data: {
        type: "subscription_update_confirm",
        subscription_update_confirm: {
          subscription: sub.id,
          items: [{ id: item.id, price: price.id, quantity: 1 }],
        },
      },
    };
  } catch {
    return {};
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader)
    return new Response("Unauthorized", { status: 401, headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return new Response("Unauthorized", { status: 401, headers: corsHeaders });

  // Rate limit: portal sessions are unmetered Stripe API calls in our name.
  // The counter RPC is auth.uid()-scoped, so this charges the caller only.
  const dayKey = new Date().toISOString().slice(0, 10);
  const { data: sessionCount, error: rlErr } = await supabase.rpc(
    "increment_usage_counter",
    { p_feature: "portal_sessions", p_period_key: dayKey },
  );
  if (rlErr) {
    console.error(
      "[create-portal-session] rate-limit counter failed:",
      rlErr.message,
    );
    return new Response("Rate-limit check failed", {
      status: 500,
      headers: corsHeaders,
    });
  }
  if (typeof sessionCount === "number" && sessionCount > 20) {
    return new Response("Too many requests, try again tomorrow", {
      status: 429,
      headers: corsHeaders,
    });
  }

  // A user who cancelled and re-subscribed has more than one row, and .single()
  // errors on multiple matches, which would lock them out of the portal for
  // good. Take the newest row that actually carries a customer id.
  const { data: subs } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id, stripe_subscription_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const customerId = (subs ?? []).find((s) => s.stripe_customer_id)
    ?.stripe_customer_id;

  if (!customerId)
    return new Response("No customer", { status: 404, headers: corsHeaders });

  const { priceId } = await req.json().catch(() => ({}));
  const subscriptionId = (subs ?? []).find((s) => s.stripe_subscription_id)
    ?.stripe_subscription_id;
  const session = await stripe.billingPortal.sessions
    .create({
      customer: customerId,
      return_url: RETURN_URL,
      ...(await planSwitchFlow(subscriptionId, priceId)),
    })
    // A plan the portal won't switch to still gets them the plain portal.
    .catch(() =>
      stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: RETURN_URL,
      })
    );

  return new Response(JSON.stringify({ url: session.url }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
