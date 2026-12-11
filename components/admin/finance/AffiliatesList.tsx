"use client";

// /admin/finance/affiliates: every affiliate with what they have earned, what
// is owed now (past the 30-day hold, the next payout), what is still in hold
// and what has been paid. Adding an affiliate creates their Stripe promotion
// code through the admin-affiliates Edge Function and opens their page.
// See docs/AFFILIATES.md.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminRefreshButton } from "@/components/admin/AdminRefreshButton";
import {
  errorClass,
  hintClass,
  inputClass,
  primaryButton,
  secondaryButton,
} from "@/components/admin/announcements/parts";
import { Box, Stat, day, money } from "./FinanceParts";
import { callAffiliatesFunction } from "./affiliate-api";
import {
  AFFILIATE_DEFAULT_PERCENT,
  AFFILIATE_DISCOUNT_PERCENT,
  AFFILIATE_HOLD_DAYS,
} from "@/lib/affiliates";
import {
  PAYOUT_CURRENCY,
  affiliateErrorText,
  ratePercent,
  type AffiliateListRow,
} from "@/lib/admin/affiliates";

const gbp = (minor: number) => money(minor, PAYOUT_CURRENCY);

export function AffiliatesList({
  rows,
  error,
}: {
  rows: AffiliateListRow[];
  error: string | null;
}) {
  const [adding, setAdding] = useState(false);

  const owed = rows.reduce((s, r) => s + r.owed, 0);
  const inHold = rows.reduce((s, r) => s + r.in_hold, 0);
  const paid = rows.reduce((s, r) => s + r.paid, 0);
  const active = rows.filter((r) => r.active).length;
  const dueNow = rows.filter((r) => r.owed > 0).length;

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
        <h1 className="text-sm font-semibold">Affiliates</h1>
        <div className="ml-auto flex items-center gap-2">
          <AdminRefreshButton />
          {!adding && (
            <button type="button" className={primaryButton} onClick={() => setAdding(true)}>
              Add affiliate
            </button>
          )}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl space-y-3 p-4">
          {error && (
            <p className="text-sm text-red-600">
              Could not load affiliates: {error}. Is migration 074 applied?
            </p>
          )}

          {adding && <AddAffiliate onCancel={() => setAdding(false)} />}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat
              label="Owed now"
              value={gbp(owed)}
              hint={dueNow ? `${dueNow} to pay` : "Nobody to pay"}
              note={`Commission past the ${AFFILIATE_HOLD_DAYS}-day hold and not yet paid, less anything refunded or charged back after it was paid. This is what the next payouts add up to.`}
            />
            <Stat
              label="In hold"
              value={gbp(inHold)}
              note={`Commission on payments from the last ${AFFILIATE_HOLD_DAYS} days. It becomes owed once the payment is ${AFFILIATE_HOLD_DAYS} days old, so a refund or chargeback can still take it back first.`}
            />
            <Stat
              label="Paid all time"
              value={gbp(paid)}
              note="Every payout recorded on this page."
            />
            <Stat
              label="Affiliates"
              value={String(active)}
              hint={rows.length > active ? `${rows.length - active} switched off` : undefined}
              note="Affiliates whose code and link work for new customers."
            />
          </div>

          <Box
            title="Affiliates"
            hint={`${AFFILIATE_DEFAULT_PERCENT}% of what Stripe settles after its fee, on every payment; customers get ${AFFILIATE_DISCOUNT_PERCENT}% off their first month`}
            flush
          >
            {rows.length === 0 ? (
              <p className="px-4 py-6 text-sm text-zinc-500">
                No affiliates yet. Add one to give them a code and a link.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-sm">
                  <thead className="text-left text-xs text-zinc-500">
                    <tr>
                      <th className="px-4 py-2 font-medium">Affiliate</th>
                      <th className="px-2 py-2 font-medium">Code</th>
                      <th className="px-2 py-2 font-medium" title="Customers linked to this affiliate, and how many are paying or on a trial now.">
                        Customers
                      </th>
                      <th className="px-2 py-2 text-right font-medium" title="Commission less refunds and chargebacks, all time.">
                        Earned
                      </th>
                      <th className="px-2 py-2 text-right font-medium" title="Past the hold and not yet paid: the next payout.">
                        Owed now
                      </th>
                      <th className="px-2 py-2 text-right font-medium">In hold</th>
                      <th className="px-2 py-2 text-right font-medium">Paid</th>
                      <th className="px-4 py-2 font-medium">Last payout</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="border-t border-[var(--admin-border)] align-top">
                        <td className="px-4 py-2">
                          <Link
                            href={`/admin/finance/affiliates/${r.id}`}
                            className="font-medium text-zinc-900 underline-offset-2 hover:underline"
                          >
                            {r.name}
                          </Link>
                          <div className="text-xs text-zinc-500">
                            {ratePercent(r.commission_bp)}
                            {!r.active && " · switched off"}
                            {!r.has_promotion_code && " · no Stripe code"}
                            {r.other_currency_lines > 0 && ` · ${r.other_currency_lines} non-GBP lines`}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 font-mono text-xs text-zinc-700">{r.code}</td>
                        <td className="whitespace-nowrap px-2 py-2 text-zinc-700">
                          {r.customers}
                          <span className="ml-1 text-xs text-zinc-500">
                            ({r.paying} paying, {r.trialing} on trial)
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{gbp(r.earned)}</td>
                        <td
                          className={`whitespace-nowrap px-2 py-2 text-right font-medium tabular-nums ${r.owed > 0 ? "text-emerald-700" : r.owed < 0 ? "text-red-600" : "text-zinc-400"}`}
                        >
                          {gbp(r.owed)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-zinc-600">{gbp(r.in_hold)}</td>
                        <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-zinc-600">{gbp(r.paid)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-zinc-600">
                          {r.last_paid_on ? day(r.last_paid_on) : <span className="text-zinc-400">Never</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Box>
        </div>
      </div>
    </div>
  );
}

function AddAffiliate({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [rate, setRate] = useState(String(AFFILIATE_DEFAULT_PERCENT));
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanCode = code.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await callAffiliatesFunction({
      action: "create",
      name,
      email,
      code: cleanCode,
      commissionPercent: rate,
      notes,
    });
    if (!result.ok || !result.id) {
      setBusy(false);
      setError(affiliateErrorText(result.error));
      return;
    }
    router.push(`/admin/finance/affiliates/${result.id}`);
  }

  return (
    <Box title="Add affiliate" hint="Creates their promotion code in Stripe">
      <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-zinc-600">Name</span>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-zinc-600">Contact email</span>
          <input
            className={inputClass}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={254}
          />
          <span className={hintClass}>Where you send statements. Optional; also stops them using their own code.</span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-zinc-600">Code</span>
          <input
            className={`${inputClass} font-mono uppercase`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={30}
            placeholder="JANE20"
            required
          />
          <span className={hintClass}>
            {cleanCode
              ? `Customers type ${cleanCode}, or follow salelinx.com/p/${cleanCode}. Letters and digits, 3 to 20.`
              : "Letters and digits, 3 to 20. Cannot be changed later."}
          </span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-zinc-600">Commission (%)</span>
          <input
            className={inputClass}
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            required
          />
          <span className={hintClass}>Of what Stripe settles after its fee, on every payment. Fixed once added.</span>
        </label>
        <label className="block text-sm md:col-span-2">
          <span className="mb-1 block text-xs font-medium text-zinc-600">Notes</span>
          <textarea
            className={inputClass}
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
            placeholder="How you pay them, where they post, anything agreed"
          />
        </label>
        <div className="flex items-center gap-2 md:col-span-2">
          <button type="submit" className={primaryButton} disabled={busy || !name.trim() || !cleanCode}>
            {busy ? "Adding..." : "Add affiliate"}
          </button>
          <button type="button" className={secondaryButton} onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          {error && <span className={errorClass}>{error}</span>}
        </div>
      </form>
    </Box>
  );
}
