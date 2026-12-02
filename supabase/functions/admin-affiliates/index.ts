// deno-lint-ignore-file
// admin-affiliates: the writes on /admin/finance/affiliates that need Stripe.
//
//   { action: "create", name, email?, code, commissionPercent?, notes? }
//     Adds an affiliate: the row, then a Stripe promotion code for their code
//     on the shared 20%-off-the-first-month coupon (created here on first
//     use). Answers { ok: true, id } or { error } with code_taken,
//     invalid_name, invalid_email, invalid_code, invalid_rate, invalid_notes
//     or stripe_failed.
//
//   { action: "setActive", id, active }
//     Switches the promotion code on or off in Stripe, then the row. An
//     inactive affiliate's code and link stop working for new customers; the
//     customers they already brought in keep earning them commission.
//
// Everything else about affiliates (the lists, editing a name, recording a
// payout) is plain database work in SECURITY DEFINER functions (migration
// 074), called by the console directly.
//
// Auth: the shared admin gate (getUser, AAL2, admin_users). Never logs a
// name or email; ids only.

import Stripe from "https://esm.sh/stripe@17.0.0?target=deno";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders as sharedCorsHeaders } from "../_shared/security.ts";
import { requireAdmin } from "../_shared/admin-gate.ts";
import {
  AFFILIATE_COUPON,
  DEFAULT_COMMISSION_BP,
  commissionPercentToBp,
  normaliseAffiliateCode,
} from "../_shared/affiliates.ts";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  apiVersion: "2025-02-24.acacia",
  httpClient: Stripe.createFetchHttpClient(),
});

const corsHeaders = sharedCorsHeaders();

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** The shared coupon, created the first time anyone needs it. */
async function ensureCoupon(): Promise<void> {
  try {
    await stripe.coupons.retrieve(AFFILIATE_COUPON.id);
  } catch {
    await stripe.coupons.create({
      id: AFFILIATE_COUPON.id,
      percent_off: AFFILIATE_COUPON.percent_off,
      duration: AFFILIATE_COUPON.duration,
      duration_in_months: AFFILIATE_COUPON.duration_in_months,
      name: AFFILIATE_COUPON.name,
    });
  }
}

type Admin = ReturnType<typeof createClient>;

async function audit(
  admin: Admin,
  actor: string,
  action: string,
  id: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  // Best effort, like admin-change-plan: the change itself has happened.
  const { error } = await admin.from("admin_audit_log").insert({
    actor_id: actor,
    action,
    target_table: "affiliates",
    target_id: id,
    metadata,
  });
  if (error) console.error(`[admin-affiliates] audit insert failed: ${error.message}`);
}

async function create(admin: Admin, actor: string, body: Record<string, unknown>): Promise<Response> {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 1 || name.length > 100) return json({ error: "invalid_name" }, 400);

  const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (rawEmail && (rawEmail.length > 254 || !EMAIL_RE.test(rawEmail))) {
    return json({ error: "invalid_email" }, 400);
  }

  const code = normaliseAffiliateCode(body.code);
  if (!code) return json({ error: "invalid_code" }, 400);

  const hasRate = body.commissionPercent !== undefined && body.commissionPercent !== null &&
    body.commissionPercent !== "";
  const bp = hasRate ? commissionPercentToBp(body.commissionPercent) : DEFAULT_COMMISSION_BP;
  if (bp === null) return json({ error: "invalid_rate" }, 400);

  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  if (notes.length > 1000) return json({ error: "invalid_notes" }, 400);

  try {
    await ensureCoupon();
  } catch (err) {
    console.error(`[admin-affiliates] coupon setup failed: ${(err as Error).message}`);
    return json({ error: "stripe_failed" }, 502);
  }

  // The row first, so the unique code is claimed in our database before
  // Stripe hears of it.
  const { data: row, error: insErr } = await admin
    .from("affiliates")
    .insert({
      name,
      contact_email: rawEmail || null,
      code,
      commission_bp: bp,
      notes: notes || null,
    })
    .select("id")
    .single();
  if (insErr) {
    if (insErr.code === "23505") return json({ error: "code_taken" }, 409);
    console.error(`[admin-affiliates] insert failed: ${insErr.message}`);
    return json({ error: "insert_failed" }, 500);
  }

  let promo: Stripe.PromotionCode;
  try {
    promo = await stripe.promotionCodes.create({
      coupon: AFFILIATE_COUPON.id,
      code,
      metadata: { affiliate_id: row.id },
    });
  } catch (err) {
    await admin.from("affiliates").delete().eq("id", row.id);
    const e = err as { code?: string; message?: string };
    // Stripe codes are unique among active promotion codes: a win-back code
    // or one made by hand in the dashboard can hold it.
    if (e.code === "resource_already_exists" || /already exists/i.test(e.message ?? "")) {
      return json({ error: "code_taken" }, 409);
    }
    console.error(`[admin-affiliates] promotion code create failed: ${e.message}`);
    return json({ error: "stripe_failed" }, 502);
  }

  const { error: updErr } = await admin
    .from("affiliates")
    .update({ stripe_promotion_code_id: promo.id })
    .eq("id", row.id);
  if (updErr) {
    // Without the id nothing could find this affiliate's customers, so undo
    // both halves rather than leave a code that pays no one.
    console.error(`[admin-affiliates] promotion code save failed: ${updErr.message}`);
    await stripe.promotionCodes.update(promo.id, { active: false }).catch(() => {});
    await admin.from("affiliates").delete().eq("id", row.id);
    return json({ error: "insert_failed" }, 500);
  }

  // The code and rate are not personal data; the name and email stay out.
  await audit(admin, actor, "affiliate.create", row.id, { code, commission_bp: bp });
  return json({ ok: true, id: row.id });
}

async function setActive(admin: Admin, actor: string, body: Record<string, unknown>): Promise<Response> {
  const id = typeof body.id === "string" ? body.id : "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || typeof body.active !== "boolean") {
    return json({ error: "invalid_request" }, 400);
  }
  const active = body.active;

  const { data: row, error } = await admin
    .from("affiliates")
    .select("id, active, stripe_promotion_code_id")
    .eq("id", id)
    .maybeSingle();
  if (error) return json({ error: "lookup_failed" }, 500);
  if (!row) return json({ error: "not_found" }, 404);
  if (row.active === active) return json({ ok: true });

  // Stripe first: a code switched off in our database but still live in
  // Stripe would keep handing out the discount.
  if (row.stripe_promotion_code_id) {
    try {
      await stripe.promotionCodes.update(row.stripe_promotion_code_id, { active });
    } catch (err) {
      console.error(`[admin-affiliates] promotion code ${active ? "on" : "off"} failed: ${(err as Error).message}`);
      return json({ error: "stripe_failed" }, 502);
    }
  }

  const { error: updErr } = await admin
    .from("affiliates")
    .update({ active, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (updErr) {
    console.error(`[admin-affiliates] active update failed: ${updErr.message}`);
    return json({ error: "update_failed" }, 500);
  }

  await audit(admin, actor, "affiliate.set_active", id, { active });
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const gate = await requireAdmin(req, admin, corsHeaders);
  if (gate instanceof Response) return gate;

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object") throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "invalid_request" }, 400);
  }

  switch (body.action) {
    case "create":
      return create(admin, gate, body);
    case "setActive":
      return setActive(admin, gate, body);
    default:
      return json({ error: "invalid_request" }, 400);
  }
});
