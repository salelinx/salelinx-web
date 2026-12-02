// deno-lint-ignore-file
// Deployed to Supabase Edge Functions. Runs in Deno, not Node.

import Stripe from "https://esm.sh/stripe@17.0.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  subscriptionIdFromInvoice,
  isSubscriptionInvoice,
} from "../_shared/stripe-invoice.ts";
import { notifyPayment } from "../_shared/payment-notify.ts";
import {
  affiliateCommission,
  affiliateReversal,
  commissionBase,
  invoiceTax,
  promotionCodeIds,
} from "../_shared/affiliates.ts";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  apiVersion: "2025-02-24.acacia",
  httpClient: Stripe.createFetchHttpClient(),
});
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

type PriceMetadata = {
  tier_id?: string;
  billing_cycle?: "monthly";
};

function tierFromPrice(price: Stripe.Price): {
  tier_id: string;
  billing_cycle: string;
} {
  const md = (price.metadata ?? {}) as PriceMetadata;
  if (!md.tier_id || !md.billing_cycle) {
    throw new Error(
      `Stripe price ${price.id} is missing tier_id or billing_cycle metadata`,
    );
  }
  return { tier_id: md.tier_id, billing_cycle: md.billing_cycle };
}

function isoFromUnix(seconds: number | null | undefined): string | null {
  if (!seconds) return null;
  return new Date(seconds * 1000).toISOString();
}

// In Stripe API version 2025-02-24.acacia, `current_period_end` moved off the
// Subscription object onto each item. Read from items first; fall back to the
// top-level field for older events that still carry it.
function periodEndFromSubscription(
  sub: Stripe.Subscription,
): number | null {
  const fromItem = sub.items?.data?.[0]?.current_period_end;
  if (fromItem) return fromItem;
  // @ts-expect-error legacy field, still present on older events
  const legacy = sub.current_period_end as number | undefined;
  return legacy ?? null;
}

/**
 * Who a subscription belongs to, for the staff notification.
 *
 * Best effort by design: a notification with no email is still worth sending,
 * and this must never be the reason an event fails.
 */
async function whoFor(subId: string): Promise<{ email: string | null; tier: string | null; status: string | null }> {
  try {
    const { data } = await supabase
      .from("subscriptions")
      .select("user_id, tier_id, status")
      .eq("stripe_subscription_id", subId)
      .maybeSingle();
    if (!data) return { email: null, tier: null, status: null };
    const { data: user } = await supabase.auth.admin.getUserById(data.user_id);
    return {
      email: user?.user?.email ?? null,
      tier: data.tier_id ?? null,
      status: data.status ?? null,
    };
  } catch {
    return { email: null, tier: null, status: null };
  }
}

