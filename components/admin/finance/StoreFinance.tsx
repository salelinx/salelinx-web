// The Combined, App Store and Google Play tabs of /admin/finance.

import { ColumnChart } from "@/components/admin/analytics/ColumnChart";
import {
  Box,
  money,
  monthLabel,
  Stat,
  Table,
  versus,
} from "@/components/admin/finance/FinanceParts";
import type { AdminFinanceStats, AdminStoreFinance } from "@/lib/types/admin";

type Figures = Omit<AdminStoreFinance, "unpriced">;

const STORES = {
  apple: {
    name: "App Store",
    payout:
      "Apple pays this out monthly, less its commission and VAT. What reaches the bank is in App Store Connect, under Payments and Financial Reports.",
  },
  google: {
    name: "Google Play",
    payout:
      "Google pays this out monthly, less its commission and VAT. What reaches the bank is in Play Console, under Financial reports.",
  },
};

function Summary({
  figures: f,
  currency,
  mrrHint,
}: {
  figures: Figures;
  currency: string;
  mrrHint?: string;
}) {
  const now = f.by_month[f.by_month.length - 1];
  const last = f.by_month[f.by_month.length - 2];
  const unconverted = f.unconverted
    .filter((u) => u.amount)
    .map((u) => money(u.amount, u.currency));
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          label="Revenue this month"
          value={money(now.gross, currency)}
          hint={versus(now.gross, last.gross, currency, last.month)}
          note="Everything customers were charged this month, before refunds, fees and commission."
        />
        <Stat
          label="Revenue all time"
          value={money(f.all_time.gross, currency)}
          hint={`${money(f.all_time.refunds, currency)} refunded`}
          note="Everything customers have ever been charged, before refunds, fees and commission."
        />
        <Stat
          label="MRR"
          value={money(f.mrr, currency)}
          hint={mrrHint ?? `${money(f.mrr * 12, currency)} a year`}
          note="Each paying subscription's last payment, counted per month. Trials are left out until they pay. Not priced is a store subscription with no payment recorded, or one in a currency with no exchange rate."
        />
        <Stat
          label="Paying"
          value={String(f.paying)}
          hint={`${f.trialing} on a trial`}
          note="Active subscriptions out of their free trial."
        />
      </div>
      {unconverted.length > 0 && (
        <p className="text-xs text-zinc-500">
          Plus {unconverted.join(" + ")}, not in these figures: there is no
          exchange rate until someone pays in that currency through the
          extension.
        </p>
      )}
      <Box
        title={`Revenue by month (${money(0, currency).replace(/[\d.,\s]/g, "")})`}
        hint="Charged, before refunds, fees and commission"
      >
        <ColumnChart
          name="Revenue by month"
          values={f.by_month.map((m) => Math.round(m.gross / 100))}
          labels={f.by_month.map((m) => monthLabel(m.month))}
          height={180}
        />
      </Box>
    </>
  );
}

function StoresFailed() {
  return (
    <p className="text-sm text-red-600">
      Could not load App Store and Google Play payments.
    </p>
  );
}

export function StoreFinance({
  store,
  stats,
}: {
  store: keyof typeof STORES;
  stats: AdminFinanceStats;
}) {
  if (!stats.stores) return <StoresFailed />;
  const figures = stats.stores[store];
  return (
    <>
      <Summary
        figures={figures}
        currency={stats.currency}
        mrrHint={
          figures.unpriced
            ? `${figures.unpriced} of ${figures.paying} not priced`
            : undefined
        }
      />
      <p className="text-xs text-zinc-400">
        {STORES[store].payout} Other currencies are converted at the latest
        rate from Stripe.
      </p>
    </>
  );
}

export function CombinedFinance({ stats }: { stats: AdminFinanceStats }) {
  if (!stats.stores) return <StoresFailed />;
  const { apple, google } = stats.stores;
  const sources: [string, Figures][] = [
    ["Extension", { ...stats, unconverted: [] }],
    [STORES.apple.name, apple],
    [STORES.google.name, google],
  ];
  const sum = (pick: (f: Figures) => number) =>
    sources.reduce((total, [, f]) => total + pick(f), 0);
  const total: Figures = {
    mrr: sum((f) => f.mrr),
    paying: sum((f) => f.paying),
    trialing: sum((f) => f.trialing),
    by_month: stats.by_month.map(({ month }, i) => ({
      month,
      gross: sum((f) => f.by_month[i].gross),
      refunds: sum((f) => f.by_month[i].refunds),
    })),
    all_time: {
      gross: sum((f) => f.all_time.gross),
      refunds: sum((f) => f.all_time.refunds),
    },
    unconverted: [...apple.unconverted, ...google.unconverted],
  };
  return (
    <>
      <Summary figures={total} currency={stats.currency} />
      <Box title="Where it comes from">
        <Table
          head={[
            "",
            "This month",
            "All time",
            "Refunded",
            "MRR",
            "Paying",
            "On a trial",
          ]}
          rows={[...sources, ["Total", total] as const].map(([name, f]) => [
            name,
            money(f.by_month[f.by_month.length - 1].gross, stats.currency),
            money(f.all_time.gross, stats.currency),
            money(f.all_time.refunds, stats.currency),
            money(f.mrr, stats.currency),
            f.paying,
            f.trialing,
          ])}
        />
      </Box>
    </>
  );
}
