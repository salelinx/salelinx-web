-- Affiliate program: partners who share a code (JANE20) or a link
-- (salelinx.com/p/JANE20) earn 30% of what SaleLinx keeps after Stripe's fee
-- on every payment the customers they bring in make, for as long as those
-- customers keep paying. Customers who use the code get 20% off their first
-- month. Payouts are made by hand (a bank transfer, or Stripe Global Payouts)
-- and recorded in /admin/finance/affiliates. See docs/AFFILIATES.md.
--
-- Changes:
--   1. affiliates: one row per partner, with the Stripe promotion code that
--      carries their code. Written by the admin-affiliates Edge Function
--      (service role), because creating the promotion code needs Stripe.
--   2. affiliate_link_claims: an account that followed an affiliate link and
--      has not checked out yet. create-checkout-session reads it through
--      my_affiliate_offer() and applies the code for them.
--   3. affiliate_customers: which Stripe customer belongs to which affiliate.
--      Written by stripe-webhook when a checkout used an affiliate's code.
--      The first code wins.
--   4. affiliate_commissions: one line per paid invoice of an affiliate's
--      customer, written by stripe-webhook, with what Stripe settled, its fee,
--      the commission and anything taken back by a refund or chargeback.
--   5. affiliate_payouts and affiliate_payout_lines: what was paid, when, and
--      which commission lines it covered.
--   6. claim_affiliate(), my_affiliate_offer(): the signed-in user's side.
--   7. admin_list_affiliates(), admin_affiliate_detail(),
--      admin_record_affiliate_payout(), admin_delete_affiliate_payout(),
--      admin_update_affiliate(): the console's side, all behind is_admin().
--
-- Money: every amount on a commission line is in Stripe's settlement currency
-- (GBP for this account), in minor units, read from the payment's balance
-- transaction, so EUR and USD payments arrive already converted. Payouts sum
-- GBP lines only; a line in any other currency would only appear if
-- multi-currency settlement were switched on, and the console flags it.
--
-- The hold: a line is owed 30 days after the customer paid
-- (affiliate_hold()). Before that it is "in hold", so a quick refund or
-- chargeback can still take it back before anyone is paid. A reversal after a
-- line was paid out leaves that line owing a negative amount, which comes off
-- the affiliate's next payout.
--
-- Personal data (docs/GDPR.md): affiliates holds each partner's name and
-- contact email. affiliate_customers and affiliate_link_claims link a
-- customer's account to a partner and cascade on account deletion.
-- affiliate_commissions are accounting records of money owed and paid, so
-- they outlive a deleted customer: user_id is set to NULL, which leaves no
-- link to the person in our database (the Stripe invoice and charge ids point
-- at records Stripe keeps for tax law anyway, as the privacy policy says).
-- Affiliates never see who their customers are; the console's statement
-- numbers them instead.
--
-- Apply by hand (supabase db query --linked -f), never db push. Re-runnable.
-- Apply it BEFORE deploying the web app (proxy.ts calls claim_affiliate) and
-- the stripe-webhook / create-checkout-session / admin-affiliates functions.
-- Each of those degrades safely without it, but a link clicked before the
-- migration is applied is not remembered.

BEGIN;