async function handleSubscriptionCheckout(
  session: Stripe.Checkout.Session,
): Promise<void> {
  const userId = session.client_reference_id;
  if (!userId) throw new Error("checkout session missing client_reference_id");
  if (typeof session.subscription !== "string") {
    throw new Error("checkout session has no subscription id");
  }

  const subscription = await stripe.subscriptions.retrieve(
    session.subscription,
    { expand: ["items.data.price", "latest_invoice"] },
  );
  const price = subscription.items.data[0]?.price;
  if (!price) throw new Error("subscription has no price");
  const { tier_id } = tierFromPrice(price);

  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  const { error } = await supabase.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      tier_id,
      tier_version: 1,
      status: subscription.status,
      current_period_end: isoFromUnix(periodEndFromSubscription(subscription)),
      cancel_at_period_end: subscription.cancel_at_period_end ?? false,
    },
    { onConflict: "stripe_subscription_id" },
  );
  if (error) throw new Error(`subscriptions upsert failed: ${error.message}`);

  // An instant (non-trial) purchase pays its first invoice before this event
  // arrives, and invoice.payment_succeeded usually comes FIRST: it finds no
  // subscriptions row yet, so neither its first_paid_at stamp nor its referral
  // conversion lands. Both are done here too, now the row exists. The guards
  // (first_paid_at IS NULL, status = 'pending') make this and the invoice path
  // no-ops of each other, whichever runs second.
  const firstInvoice = subscription.latest_invoice as Stripe.Invoice | null;
  if (firstInvoice && (firstInvoice.amount_paid ?? 0) > 0) {
    // first_paid_at is what tells a returning customer from a new one
    // (affiliates, referrals) and earns the grace period on a failed renewal.
    const { error: paidErr } = await supabase
      .from("subscriptions")
      .update({
        first_paid_at:
          isoFromUnix(firstInvoice.status_transitions?.paid_at) ?? new Date().toISOString(),
      })
      .eq("stripe_subscription_id", subscription.id)
      .is("first_paid_at", null);
    if (paidErr) throw new Error(`first_paid_at stamp failed: ${paidErr.message}`);

    const { error: refError } = await supabase
      .from("referrals")
      .update({ status: "converted", converted_at: new Date().toISOString() })
      .eq("referee_id", userId)
      .eq("status", "pending");
    if (refError) {
      throw new Error(`referral convert failed: ${refError.message}`);
    }
  }

  await attributeAffiliate(session, subscription, userId, customerId, tier_id);
}

// ---------------------------------------------------------------------------
// Affiliates (docs/AFFILIATES.md, migration 074)
// ---------------------------------------------------------------------------

/**
 * True for "the table is not there": PostgREST's schema-cache miss or
 * Postgres's undefined_table. Lets this function be deployed before migration
 * 074 is applied without failing every payment event; anything else throws so
 * Stripe retries.
 */
function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01";
}

/**
 * Links a new customer to the affiliate whose code their checkout used, then
 * records the commission on the checkout's own payment if there was one.
 *
 * The code can arrive two ways and both end up here: applied for them because
 * they followed the affiliate's link (create-checkout-session), or typed into
 * Checkout's promotion code field. The first code wins: a customer already
 * linked stays with that affiliate.
 *
 * Only new customers count: an account that has paid us on another
 * subscription before is not linked, though Stripe will still have given
 * them the discount.
 */
async function attributeAffiliate(
  session: Stripe.Checkout.Session,
  subscription: Stripe.Subscription,
  userId: string,
  customerId: string,
  tierId: string,
): Promise<void> {
  // Retrieved through the SDK so the discount fields have the pinned API
  // version's shape, with the breakdown expanded (it is not in the payload).
  const full = await stripe.checkout.sessions.retrieve(session.id, {
    expand: ["total_details.breakdown"],
  });
  const promoIds = promotionCodeIds(full, subscription);
  if (promoIds.length === 0) return;

  const { data: affiliate, error: affErr } = await supabase
    .from("affiliates")
    .select("id, active, contact_email")
    .in("stripe_promotion_code_id", promoIds)
    .limit(1)
    .maybeSingle();
  if (isMissingTable(affErr)) return;
  if (affErr) throw new Error(`affiliate lookup failed: ${affErr.message}`);
  // A promotion code that is not an affiliate's (a win-back code, say).
  if (!affiliate) return;
  if (!affiliate.active) {
    console.log(`[stripe-webhook] affiliate ${affiliate.id} inactive; ${subscription.id} not linked`);
    return;
  }

  const { data: paidBefore, error: paidErr } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", userId)
    .neq("stripe_subscription_id", subscription.id)
    .not("first_paid_at", "is", null)
    .limit(1);
  if (paidErr) throw new Error(`affiliate paid-before check failed: ${paidErr.message}`);
  if ((paidBefore ?? []).length > 0) {
    console.log(`[stripe-webhook] ${subscription.id}: returning customer, not linked to affiliate ${affiliate.id}`);
    return;
  }

  // Using your own code is against the terms; the plain case is caught here.
  // Compared, never logged.
  if (affiliate.contact_email) {
    const { data: u } = await supabase.auth.admin.getUserById(userId);
    const email = u?.user?.email?.toLowerCase();
    if (email && email === String(affiliate.contact_email).toLowerCase()) {
      console.log(`[stripe-webhook] ${subscription.id}: affiliate ${affiliate.id} used their own code; not linked`);
      return;
    }
  }

  const { error: linkErr } = await supabase.from("affiliate_customers").upsert(
    {
      stripe_customer_id: customerId,
      user_id: userId,
      affiliate_id: affiliate.id,
      stripe_subscription_id: subscription.id,
    },
    { onConflict: "stripe_customer_id", ignoreDuplicates: true },
  );
  if (linkErr) throw new Error(`affiliate link failed: ${linkErr.message}`);

  // The link has done its job; the claim would otherwise sit until it expires.
  const { error: claimErr } = await supabase
    .from("affiliate_link_claims")
    .delete()
    .eq("user_id", userId);
  if (claimErr) console.error(`[stripe-webhook] affiliate claim cleanup failed: ${claimErr.message}`);

  // A purchase without a trial paid at checkout, and invoice.payment_succeeded
  // for it may already have come and gone before the link above existed.
  const first = subscription.latest_invoice;
  const firstId = typeof first === "string" ? first : first?.id;
  const firstPaid = typeof first === "object" && first ? (first.amount_paid ?? 0) : 0;
  if (firstId && firstPaid > 0) {
    await recordAffiliateCommission(firstId, customerId, tierId);
  }
}

