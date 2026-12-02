"use client";

// /admin/finance/affiliates/[id]: one affiliate's money.
//
// Paying an affiliate is done outside the console (a bank transfer, or Stripe
// Global Payouts from the Treasury balance), then recorded here. Recording
// covers every line past the hold at its unpaid balance, and refuses if that
// figure moved while the page was open, so the record always matches the
// transfer. A payout recorded by mistake can be deleted: its lines become
// owed again, and the audit log keeps what was deleted.
//
// The statement CSV is safe to send the affiliate: customers are numbered,
// never named. See docs/AFFILIATES.md.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AdminRefreshButton } from "@/components/admin/AdminRefreshButton";
import {
  errorClass,
  ghostButton,
  hintClass,
  inputClass,
  primaryButton,
  secondaryButton,
} from "@/components/admin/announcements/parts";
import { Box, Stat, day, money } from "./FinanceParts";
import { callAffiliatesFunction } from "./affiliate-api";
import {
  deleteAffiliatePayout,
  recordAffiliatePayout,
  updateAffiliate,
} from "@/app/admin/finance/affiliates/actions";
import { useClientNow } from "@/lib/admin/use-client-now";
import { AFFILIATE_DISCOUNT_PERCENT } from "@/lib/affiliates";
import {
  LINE_STATUS_LABEL,
  PAYOUT_CURRENCY,
  affiliateErrorText,
  affiliateLink,
  affiliateStatementCsv,
  affiliateTotals,
  customerNumbers,
  lineStatus,
  ratePercent,
  todayInput,
  type AffiliateDetail,
  type LineStatus,
} from "@/lib/admin/affiliates";

const gbp = (minor: number) => money(minor, PAYOUT_CURRENCY);

const STATUS_CLASS: Record<LineStatus, string> = {
  in_hold: "bg-zinc-100 text-zinc-600",
  owed: "bg-emerald-100 text-emerald-800",
  paid: "bg-sky-100 text-sky-800",
  reversed: "bg-zinc-100 text-zinc-500 line-through",
  owes_back: "bg-red-100 text-red-700",
  other_currency: "bg-amber-100 text-amber-800",
};

