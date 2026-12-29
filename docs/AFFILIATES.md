# Affiliate program

Partners (affiliates) share a code such as `JANE20`, or a link such as `salelinx.com/p/JANE20`. Customers who subscribe with it get 20% off their first paid month. The affiliate earns 30% of what SaleLinx keeps from every payment those customers make, after Stripe's fee, for as long as they keep paying. We pay affiliates by hand once commission is past a 30-day hold, and record each payout in the admin console.

Not the referral program (`docs/REFERRALS.md`). Referrals are customers inviting friends for account credit. Affiliates are partners we pay in money. The two never stack: whichever link a visitor followed last wins.

Public page: `/affiliates` (`app/[locale]/affiliates/page.tsx`, English only), linked from the footer. People apply by email to support@salelinx.com and we add them by hand.

Public terms: `/legal/affiliate-terms` (`app/[locale]/legal/affiliate-terms/page.tsx`). Keep them in step with this page.

## The rules, and where each one lives

| Rule | Where |
| --- | --- |
| 30% of net (after Stripe's fee, less any VAT share), per affiliate in `affiliates.commission_bp` | `stripe-webhook` `recordAffiliateCommission`, maths in `_shared/affiliates.ts` |
| Every paid invoice, for as long as the customer pays | `invoice.payment_succeeded` -> `recordAffiliateCommission` |
| Only money actually received: no charge (credit, out of band) earns nothing | `recordAffiliateCommission` returns when the invoice has no charge |
| New customers only: no earlier paid subscription | `attributeAffiliate` (webhook), `claim_affiliate()`, `my_affiliate_offer()` |
| First code wins: a customer belongs to one affiliate | `affiliate_customers` primary key on the Stripe customer, upsert with `ignoreDuplicates` |
| Last click wins between `/r/` and `/p/` links | both routes clear the other cookie; `claim_affiliate()` deletes a pending referral; `my_affiliate_offer()` steps aside for a referral claimed later |
| 20% off the first paid month | `AFFILIATE_COUPON` (`affiliate-20-first-month`, repeating, 1 month), one Stripe promotion code per affiliate |
| 30-day hold | `affiliate_hold()` in migration 074 |
| Refunds and chargebacks take commission back, from later payouts if already paid | `reverseAffiliateCommission` on `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed` (won puts it back) |
| No self-use | Terms; the webhook also skips a customer whose email is the affiliate's contact email |

## How a customer gets linked

```
Visitor follows salelinx.com/p/JANE20
  -> app/p/[code]/route.ts: sets slx_aff=JANE20 (HttpOnly, 30 days), deletes slx_ref,
     redirects to /pricing?partner=1 (AffiliateDiscountBanner shows the 20%)
  -> signs up or in
  -> proxy.ts: first signed-in request with slx_aff calls claim_affiliate('JANE20'),
     clears the cookie. The claim refuses an unknown or switched-off code and an
     account that has paid before or has a plan now, and deletes a pending referral.
  -> Subscribe: create-checkout-session calls my_affiliate_offer(), gets the
     affiliate's promotion code id, and creates the session with
     discounts: [{ promotion_code }] (so the promo code field is not shown).
     If Stripe refuses the code, it retries without it rather than failing.

Or: the customer types JANE20 into Checkout's promotion code field.

Either way:
  -> checkout.session.completed: handleSubscriptionCheckout -> attributeAffiliate
     reads the promotion codes off the session (retrieved with
     total_details.breakdown) and the subscription, finds the affiliate, checks
     the customer never paid before, writes affiliate_customers, deletes the
     link claim, and records the commission on the checkout's own payment if
     there was one (a purchase without a trial).
  -> every invoice.payment_succeeded with money: recordAffiliateCommission
```

The trial invoice (zero) records nothing. A trial that converts pays its first invoice at day 14, which is discounted (the coupon lasts a month from when it was applied) and earns the first commission line.

A customer who cancels and comes back on the same Stripe customer is still that affiliate's customer, because the link is keyed on the Stripe customer, so their payments keep earning. A returning customer typing a new affiliate's code still gets the discount from Stripe, but is not linked to that affiliate.

## A commission line

`stripe-webhook` retrieves the invoice through the SDK (pinned API version) with `charge.balance_transaction` expanded, because webhook payloads arrive at the account's newer API version where `invoice.charge` is gone. The balance transaction is what Stripe actually settled in GBP: a EUR or USD payment arrives already converted, and its `fee` includes any conversion fee.

```
base       = net - net * tax / amount_paid      (= net while no invoice has VAT)
commission = round(base * commission_bp / 10000)
```

One line per invoice (`stripe_invoice_id` unique), so the checkout path and the invoice path can both try. A missing balance transaction throws, so Stripe retries the event rather than the line being guessed. A refund that landed before the line was written is applied when it is written.

## Owed, in hold, paid

A line's balance is `commission_amount - reversed_amount - SUM(payout lines)`. A line is owed once `paid_at + 30 days` has passed. A line that was paid out and then refunded or charged back has a negative balance, which the next payout nets off.

Recording a payout (`admin_record_affiliate_payout`) covers every matured GBP line with a non-zero balance at that balance. The console passes the amount the admin saw. If the figure changed meanwhile (a line matured, a refund landed) the function refuses with `amount_changed` and the new figure, so a record always matches the money sent. It locks the affiliate and its lines, and checks the lines add up before committing. Deleting a payout (a record made by mistake) makes its lines owed again; the audit log keeps the amount and date.

Payouts and totals are GBP only. A line in another settlement currency would only appear if multi-currency settlement were switched on in Stripe; the console marks such lines "Not GBP" and leaves them out of every total.

## Paying an affiliate

Once per affiliate, before their first payout through Stripe: in the Stripe Dashboard, Treasury > Payouts > Recipients > Add recipient, with their email and country, and choose "Stripe collects payout details from your recipient". Stripe emails them its own form for their bank details (the link lasts 3 days), so we never see or store them (the privacy policy and affiliate terms say so). The recipient is ready when its page no longer says "Information needed". This step is in Stripe only; adding the affiliate in our console does not create the recipient.

1. Open `/admin/finance/affiliates`. "Owed now" is what is due.
2. Open the affiliate, send the amount shown under "Record a payout": a bank transfer from the Treasury business account, or Stripe Global Payouts (first 20 UK payouts a month are included with Treasury). Keep the reference.
3. Record it with the date sent and the reference.
4. Optionally download "Statement CSV" and send it to them. It numbers customers ("Customer 1") and never contains a name, email or Stripe id.

## Adding an affiliate

`/admin/finance/affiliates` > Add affiliate: name, contact email (optional), code, rate (default 30%), notes. The `admin-affiliates` Edge Function:

1. creates the shared coupon `affiliate-20-first-month` if it does not exist yet (in whichever Stripe mode the functions' key is);
2. inserts the row (a duplicate code answers `code_taken`);
3. creates the Stripe promotion code with `metadata.affiliate_id`. If Stripe refuses (the code is already a promotion code in Stripe) the row is deleted and it answers `code_taken`;
4. saves the promotion code id on the row and writes the audit entry `affiliate.create` (code and rate only).

The code and rate cannot be changed in the console. To change a code, switch the affiliate off and add them again with a new one. To change a rate for future payments, update `commission_bp` in SQL and tell the affiliate; lines already written keep their rate.

Switch off (`setActive`) deactivates the promotion code in Stripe first, then the row. The code and link stop working for new customers. Customers already linked keep earning commission, as the terms say.

## Tables (migration 074)

| Table | What | Personal data | On account deletion |
| --- | --- | --- | --- |
| `affiliates` | Partner, code, promotion code id, rate, active | Partner name, contact email, notes | Not a user table; partner erasure is manual (`docs/GDPR.md`) |
| `affiliate_link_claims` | Account that followed a link, not yet checked out | Links an account to a partner | CASCADE |
| `affiliate_customers` | Stripe customer -> affiliate | Links an account to a partner | CASCADE |
| `affiliate_commissions` | One line per paid invoice | Amounts; `user_id` | `user_id` SET NULL: an accounting record of money owed and paid |
| `affiliate_payouts`, `affiliate_payout_lines` | Payouts recorded and the lines they covered | `recorded_by` (an admin) | `recorded_by` SET NULL |

All have RLS on and no policies. The webhook and `admin-affiliates` use the service role; the console reads and writes through the `admin_*` SECURITY DEFINER functions, which require `is_admin()` (AAL2).

## Deploying

1. Apply `supabase/migrations/074_affiliates.sql` (by hand, as every migration). Before the web deploy, because `proxy.ts` calls `claim_affiliate`.
2. Deploy `stripe-webhook`, `create-checkout-session` and `admin-affiliates` (`--no-verify-jwt`). Each degrades safely without the migration: the webhook treats a missing table as "no affiliate".
3. Enable `charge.dispute.closed` on the Stripe webhook endpoint (test and live), next to `charge.refunded` and `charge.dispute.created`. Without it a won dispute does not give commission back.
4. Deploy the website.
5. In Stripe test mode, add a test affiliate and check: a purchase with the link (no trial), a trial that converts (advance a test clock), the code typed by hand, a payment in EUR, a partial refund, and recording a payout once the line has matured (or move `paid_at` back in the test database).

## Files

- `supabase/migrations/074_affiliates.sql`: tables and RPCs
- `supabase/functions/_shared/affiliates.ts`: coupon, code shape, commission and reversal maths, promotion code reader
- `supabase/functions/stripe-webhook/index.ts`: `attributeAffiliate`, `recordAffiliateCommission`, `reverseAffiliateCommission`
- `supabase/functions/create-checkout-session/index.ts`: applies the link's code
- `supabase/functions/admin-affiliates/index.ts`: create, switch on or off
- `app/p/[code]/route.ts`, `proxy.ts`: the link and the claim
- `components/AffiliateDiscountBanner.tsx`: pricing and account banner
- `app/admin/finance/affiliates/`, `components/admin/finance/Affiliate*.tsx`, `lib/admin/affiliates.ts`: the console
- `lib/affiliates.ts`: the website's copy of the numbers
- `tests/affiliates.test.ts`