/**
 * One commission line for a paid invoice of an affiliate's customer.
 *
 * Paid on what Stripe actually settled: the charge's balance transaction,
 * already in GBP and after Stripe's fee. An invoice with no charge (paid
 * entirely from account credit, or marked paid by hand) earns nothing,
 * because no money came in. Unique on the invoice, so the checkout path and
 * the invoice path can both call this for the same payment.
 */
async function recordAffiliateCommission(
  invoiceId: string,
  customerId: string | null,
  tierId: string | null,
): Promise<void> {
  if (!customerId) return;
  const { data: link, error: linkErr } = await supabase
    .from("affiliate_customers")
    .select("affiliate_id, user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  if (isMissingTable(linkErr)) return;
  if (linkErr) throw new Error(`affiliate customer lookup failed: ${linkErr.message}`);
  if (!link) return;

  const { data: existing, error: existErr } = await supabase
    .from("affiliate_commissions")
    .select("id")
    .eq("stripe_invoice_id", invoiceId)
    .maybeSingle();
  if (existErr) throw new Error(`affiliate commission lookup failed: ${existErr.message}`);
  if (existing) return;

  // Line items carry their price (with metadata) at the pinned version, so
  // only the charge needs expanding.
  const invoice = await stripe.invoices.retrieve(invoiceId, {
    expand: ["charge.balance_transaction"],
  });
  if ((invoice.amount_paid ?? 0) <= 0) return;
  const charge = invoice.charge as Stripe.Charge | string | null;
  if (!charge || typeof charge === "string") {
    console.warn(`[stripe-webhook] invoice ${invoiceId}: paid with no charge; no affiliate commission`);
    return;
  }
  const bt = charge.balance_transaction as Stripe.BalanceTransaction | string | null;
  if (!bt || typeof bt === "string") {
    // Every settled charge has one; without it the net is unknown. Throw so
    // Stripe retries the event rather than recording a guess.
    throw new Error(`invoice ${invoiceId}: charge has no balance transaction yet`);
  }

  const { data: affiliate, error: affErr } = await supabase
    .from("affiliates")
    .select("commission_bp")
    .eq("id", link.affiliate_id)
    .single();
  if (affErr) throw new Error(`affiliate rate lookup failed: ${affErr.message}`);

  const tax = invoiceTax(invoice);
  const base = commissionBase(bt.net, invoice.amount_paid, tax);
  const commission = affiliateCommission(base, affiliate.commission_bp);
  // A refund or chargeback that landed before this ran.
  const reversed = charge.disputed
    ? commission
    : affiliateReversal(commission, charge.amount, charge.amount_refunded ?? 0);
  const paidAt = invoice.status_transitions?.paid_at ?? charge.created;
  const lineTier =
    (invoice.lines?.data?.[0]?.price as Stripe.Price | null | undefined)?.metadata?.tier_id ?? null;

  const { error } = await supabase.from("affiliate_commissions").upsert(
    {
      affiliate_id: link.affiliate_id,
      user_id: link.user_id,
      stripe_customer_id: customerId,
      stripe_invoice_id: invoice.id,
      stripe_charge_id: charge.id,
      tier_id: lineTier ?? tierId,
      paid_at: isoFromUnix(paidAt) ?? new Date().toISOString(),
      invoice_currency: invoice.currency,
      amount_paid: invoice.amount_paid,
      tax_amount: tax,
      currency: bt.currency,
      gross_amount: bt.amount,
      fee_amount: bt.fee,
      net_amount: bt.net,
      base_amount: base,
      commission_bp: affiliate.commission_bp,
      commission_amount: commission,
      reversed_amount: reversed,
    },
    { onConflict: "stripe_invoice_id", ignoreDuplicates: true },
  );
  if (error) throw new Error(`affiliate commission insert failed: ${error.message}`);
  console.log(`[stripe-webhook] affiliate ${link.affiliate_id}: commission line for ${invoice.id}`);
}

/**
 * Takes back the affiliate's share of a refund or chargeback. `reversedShare`
 * is how much of the charge went back, in the charge's currency. Only ever
 * raises the reversal (refund events carry the running total, and a dispute
 * takes all it disputed), except when `allowLower` is set for a dispute the
 * seller won.
 *
 * If the line was already paid out, the reversal leaves it owing a negative
 * amount, which the next payout takes off (docs/AFFILIATES.md).
 */
async function reverseAffiliateCommission(
  charge: Stripe.Charge,
  reversedShare: number,
  allowLower = false,
): Promise<void> {
  const { data: line, error } = await supabase
    .from("affiliate_commissions")
    .select("id, affiliate_id, commission_amount, reversed_amount")
    .eq("stripe_charge_id", charge.id)
    .maybeSingle();
  if (isMissingTable(error)) return;
  if (error) throw new Error(`affiliate reversal lookup failed: ${error.message}`);
  if (!line) return;

  const target = affiliateReversal(line.commission_amount, charge.amount, reversedShare);
  const next = allowLower ? target : Math.max(line.reversed_amount, target);
  if (next === line.reversed_amount) return;

  const { error: updErr } = await supabase
    .from("affiliate_commissions")
    .update({ reversed_amount: next })
    .eq("id", line.id);
  if (updErr) throw new Error(`affiliate reversal failed: ${updErr.message}`);
  console.log(
    `[stripe-webhook] affiliate ${line.affiliate_id}: line ${line.id} reversed ${line.reversed_amount} -> ${next}`,
  );
}

async function handleSubscriptionUpdated(
  subscription: Stripe.Subscription,
): Promise<void> {
  const price = subscription.items.data[0]?.price;
  if (!price) {
    console.error(`[stripe-webhook] subscription ${subscription.id} has no price item`);
    return;
  }
  const { tier_id } = tierFromPrice(price);

  const { data, error } = await supabase
    .from("subscriptions")
    .update({
      tier_id,
      status: subscription.status,
      current_period_end: isoFromUnix(periodEndFromSubscription(subscription)),
      cancel_at_period_end: subscription.cancel_at_period_end ?? false,
    })
    .eq("stripe_subscription_id", subscription.id)
    .select("id");
  if (error) throw new Error(`subscriptions update failed: ${error.message}`);
  // A zero-row update is not a database error, so without this it is silent.
  // It means Stripe knows about a subscription we do not, and the row will
  // keep whatever status it last had - which is how a trial that ended in
  // August was still marked `trialing` in September.
  if ((data ?? []).length === 0) {
    console.error(
      `[stripe-webhook] no subscriptions row for ${subscription.id}; status ` +
        `${subscription.status} not applied`,
    );
  }
}

async function handleSubscriptionDeleted(
  subscription: Stripe.Subscription,
): Promise<void> {
  const { data, error } = await supabase
    .from("subscriptions")
    .update({ status: "canceled" })
    .eq("stripe_subscription_id", subscription.id)
    .select("id");
  if (error) throw new Error(`subscriptions cancel failed: ${error.message}`);
  if ((data ?? []).length === 0) {
    console.error(
      `[stripe-webhook] no subscriptions row for ${subscription.id}; cancel not applied`,
    );
  }
}

/** The issuer's decline code (insufficient_funds, expired_card...) for the admin roster. */
async function declineReason(invoice: Stripe.Invoice): Promise<string | null> {
  const id = typeof invoice.charge === "string" ? invoice.charge : invoice.charge?.id;
  if (!id) return null;
  try {
    const charge = await stripe.charges.retrieve(id);
    return charge.outcome?.reason ?? charge.failure_code ?? null;
  } catch (err) {
    console.warn(`invoice ${invoice.id}: decline reason unavailable: ${(err as Error).message}`);
    return null;
  }
}

async function handlePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  const subId = subscriptionIdFromInvoice(invoice);
  // One-off invoices genuinely have no subscription; those are not our concern
  // and are not an error. Anything else means the payload shape moved again,
  // and silence is what made this invisible last time.
  if (!subId) {
    if (!isSubscriptionInvoice(invoice)) return;
    throw new Error(
      `invoice ${invoice.id}: cannot resolve subscription id, Stripe payload shape has changed`,
    );
  }
  const { error } = await supabase
    .from("subscriptions")
    .update({ status: "past_due", past_due_since: new Date().toISOString() })
    .eq("stripe_subscription_id", subId)
    // Only stamp the FIRST failure. Stripe retries a failed invoice several
    // times over the dunning window, and re-stamping on each one would push
    // the 7-day grace period out indefinitely - the clock would restart every
    // time the card was tried again.
    .is("past_due_since", null);
  if (error) throw new Error(`past_due_since stamp failed: ${error.message}`);

  // The status itself is set unconditionally: a retry that fails must still
  // leave the row past_due even though the stamp above was skipped.
  const { error: statusErr } = await supabase
    .from("subscriptions")
    .update({ status: "past_due", last_decline_reason: await declineReason(invoice) })
    .eq("stripe_subscription_id", subId);
  if (statusErr) throw new Error(`past_due update failed: ${statusErr.message}`);
}