-- =============================================================================
-- 1. affiliates
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.affiliates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  contact_email TEXT CHECK (
    contact_email IS NULL
    OR (char_length(contact_email) <= 254 AND contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
  ),
  -- What customers type at checkout and what the link carries: upper case
  -- letters and digits only, so it reads the same said out loud.
  code TEXT NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{3,20}$'),
  -- The Stripe promotion code (promo_...) behind it, in whichever Stripe mode
  -- the functions' key is. NULL only for the moment between the row being
  -- written and Stripe answering.
  stripe_promotion_code_id TEXT UNIQUE,
  -- Basis points of what Stripe settled after its fee: 3000 = 30%.
  commission_bp INTEGER NOT NULL DEFAULT 3000 CHECK (commission_bp BETWEEN 1 AND 10000),
  -- Inactive stops new customers (the promotion code is switched off in
  -- Stripe too); customers already brought in keep earning.
  active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT CHECK (notes IS NULL OR char_length(notes) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.affiliates IS
  'Affiliate partners and the Stripe promotion code behind each code. Written by the admin-affiliates Edge Function; read through admin_* RPCs. See docs/AFFILIATES.md.';

-- No client policies: the Edge Functions use the service role, everything
-- else goes through the SECURITY DEFINER functions below.
ALTER TABLE public.affiliates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.affiliates FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 2. affiliate_link_claims
-- =============================================================================
-- Written by claim_affiliate() on the first signed-in request that carries
-- the slx_aff cookie (proxy.ts). One per account: a later link replaces an
-- earlier one (last click wins). Deleted once the account checks out with
-- the code.

CREATE TABLE IF NOT EXISTS public.affiliate_link_claims (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS affiliate_link_claims_affiliate_idx
  ON public.affiliate_link_claims (affiliate_id);

ALTER TABLE public.affiliate_link_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.affiliate_link_claims FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 3. affiliate_customers
-- =============================================================================
-- Keyed on the Stripe customer, because that is what every later invoice
-- carries. The affiliate FK has no ON DELETE: an affiliate with customers
-- cannot be deleted, only made inactive.

CREATE TABLE IF NOT EXISTS public.affiliate_customers (
  stripe_customer_id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id),
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS affiliate_customers_affiliate_idx
  ON public.affiliate_customers (affiliate_id);
CREATE INDEX IF NOT EXISTS affiliate_customers_user_idx
  ON public.affiliate_customers (user_id);

ALTER TABLE public.affiliate_customers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.affiliate_customers FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 4. affiliate_commissions
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.affiliate_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id),
  -- SET NULL, not CASCADE: this is a record of money owed and paid, and it
  -- has to survive the customer deleting their account (see the header).
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  stripe_customer_id TEXT NOT NULL,
  -- One line per invoice: the webhook can deliver the same payment twice.
  stripe_invoice_id TEXT NOT NULL UNIQUE,
  -- How a refund or chargeback finds its line.
  stripe_charge_id TEXT UNIQUE,
  tier_id TEXT,
  paid_at TIMESTAMPTZ NOT NULL,
  -- What the customer paid, in the currency they paid in, and the tax (VAT)
  -- inside it, which is not revenue.
  invoice_currency TEXT NOT NULL,
  amount_paid INTEGER NOT NULL CHECK (amount_paid >= 0),
  tax_amount INTEGER NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  -- The balance transaction: settlement currency, what landed before and
  -- after Stripe's fee.
  currency TEXT NOT NULL,
  gross_amount INTEGER NOT NULL,
  fee_amount INTEGER NOT NULL,
  net_amount INTEGER NOT NULL,
  -- What the commission is a share of: net_amount less the tax's share of
  -- it (equal to net_amount while no invoice carries tax).
  base_amount INTEGER NOT NULL CHECK (base_amount >= 0),
  commission_bp INTEGER NOT NULL CHECK (commission_bp BETWEEN 1 AND 10000),
  commission_amount INTEGER NOT NULL CHECK (commission_amount >= 0),
  -- Taken back by refunds and chargebacks on this payment, never more than
  -- the commission.
  reversed_amount INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT affiliate_commissions_reversed_range
    CHECK (reversed_amount BETWEEN 0 AND commission_amount)
);

CREATE INDEX IF NOT EXISTS affiliate_commissions_affiliate_idx
  ON public.affiliate_commissions (affiliate_id, paid_at);
CREATE INDEX IF NOT EXISTS affiliate_commissions_user_idx
  ON public.affiliate_commissions (user_id);

ALTER TABLE public.affiliate_commissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.affiliate_commissions FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 5. affiliate_payouts, affiliate_payout_lines
-- =============================================================================
-- A payout is recorded after the money has been sent (by bank transfer or
-- Stripe Global Payouts). Its lines say how much of each commission line it
-- covered, so a line's unpaid balance is
--   commission_amount - reversed_amount - SUM(payout line amounts)
-- and deleting a payout recorded by mistake puts its lines back to owed.

CREATE TABLE IF NOT EXISTS public.affiliate_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'gbp',
  paid_on DATE NOT NULL,
  -- The bank or Stripe payout reference, for matching the statement.
  reference TEXT CHECK (reference IS NULL OR char_length(reference) <= 200),
  -- The admin who recorded it: SET NULL so deleting an admin keeps the
  -- record (the docs/GDPR.md admin-attribution exception).
  recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS affiliate_payouts_affiliate_idx
  ON public.affiliate_payouts (affiliate_id, paid_on);

ALTER TABLE public.affiliate_payouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.affiliate_payouts FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.affiliate_payout_lines (
  payout_id UUID NOT NULL REFERENCES public.affiliate_payouts(id) ON DELETE CASCADE,
  commission_id UUID NOT NULL REFERENCES public.affiliate_commissions(id),
  -- Negative when the payout took back a reversal on a line paid earlier.
  amount INTEGER NOT NULL CHECK (amount <> 0),
  PRIMARY KEY (payout_id, commission_id)
);

CREATE INDEX IF NOT EXISTS affiliate_payout_lines_commission_idx
  ON public.affiliate_payout_lines (commission_id);

ALTER TABLE public.affiliate_payout_lines ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.affiliate_payout_lines FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- affiliate_hold() - how long a commission waits before it is owed
-- =============================================================================
-- One place for the 30 days, used by every function below. Called only from
-- SECURITY DEFINER functions, so no client role needs it.

CREATE OR REPLACE FUNCTION public.affiliate_hold()
RETURNS INTERVAL
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT INTERVAL '30 days';
$$;

REVOKE ALL ON FUNCTION public.affiliate_hold() FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 6a. claim_affiliate(code) - remember the affiliate link an account followed
-- =============================================================================
-- Called by proxy.ts on the first signed-in request carrying slx_aff. Returns
-- FALSE instead of raising for every refusal: it runs on the request path and
-- must never break a page.
--
-- Refuses an unknown or inactive code, and an account that has paid us before
-- or has a plan now: the program pays for new customers only.
-- Last click wins: claiming an affiliate link deletes a pending referral, so
-- the account is not promised (and credited for) two discounts. A referral
-- link clicked afterwards wins back through the timestamps in
-- my_affiliate_offer().

CREATE OR REPLACE FUNCTION public.claim_affiliate(p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_code TEXT;
  v_affiliate UUID;
BEGIN
  IF v_user IS NULL THEN
    RETURN FALSE;
  END IF;

  v_code := upper(regexp_replace(COALESCE(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  IF v_code !~ '^[A-Z0-9]{3,20}$' THEN
    RETURN FALSE;
  END IF;

  SELECT a.id INTO v_affiliate
  FROM public.affiliates a
  WHERE a.code = v_code
    AND a.active
    AND a.stripe_promotion_code_id IS NOT NULL;
  IF v_affiliate IS NULL THEN
    RETURN FALSE;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.subscriptions s
    WHERE s.user_id = v_user
      AND (
        s.first_paid_at IS NOT NULL
        OR s.status IN ('active', 'trialing', 'past_due', 'unpaid', 'paused')
      )
  ) THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.affiliate_link_claims (user_id, affiliate_id, claimed_at)
  VALUES (v_user, v_affiliate, NOW())
  ON CONFLICT (user_id) DO UPDATE
    SET affiliate_id = EXCLUDED.affiliate_id,
        claimed_at = EXCLUDED.claimed_at;

  DELETE FROM public.referrals r
  WHERE r.referee_id = v_user
    AND r.status = 'pending';

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_affiliate(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_affiliate(TEXT) TO authenticated;

-- =============================================================================
-- 6b. my_affiliate_offer() - the promotion code checkout should apply
-- =============================================================================
-- For create-checkout-session, running as the caller. The Stripe promotion
-- code id of the affiliate whose link this account followed, or NULL when:
--   - there is no claim, or it is more than 30 days old (the link's window)
--   - the affiliate is inactive
--   - the account has paid us before (new customers only)
--   - a referral link was claimed after the affiliate link (last click wins)
-- The id is the code the visitor was promised; it is not a secret.

CREATE OR REPLACE FUNCTION public.my_affiliate_offer()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.stripe_promotion_code_id
  FROM public.affiliate_link_claims c
  JOIN public.affiliates a ON a.id = c.affiliate_id
  WHERE c.user_id = auth.uid()
    AND c.claimed_at > NOW() - INTERVAL '30 days'
    AND a.active
    AND a.stripe_promotion_code_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.subscriptions s
      WHERE s.user_id = c.user_id AND s.first_paid_at IS NOT NULL
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.referrals r
      WHERE r.referee_id = c.user_id
        AND r.status = 'pending'
        AND r.created_at > c.claimed_at
    )
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.my_affiliate_offer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_affiliate_offer() TO authenticated;

-- =============================================================================
-- 7a. admin_list_affiliates() - the /admin/finance/affiliates table
-- =============================================================================
-- Totals per affiliate, GBP lines only (see the header). "Balance" below is a
-- line's commission less reversals less what payouts already covered.
--   earned        commission less reversals, all time
--   owed          balance of lines past the hold: what the next payout is
--   in_hold       balance of lines still inside the hold
--   paid          sum of payouts
-- customers counts accounts linked to the affiliate; paying and trialing
-- count those whose Stripe subscription is in that state now.

CREATE OR REPLACE FUNCTION public.admin_list_affiliates()
RETURNS TABLE (
  id UUID,
  name TEXT,
  contact_email TEXT,
  code TEXT,
  active BOOLEAN,
  commission_bp INTEGER,
  has_promotion_code BOOLEAN,
  created_at TIMESTAMPTZ,
  customers BIGINT,
  paying BIGINT,
  trialing BIGINT,
  earned BIGINT,
  owed BIGINT,
  in_hold BIGINT,
  paid BIGINT,
  last_paid_on DATE,
  other_currency_lines BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH balances AS (
    SELECT
      c.affiliate_id,
      c.currency,
      c.paid_at,
      c.commission_amount - c.reversed_amount AS earned,
      c.commission_amount - c.reversed_amount
        - COALESCE((
            SELECT SUM(pl.amount) FROM public.affiliate_payout_lines pl
            WHERE pl.commission_id = c.id
          ), 0) AS balance
    FROM public.affiliate_commissions c
  )
  SELECT
    a.id,
    a.name,
    a.contact_email,
    a.code,
    a.active,
    a.commission_bp,
    a.stripe_promotion_code_id IS NOT NULL,
    a.created_at,
    (SELECT COUNT(*) FROM public.affiliate_customers ac WHERE ac.affiliate_id = a.id),
    (SELECT COUNT(DISTINCT ac.stripe_customer_id)
       FROM public.affiliate_customers ac
       JOIN public.subscriptions s ON s.stripe_customer_id = ac.stripe_customer_id
      WHERE ac.affiliate_id = a.id AND s.status IN ('active', 'past_due')),
    (SELECT COUNT(DISTINCT ac.stripe_customer_id)
       FROM public.affiliate_customers ac
       JOIN public.subscriptions s ON s.stripe_customer_id = ac.stripe_customer_id
      WHERE ac.affiliate_id = a.id AND s.status = 'trialing'),
    COALESCE((SELECT SUM(b.earned) FROM balances b
               WHERE b.affiliate_id = a.id AND b.currency = 'gbp'), 0)::BIGINT,
    COALESCE((SELECT SUM(b.balance) FROM balances b
               WHERE b.affiliate_id = a.id AND b.currency = 'gbp'
                 AND b.paid_at <= NOW() - public.affiliate_hold()), 0)::BIGINT,
    COALESCE((SELECT SUM(b.balance) FROM balances b
               WHERE b.affiliate_id = a.id AND b.currency = 'gbp'
                 AND b.paid_at > NOW() - public.affiliate_hold()), 0)::BIGINT,
    COALESCE((SELECT SUM(p.amount) FROM public.affiliate_payouts p
               WHERE p.affiliate_id = a.id), 0)::BIGINT,
    (SELECT MAX(p.paid_on) FROM public.affiliate_payouts p WHERE p.affiliate_id = a.id),
    (SELECT COUNT(*) FROM public.affiliate_commissions c
      WHERE c.affiliate_id = a.id AND c.currency <> 'gbp')
  FROM public.affiliates a
  WHERE public.is_admin()
  ORDER BY a.active DESC, a.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.admin_list_affiliates() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_affiliates() TO authenticated;

-- =============================================================================
-- 7b. admin_affiliate_detail(id) - one affiliate's lines and payouts
-- =============================================================================
-- JSONB: { affiliate, lines, payouts }, or NULL for a non-admin or an unknown
-- id. Lines carry the Stripe customer id so the console can number customers
-- on the statement; never a name or email. matures_at is when a line becomes
-- owed.

CREATE OR REPLACE FUNCTION public.admin_affiliate_detail(p_affiliate_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_affiliate JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN NULL;
  END IF;

  SELECT jsonb_build_object(
    'id', a.id,
    'name', a.name,
    'contact_email', a.contact_email,
    'code', a.code,
    'active', a.active,
    'commission_bp', a.commission_bp,
    'has_promotion_code', a.stripe_promotion_code_id IS NOT NULL,
    'notes', a.notes,
    'created_at', a.created_at,
    'customers', (SELECT COUNT(*) FROM public.affiliate_customers ac WHERE ac.affiliate_id = a.id)
  )
  INTO v_affiliate
  FROM public.affiliates a
  WHERE a.id = p_affiliate_id;

  IF v_affiliate IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'affiliate', v_affiliate,
    'now', NOW(),
    'hold_days', EXTRACT(DAY FROM public.affiliate_hold())::INT,
    'lines', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', c.id,
        'stripe_customer_id', c.stripe_customer_id,
        'tier_id', c.tier_id,
        'paid_at', c.paid_at,
        'matures_at', c.paid_at + public.affiliate_hold(),
        'invoice_currency', c.invoice_currency,
        'amount_paid', c.amount_paid,
        'tax_amount', c.tax_amount,
        'currency', c.currency,
        'gross_amount', c.gross_amount,
        'fee_amount', c.fee_amount,
        'net_amount', c.net_amount,
        'base_amount', c.base_amount,
        'commission_bp', c.commission_bp,
        'commission_amount', c.commission_amount,
        'reversed_amount', c.reversed_amount,
        'paid_out', COALESCE((
          SELECT SUM(pl.amount) FROM public.affiliate_payout_lines pl
          WHERE pl.commission_id = c.id
        ), 0),
        'payout_ids', COALESCE((
          SELECT jsonb_agg(pl.payout_id) FROM public.affiliate_payout_lines pl
          WHERE pl.commission_id = c.id
        ), '[]'::jsonb)
      ) ORDER BY c.paid_at, c.id)
      FROM public.affiliate_commissions c
      WHERE c.affiliate_id = p_affiliate_id
    ), '[]'::jsonb),
    'payouts', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', p.id,
        'amount', p.amount,
        'currency', p.currency,
        'paid_on', p.paid_on,
        'reference', p.reference,
        'created_at', p.created_at,
        'lines', (SELECT COUNT(*) FROM public.affiliate_payout_lines pl WHERE pl.payout_id = p.id)
      ) ORDER BY p.paid_on DESC, p.created_at DESC)
      FROM public.affiliate_payouts p
      WHERE p.affiliate_id = p_affiliate_id
    ), '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_affiliate_detail(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_affiliate_detail(UUID) TO authenticated;