export function AffiliateDetailView({ detail }: { detail: AffiliateDetail }) {
  const a = detail.affiliate;
  // The database's clock until the browser's takes over (see useClientNow), so
  // the server render and hydration agree on which lines are in hold.
  const nowMs = useClientNow() ?? Date.parse(detail.now);
  const totals = affiliateTotals(detail.lines, detail.payouts, nowMs);
  const numbers = customerNumbers(detail.lines);
  const link = affiliateLink(a.code);
  const lines = [...detail.lines].sort((x, y) => Date.parse(y.paid_at) - Date.parse(x.paid_at));

  function downloadStatement() {
    const text = affiliateStatementCsv(detail, nowMs);
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const el = document.createElement("a");
    el.href = url;
    el.download = `salelinx-affiliate-${a.code}-${todayInput()}.csv`;
    el.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
        <h1 className="text-sm font-semibold">
          <Link href="/admin/finance/affiliates" className="font-normal text-zinc-500 hover:text-zinc-900">
            Affiliates
          </Link>
          <span className="mx-1.5 text-zinc-400">/</span>
          {a.name}
          {!a.active && <span className="ml-2 font-normal text-zinc-400">switched off</span>}
        </h1>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" className={secondaryButton} onClick={downloadStatement} disabled={detail.lines.length === 0}>
            Statement CSV
          </button>
          <AdminRefreshButton />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl space-y-3 p-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat
              label="Owed now"
              value={gbp(totals.owed)}
              note={`Lines past the ${detail.hold_days}-day hold, less what payouts already covered and anything refunded or charged back after it was paid.`}
            />
            <Stat
              label="In hold"
              value={gbp(totals.inHold)}
              hint={totals.nextMaturesAt ? `Next owed ${day(totals.nextMaturesAt)}` : undefined}
              note={`Commission on payments from the last ${detail.hold_days} days.`}
            />
            <Stat
              label="Earned all time"
              value={gbp(totals.earned)}
              hint={`${a.customers} customer${a.customers === 1 ? "" : "s"}`}
              note="Commission less refunds and chargebacks, since they joined."
            />
            <Stat label="Paid all time" value={gbp(totals.paid)} note="Every payout recorded below." />
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <ShareBox
              affiliateId={a.id}
              code={a.code}
              link={link}
              active={a.active}
              hasPromotionCode={a.has_promotion_code}
            />
            <RecordPayout affiliateId={a.id} owed={totals.owed} />
          </div>

          <Box
            title="Payments"
            hint={`${ratePercent(a.commission_bp)} of what Stripe settled after its fee`}
            flush
          >
            {lines.length === 0 ? (
              <p className="px-4 py-6 text-sm text-zinc-500">
                No payments yet. A line appears here each time one of their customers pays.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-sm">
                  <thead className="text-left text-xs text-zinc-500">
                    <tr>
                      <th className="px-4 py-2 font-medium">Paid</th>
                      <th className="px-2 py-2 font-medium">Customer</th>
                      <th className="px-2 py-2 font-medium">Plan</th>
                      <th className="px-2 py-2 text-right font-medium" title="What the customer paid, in their currency.">
                        Customer paid
                      </th>
                      <th className="px-2 py-2 text-right font-medium" title="What Stripe settled in GBP after its fee (and less any VAT's share). Commission is a share of this.">
                        Received
                      </th>
                      <th className="px-2 py-2 text-right font-medium">Commission</th>
                      <th className="px-2 py-2 text-right font-medium" title="Taken back by a refund or chargeback.">
                        Taken back
                      </th>
                      <th className="px-4 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line) => {
                      const status = lineStatus(line, nowMs);
                      return (
                        <tr key={line.id} className="border-t border-[var(--admin-border)]">
                          <td className="whitespace-nowrap px-4 py-2 text-zinc-700">{day(line.paid_at)}</td>
                          <td
                            className="whitespace-nowrap px-2 py-2 text-zinc-700"
                            title={line.stripe_customer_id}
                          >
                            Customer {numbers.get(line.stripe_customer_id)}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 capitalize text-zinc-700">{line.tier_id ?? "-"}</td>
                          <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-zinc-600">
                            {money(line.amount_paid, line.invoice_currency)}
                          </td>
                          <td
                            className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-zinc-600"
                            title={`${money(line.gross_amount, line.currency)} settled, ${money(line.fee_amount, line.currency)} Stripe fee${line.base_amount !== line.net_amount ? `, ${money(line.net_amount - line.base_amount, line.currency)} VAT share` : ""}`}
                          >
                            {money(line.base_amount, line.currency)}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-right font-medium tabular-nums">
                            {money(line.commission_amount, line.currency)}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-zinc-600">
                            {line.reversed_amount ? money(line.reversed_amount, line.currency) : ""}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2">
                            <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_CLASS[status]}`}>
                              {LINE_STATUS_LABEL[status]}
                            </span>
                            {status === "in_hold" && (
                              <span className="ml-2 text-xs text-zinc-500">owed {day(line.matures_at)}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Box>

          <Payouts affiliateId={a.id} payouts={detail.payouts} />

          <EditDetails
            affiliateId={a.id}
            name={a.name}
            email={a.contact_email}
            notes={a.notes}
            commissionBp={a.commission_bp}
            createdAt={a.created_at}
          />
        </div>
      </div>
    </div>
  );
}

function ShareBox({
  affiliateId,
  code,
  link,
  active,
  hasPromotionCode,
}: {
  affiliateId: string;
  code: string;
  link: string;
  active: boolean;
  hasPromotionCode: boolean;
}) {
  const [copied, setCopied] = useState<string | null>(null);

  function copy(text: string) {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(text);
      setTimeout(() => setCopied(null), 1500);
    });
  }

  return (
    <Box title="Code and link" hint={`${AFFILIATE_DISCOUNT_PERCENT}% off the customer's first month`}>
      <dl className="space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <dt className="w-12 shrink-0 text-xs text-zinc-500">Code</dt>
          <dd className="min-w-0 flex-1 font-mono">{code}</dd>
          <button type="button" className={ghostButton} onClick={() => copy(code)}>
            {copied === code ? "Copied" : "Copy"}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <dt className="w-12 shrink-0 text-xs text-zinc-500">Link</dt>
          <dd className="min-w-0 flex-1 truncate font-mono text-xs">{link}</dd>
          <button type="button" className={ghostButton} onClick={() => copy(link)}>
            {copied === link ? "Copied" : "Copy"}
          </button>
        </div>
      </dl>
      {!hasPromotionCode && (
        <p className={errorClass}>
          This affiliate has no Stripe promotion code, so the code and link do nothing. Add them again with a new code.
        </p>
      )}
      <p className={hintClass}>
        The link remembers the affiliate for 30 days and applies the code at checkout. Customers can also type the code
        at checkout. Only new customers count.
      </p>
      <ActiveSwitch affiliateId={affiliateId} active={active} />
    </Box>
  );
}

function ActiveSwitch({ affiliateId, active }: { affiliateId: string; active: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function toggle() {
    setBusy(true);
    setError(null);
    const result = await callAffiliatesFunction({ action: "setActive", id: affiliateId, active: !active });
    setBusy(false);
    setConfirming(false);
    if (!result.ok) {
      setError(affiliateErrorText(result.error));
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--admin-border)] pt-3">
      {active && !confirming && (
        <button type="button" className={secondaryButton} onClick={() => setConfirming(true)}>
          Switch off
        </button>
      )}
      {active && confirming && (
        <>
          <span className="text-xs text-zinc-600">
            The code and link stop working for new customers. Customers they already brought keep earning them commission.
          </span>
          <button type="button" className={primaryButton} onClick={toggle} disabled={busy}>
            {busy ? "Switching off..." : "Switch off"}
          </button>
          <button type="button" className={ghostButton} onClick={() => setConfirming(false)} disabled={busy}>
            Cancel
          </button>
        </>
      )}
      {!active && (
        <button type="button" className={secondaryButton} onClick={toggle} disabled={busy}>
          {busy ? "Switching on..." : "Switch back on"}
        </button>
      )}
      {error && <span className={errorClass}>{error}</span>}
    </div>
  );
}

function RecordPayout({ affiliateId, owed }: { affiliateId: string; owed: number }) {
  const router = useRouter();
  const [paidOn, setPaidOn] = useState(() => todayInput());
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(null);
    startTransition(async () => {
      const result = await recordAffiliatePayout(affiliateId, owed, paidOn, reference.trim());
      if (!result.ok) {
        setError(affiliateErrorText(result.error));
        if (result.error === "amount_changed") router.refresh();
        return;
      }
      setDone(`Recorded ${gbp(owed)}.`);
      setReference("");
      router.refresh();
    });
  }

  return (
    <Box title="Record a payout" hint="After the money has been sent">
      {owed <= 0 ? (
        <p className="text-sm text-zinc-500">
          {owed < 0
            ? `They owe back ${gbp(-owed)} from a refund or chargeback after an earlier payout. It comes off their next payout.`
            : "Nothing is owed right now."}
          {done && <span className="ml-1 text-emerald-700">{done}</span>}
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm">
            Send <span className="font-semibold tabular-nums">{gbp(owed)}</span>, then record it here. Use a bank
            transfer from the Treasury account, or Stripe Global Payouts.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-zinc-600">Sent on</span>
              <input
                className={inputClass}
                type="date"
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
                required
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-zinc-600">Reference</span>
              <input
                className={inputClass}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                maxLength={200}
                placeholder="Bank or payout reference"
              />
            </label>
          </div>
          <div className="flex items-center gap-2">
            <button type="submit" className={primaryButton} disabled={pending}>
              {pending ? "Recording..." : `Record ${gbp(owed)} as paid`}
            </button>
            {error && <span className={errorClass}>{error}</span>}
          </div>
        </form>
      )}
    </Box>
  );
}

function Payouts({
  affiliateId,
  payouts,
}: {
  affiliateId: string;
  payouts: AffiliateDetail["payouts"];
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await deleteAffiliatePayout(affiliateId, id);
      setConfirming(null);
      if (!result.ok) {
        setError(affiliateErrorText(result.error));
        return;
      }
      router.refresh();
    });
  }

  return (
    <Box title="Payouts" hint={error ?? undefined} flush>
      {payouts.length === 0 ? (
        <p className="px-4 py-6 text-sm text-zinc-500">No payouts recorded yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-zinc-500">
              <tr>
                <th className="px-4 py-2 font-medium">Sent on</th>
                <th className="px-2 py-2 text-right font-medium">Amount</th>
                <th className="px-2 py-2 font-medium">Payments covered</th>
                <th className="px-2 py-2 font-medium">Reference</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id} className="border-t border-[var(--admin-border)]">
                  <td className="whitespace-nowrap px-4 py-2 text-zinc-700">{day(p.paid_on)}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-medium tabular-nums">
                    {money(p.amount, p.currency)}
                  </td>
                  <td className="px-2 py-2 text-zinc-600">{p.lines}</td>
                  <td className="px-2 py-2 text-zinc-600 [overflow-wrap:anywhere]">
                    {p.reference ?? <span className="text-zinc-400">None</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-right">
                    {confirming === p.id ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="text-xs text-zinc-600">Its payments become owed again.</span>
                        <button type="button" className={primaryButton} onClick={() => remove(p.id)} disabled={pending}>
                          {pending ? "Deleting..." : "Delete record"}
                        </button>
                        <button type="button" className={ghostButton} onClick={() => setConfirming(null)} disabled={pending}>
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button type="button" className={ghostButton} onClick={() => setConfirming(p.id)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Box>
  );
}

function EditDetails({
  affiliateId,
  name: initialName,
  email: initialEmail,
  notes: initialNotes,
  commissionBp,
  createdAt,
}: {
  affiliateId: string;
  name: string;
  email: string | null;
  notes: string | null;
  commissionBp: number;
  createdAt: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail ?? "");
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const changed =
    name.trim() !== initialName || email.trim() !== (initialEmail ?? "") || notes.trim() !== (initialNotes ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await updateAffiliate(affiliateId, name, email, notes);
      if (!result.ok) {
        setError(affiliateErrorText(result.error));
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <Box title="Details" hint={`Added ${day(createdAt)} at ${ratePercent(commissionBp)}`}>
      <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-zinc-600">Name</span>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-zinc-600">Contact email</span>
          <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} />
        </label>
        <label className="block text-sm md:col-span-2">
          <span className="mb-1 block text-xs font-medium text-zinc-600">Notes</span>
          <textarea className={inputClass} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
        </label>
        <div className="flex items-center gap-2 md:col-span-2">
          <button type="submit" className={primaryButton} disabled={pending || !changed || !name.trim()}>
            {pending ? "Saving..." : "Save details"}
          </button>
          {saved && !changed && <span className="text-xs text-emerald-700">Saved.</span>}
          {error && <span className={errorClass}>{error}</span>}
        </div>
      </form>
    </Box>
  );
}