async function handlePaymentSucceeded(invoice: Stripe.Invoice): Promise<void> {
  const subId = subscriptionIdFromInvoice(invoice);
  if (!subId) {
    if (!isSubscriptionInvoice(invoice)) return;
    throw new Error(
      `invoice ${invoice.id}: cannot resolve subscription id, Stripe payload shape has changed`,
    );
  }

  // Money has actually arrived, so this account is a paying customer from now
  // on - that is what earns it a grace period the next time a charge fails.
  // Stamped only when absent so it records the FIRST payment, and cleared of
  // any past_due clock since the failure run is over.
  // A trial's £0 opening invoice also fires this; it is not money arriving.
  // An instant purchase's first invoice usually lands before the checkout
  // event has written the row, so this misses it; handleSubscriptionCheckout
  // stamps that one.
  if (invoice.amount_paid > 0) {
    const { error: paidErr } = await supabase
      .from("subscriptions")
      .update({ first_paid_at: new Date().toISOString() })
      .eq("stripe_subscription_id", subId)
      .is("first_paid_at", null);
    if (paidErr) throw new Error(`first_paid_at stamp failed: ${paidErr.message}`);
  }

  const { error: clearErr } = await supabase
    .from("subscriptions")
    .update({ past_due_since: null, last_decline_reason: null })
    .eq("stripe_subscription_id", subId);
  if (clearErr) throw new Error(`past_due_since clear failed: ${clearErr.message}`);

  const { error } = await supabase
    .from("subscriptions")
    .update({ status: "active" })
    .eq("stripe_subscription_id", subId)
    .eq("status", "past_due");
  if (error) throw new Error(`active reset failed: ${error.message}`);

  await markReferralConverted(invoice, subId);
}