-- =============================================================================
-- 7c. admin_record_affiliate_payout() - record money already sent
-- =============================================================================
-- Covers every GBP line past the hold with a balance, at that balance (a
-- negative one takes back a reversal on a line paid earlier). p_expected is
-- the amount the admin saw and sent: if a line matured or was reversed in
-- between, the function refuses with amount_changed and the current figure,
-- so the record always matches the transfer. The affiliate row and its lines
-- are locked so two clicks cannot record the same lines twice.
--
-- Answers {ok:true, payout_id, amount} or {ok:false, error, owed?}.
-- Errors: not_found, nothing_owed, amount_changed, invalid_date,
-- invalid_reference.

CREATE OR REPLACE FUNCTION public.admin_record_affiliate_payout(
  p_affiliate_id UUID,
  p_expected INTEGER,
  p_paid_on DATE,
  p_reference TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owed BIGINT;
  v_payout UUID;
  v_lines INTEGER;
  v_reference TEXT := NULLIF(btrim(COALESCE(p_reference, '')), '');
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  PERFORM 1 FROM public.affiliates a WHERE a.id = p_affiliate_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  IF p_paid_on IS NULL
     OR p_paid_on > CURRENT_DATE + 1
     OR p_paid_on < CURRENT_DATE - 366 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_date');
  END IF;

  IF v_reference IS NOT NULL AND char_length(v_reference) > 200 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_reference');
  END IF;

  -- Lock this affiliate's lines, so a refund the webhook records meanwhile
  -- waits rather than changing a balance between the sum and the insert.
  PERFORM 1 FROM public.affiliate_commissions c
  WHERE c.affiliate_id = p_affiliate_id
  FOR UPDATE;

  SELECT COALESCE(SUM(d.balance), 0), COUNT(*)
  INTO v_owed, v_lines
  FROM (
    SELECT c.commission_amount - c.reversed_amount
             - COALESCE((
                 SELECT SUM(pl.amount) FROM public.affiliate_payout_lines pl
                 WHERE pl.commission_id = c.id
               ), 0) AS balance
    FROM public.affiliate_commissions c
    WHERE c.affiliate_id = p_affiliate_id
      AND c.currency = 'gbp'
      AND c.paid_at <= NOW() - public.affiliate_hold()
  ) d
  WHERE d.balance <> 0;

  IF v_owed <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'nothing_owed', 'owed', v_owed);
  END IF;

  IF p_expected IS NULL OR v_owed <> p_expected THEN
    RETURN jsonb_build_object('ok', false, 'error', 'amount_changed', 'owed', v_owed);
  END IF;

  INSERT INTO public.affiliate_payouts (affiliate_id, amount, currency, paid_on, reference, recorded_by)
  VALUES (p_affiliate_id, v_owed, 'gbp', p_paid_on, v_reference, auth.uid())
  RETURNING id INTO v_payout;

  -- The same selection as the sum above (NOW() does not move inside a
  -- transaction, and the lines are locked).
  INSERT INTO public.affiliate_payout_lines (payout_id, commission_id, amount)
  SELECT v_payout, d.id, d.balance
  FROM (
    SELECT c.id,
           c.commission_amount - c.reversed_amount
             - COALESCE((
                 SELECT SUM(pl.amount) FROM public.affiliate_payout_lines pl
                 WHERE pl.commission_id = c.id
               ), 0) AS balance
    FROM public.affiliate_commissions c
    WHERE c.affiliate_id = p_affiliate_id
      AND c.currency = 'gbp'
      AND c.paid_at <= NOW() - public.affiliate_hold()
  ) d
  WHERE d.balance <> 0;

  -- Belt and braces: the record must add up to the money sent.
  IF (SELECT SUM(pl.amount) FROM public.affiliate_payout_lines pl WHERE pl.payout_id = v_payout) <> v_owed THEN
    RAISE EXCEPTION 'affiliate payout lines do not add up to %', v_owed;
  END IF;

  -- Ids and amounts only: no names, emails or customer ids in the audit log.
  PERFORM public.log_admin_action(
    'affiliate.payout_record',
    'affiliate_payouts',
    v_payout::TEXT,
    jsonb_build_object(
      'affiliate_id', p_affiliate_id,
      'amount', v_owed,
      'lines', v_lines,
      'paid_on', p_paid_on
    )
  );

  RETURN jsonb_build_object('ok', true, 'payout_id', v_payout, 'amount', v_owed);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_record_affiliate_payout(UUID, INTEGER, DATE, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_record_affiliate_payout(UUID, INTEGER, DATE, TEXT) TO authenticated;

-- =============================================================================
-- 7d. admin_delete_affiliate_payout() - undo a payout recorded by mistake
-- =============================================================================
-- Deletes the record (its lines cascade), so what it covered is owed again.
-- It does not move any money: the transfer itself has to be sorted out with
-- the affiliate. The audit entry keeps the amount and date.

CREATE OR REPLACE FUNCTION public.admin_delete_affiliate_payout(p_payout_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payout public.affiliate_payouts%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  DELETE FROM public.affiliate_payouts p
  WHERE p.id = p_payout_id
  RETURNING * INTO v_payout;

  IF v_payout.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  PERFORM public.log_admin_action(
    'affiliate.payout_delete',
    'affiliate_payouts',
    v_payout.id::TEXT,
    jsonb_build_object(
      'affiliate_id', v_payout.affiliate_id,
      'amount', v_payout.amount,
      'paid_on', v_payout.paid_on
    )
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_affiliate_payout(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_affiliate_payout(UUID) TO authenticated;

-- =============================================================================
-- 7e. admin_update_affiliate() - name, contact email and notes
-- =============================================================================
-- The code, rate and active switch are not here: the code and active switch
-- live in Stripe too, so they change through the admin-affiliates function,
-- and the rate is fixed per affiliate when they are added. Changing it later
-- would only apply to new payments; do that in SQL if ever needed, and say
-- so to the affiliate.
-- Errors: not_found, invalid_name, invalid_email, invalid_notes.

CREATE OR REPLACE FUNCTION public.admin_update_affiliate(
  p_affiliate_id UUID,
  p_name TEXT,
  p_contact_email TEXT,
  p_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT := btrim(COALESCE(p_name, ''));
  v_email TEXT := NULLIF(lower(btrim(COALESCE(p_contact_email, ''))), '');
  v_notes TEXT := NULLIF(btrim(COALESCE(p_notes, '')), '');
  v_old public.affiliates%ROWTYPE;
  v_changed TEXT[] := ARRAY[]::TEXT[];
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT * INTO v_old FROM public.affiliates a WHERE a.id = p_affiliate_id FOR UPDATE;
  IF v_old.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  IF char_length(v_name) NOT BETWEEN 1 AND 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_name');
  END IF;
  IF v_email IS NOT NULL
     AND (char_length(v_email) > 254 OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_email');
  END IF;
  IF v_notes IS NOT NULL AND char_length(v_notes) > 1000 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_notes');
  END IF;

  IF v_name IS DISTINCT FROM v_old.name THEN v_changed := array_append(v_changed, 'name'); END IF;
  IF v_email IS DISTINCT FROM v_old.contact_email THEN v_changed := array_append(v_changed, 'contact_email'); END IF;
  IF v_notes IS DISTINCT FROM v_old.notes THEN v_changed := array_append(v_changed, 'notes'); END IF;

  IF array_length(v_changed, 1) IS NULL THEN
    RETURN jsonb_build_object('ok', true);
  END IF;

  UPDATE public.affiliates a
  SET name = v_name,
      contact_email = v_email,
      notes = v_notes,
      updated_at = NOW()
  WHERE a.id = p_affiliate_id;

  -- Which fields changed, never their values: a name and email are the
  -- affiliate's personal data.
  PERFORM public.log_admin_action(
    'affiliate.update',
    'affiliates',
    p_affiliate_id::TEXT,
    jsonb_build_object('fields', to_jsonb(v_changed))
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_affiliate(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_affiliate(UUID, TEXT, TEXT, TEXT) TO authenticated;

COMMIT;