// Referral conversion: the referee's first PAID invoice flips their pending
// referral to 'converted' (the reward itself is granted 7 days later by
// process-referral-rewards). No billing_reason logic needed: a pending row
// exists at most once per referee, so the status guard makes every later
// invoice a no-op. Trials convert on the first real charge at day 7
// (billing_reason 'subscription_cycle'), which amount_paid > 0 covers.
async function markReferralConverted(
  invoice: Stripe.Invoice,
  subId: string,
): Promise<void> {
  if (!invoice.amount_paid || invoice.amount_paid <= 0) return;

  // Invoices carry no client_reference_id; map back to our user through the
  // subscriptions row. A miss is NOT an error - this invoice event can race
  // checkout.session.completed - and the next cycle's invoice heals it.
  const { data: subRow, error: lookupError } = await supabase
    .from("subscriptions")
    .select("user_id")
    .eq("stripe_subscription_id", subId)
    .maybeSingle();
  if (lookupError) {
    throw new Error(`referral lookup failed: ${lookupError.message}`);
  }
  if (!subRow) return;

  const { error } = await supabase
    .from("referrals")
    .update({ status: "converted", converted_at: new Date().toISOString() })
    .eq("referee_id", subRow.user_id)
    .eq("status", "pending");
  if (error) throw new Error(`referral convert failed: ${error.message}`);
}

// A referral reward is granted 7 days after the referee's first paid invoice
// (process-referral-rewards). If that payment is refunded or disputed inside
// the hold, the reward should not pay out: void the referral before the daily
// job reaches it. Without this, a referee could pay, trigger the conversion,
// then reclaim the money via refund/chargeback while staying subscribed, and
// the referrer would still collect a free month (the job only checks that the
// referee is still entitled, not that the payment stuck).
async function voidReferralForCharge(charge: Stripe.Charge): Promise<void> {
  // charge -> invoice -> subscription -> our subscriptions row -> referee.
  const invoiceId =
    typeof charge.invoice === "string" ? charge.invoice : charge.invoice?.id;
  if (!invoiceId) return; // one-off charge, not a subscription payment

  // Retrieved through the SDK rather than read off the event, so this one gets
  // the pinned API version's shape. It still goes through the shared reader:
  // one place to change when Stripe moves the field again.
  const invoice = await stripe.invoices.retrieve(invoiceId);
  const subId = subscriptionIdFromInvoice(invoice);
  if (!subId) return;

  const { data: subRow, error: lookupError } = await supabase
    .from("subscriptions")
    .select("user_id")
    .eq("stripe_subscription_id", subId)
    .maybeSingle();
  if (lookupError) {
    throw new Error(`refund referral lookup failed: ${lookupError.message}`);
  }
  if (!subRow) return;

  // Only void rewards that have NOT been paid out yet. A row already 'rewarded'
  // means the credit was granted (and may already be spent on an invoice);
  // reversing that is a money operation we do not do automatically. Flag it
  // for manual review instead. The referral id is the only identifier logged.
  const { data: alreadyRewarded } = await supabase
    .from("referrals")
    .select("id")
    .eq("referee_id", subRow.user_id)
    .eq("status", "rewarded")
    .maybeSingle();
  if (alreadyRewarded) {
    console.warn(
      `[stripe-webhook] refund/dispute on referee whose referral ` +
        `${alreadyRewarded.id} was already rewarded; manual review needed`,
    );
    return;
  }

  // Void any pre-payout referral for this referee. The status guard makes this
  // a no-op if there is nothing to void.
  const { data: voided, error: voidError } = await supabase
    .from("referrals")
    .update({ status: "void" })
    .eq("referee_id", subRow.user_id)
    .in("status", ["pending", "converted", "rewarding"])
    .select("id");
  if (voidError) {
    throw new Error(`refund referral void failed: ${voidError.message}`);
  }
  if ((voided ?? []).length > 0) {
    console.log(
      `[stripe-webhook] voided referral(s) after refund/dispute: ` +
        voided!.map((r) => r.id).join(","),
    );
  }
}

Deno.serve(async (req) => {
  const signature = req.headers.get("Stripe-Signature");
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature!,
      Deno.env.get("STRIPE_WEBHOOK_SECRET")!,
      undefined,
      cryptoProvider,
    );
  } catch (err) {
    return new Response(`Webhook error: ${(err as Error).message}`, {
      status: 400,
    });
  }

  console.log(`[stripe-webhook] received ${event.type} id=${event.id}`);

  // A signed event from the wrong Stripe mode (test event hitting the live
  // project or vice versa) must never touch subscription rows.
  const expectLive = (Deno.env.get("STRIPE_SECRET_KEY") ?? "").startsWith(
    "sk_live_",
  );
  if (event.livemode !== expectLive) {
    console.log(
      `[stripe-webhook] ignoring ${event.id}: livemode=${event.livemode}, expected ${expectLive}`,
    );
    return new Response(
      JSON.stringify({ received: true, ignored: "livemode_mismatch" }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  }

  // Replay guard: a still-signed old event can be redelivered (or maliciously
  // replayed within the signature tolerance window) and would regress
  // tier/status. Processed ids are recorded AFTER successful handling below,
  // so a 500 still lets Stripe's retry go through.
  const { data: seen, error: seenErr } = await supabase
    .from("stripe_webhook_events")
    .select("id")
    .eq("id", event.id)
    .maybeSingle();
  if (seenErr) {
    console.error(`[stripe-webhook] dedup lookup failed:`, seenErr.message);
    return new Response(JSON.stringify({ error: "dedup lookup failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
  if (seen) {
    console.log(`[stripe-webhook] duplicate ${event.id}, skipping`);
    return new Response(
      JSON.stringify({ received: true, ignored: "duplicate" }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.log(
          `[stripe-webhook] checkout.session.completed mode=${session.mode} ` +
            `client_reference_id=${session.client_reference_id} ` +
            `subscription=${session.subscription}`,
        );
        if (session.mode === "subscription") {
          await handleSubscriptionCheckout(session);
          console.log(`[stripe-webhook] subscription insert succeeded`);
          if (typeof session.subscription === "string") {
            const who = await whoFor(session.subscription);
            await notifyPayment({
              // A trial and an instant purchase both arrive here; the row's
              // status is what tells them apart.
              event: who.status === "trialing" ? "New trial" : "New subscription",
              email: who.email,
              tier: who.tier,
              status: who.status,
              amount: session.amount_total,
              currency: session.currency,
            });
          }
        }
        break;
      }
      case "customer.subscription.updated": {
        await handleSubscriptionUpdated(
          event.data.object as Stripe.Subscription,
        );
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(sub);
        const who = await whoFor(sub.id);
        await notifyPayment({
          event: "Subscription cancelled",
          email: who.email,
          tier: who.tier,
          status: "canceled",
        });
        break;
      }
      case "invoice.payment_failed": {
        const inv = event.data.object as Stripe.Invoice;
        await handlePaymentFailed(inv);
        const subId = subscriptionIdFromInvoice(inv);
        if (subId) {
          const who = await whoFor(subId);
          await notifyPayment({
            event: "Payment failed",
            email: who.email,
            tier: who.tier,
            status: who.status,
            amount: inv.amount_due,
            currency: inv.currency,
            // first_paid_at null means this is a trial that never converted,
            // which is a different conversation from a regular's card bouncing.
            note: who.status === "past_due" ? "check whether they have ever paid" : null,
          });
        }
        break;
      }
      case "invoice.payment_succeeded": {
        const inv = event.data.object as Stripe.Invoice;
        await handlePaymentSucceeded(inv);
        if ((inv.amount_paid ?? 0) > 0) {
          const invCustomer =
            typeof inv.customer === "string" ? inv.customer : inv.customer?.id ?? null;
          await recordAffiliateCommission(inv.id, invCustomer, null);
        }
        const subId = subscriptionIdFromInvoice(inv);
        // Only real money. A zero-value invoice is a trial opening, and
        // checkout.session.completed has already said so. An instant
        // purchase's first invoice (subscription_create) is skipped too:
        // "New subscription" carries its amount, so this would be a second
        // email for one purchase. Checkout is the only thing that creates
        // subscriptions, so nothing else reaches this branch.
        if (
          subId &&
          (inv.amount_paid ?? 0) > 0 &&
          inv.billing_reason !== "subscription_create"
        ) {
          const who = await whoFor(subId);
          await notifyPayment({
            event: "Payment received",
            email: who.email,
            tier: who.tier,
            status: who.status,
            amount: inv.amount_paid,
            currency: inv.currency,
          });
        }
        break;
      }
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        await voidReferralForCharge(charge);
        // amount_refunded is the running total across partial refunds.
        await reverseAffiliateCommission(charge, charge.amount_refunded ?? 0);
        await notifyPayment({
          event: "Refund issued",
          email: charge.billing_details?.email ?? null,
          amount: charge.amount_refunded,
          currency: charge.currency,
        });
        break;
      }
      case "charge.dispute.created": {
        // The dispute carries the disputed charge id; resolve to the charge.
        const dispute = event.data.object as Stripe.Dispute;
        const chargeId =
          typeof dispute.charge === "string"
            ? dispute.charge
            : dispute.charge?.id;
        if (chargeId) {
          const charge = await stripe.charges.retrieve(chargeId);
          await voidReferralForCharge(charge);
          await reverseAffiliateCommission(charge, dispute.amount);
          await notifyPayment({
            event: "Dispute opened",
            email: charge.billing_details?.email ?? null,
            amount: dispute.amount,
            currency: dispute.currency,
            note: dispute.reason ?? null,
          });
        }
        break;
      }
      case "charge.dispute.closed": {
        // A dispute we won gives the money back, so the affiliate's share is
        // owed again, less anything refunded. A lost one stays taken back.
        // Needs the event enabled on the endpoint (docs/STRIPE.md).
        const dispute = event.data.object as Stripe.Dispute;
        const chargeId =
          typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;
        if (chargeId && dispute.status === "won") {
          const charge = await stripe.charges.retrieve(chargeId);
          await reverseAffiliateCommission(charge, charge.amount_refunded ?? 0, true);
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error(`[stripe-webhook] ${event.type} failed:`, err);
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }

  // Record success for the replay guard; prune entries past Stripe's retry
  // horizon so the table stays tiny. Both best-effort: a failure here must
  // not turn a processed event into a 500 (Stripe would redeliver it).
  const { error: recordErr } = await supabase
    .from("stripe_webhook_events")
    .upsert(
      { id: event.id, type: event.type },
      { onConflict: "id", ignoreDuplicates: true },
    );
  if (recordErr) {
    console.error(`[stripe-webhook] dedup record failed:`, recordErr.message);
  } else {
    await supabase
      .from("stripe_webhook_events")
      .delete()
      .lt(
        "received_at",
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      );
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
