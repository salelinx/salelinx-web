"use client";

import type { CSSProperties } from "react";
import { PlatformBadge, type Platform } from "./HeroPreview";
import { usePrefersReducedMotion, useTick } from "./scene-hooks";

/**
 * Analytics scene.
 *
 * The Analytics tab's Overview on 12M: revenue by month stacked Depop, Vinted,
 * eBay, the columns drawing in one after another while net profit counts up
 * with them, then the change on the period before and a Worth knowing line.
 *
 * The figures hang together: net profit is revenue less the item costs and
 * expenses below, as the tab works it out, and the split under the chart is
 * the columns added up. Keep them consistent if the data changes.
 */

const PLATFORMS: Platform[] = ["depop", "vinted", "ebay"];

const COLOR: Record<Platform, string> = {
  depop: "bg-[#ff2300]",
  vinted: "bg-[#09b188]",
  ebay: "bg-[#0968f6]",
};

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

// Revenue per month in pounds: Depop, Vinted, eBay.
const REVENUE: [number, number, number][] = [
  [210, 150, 60],
  [180, 170, 40],
  [240, 160, 80],
  [260, 200, 90],
  [300, 230, 70],
  [280, 210, 110],
  [320, 260, 90],
  [350, 240, 120],
  [330, 280, 140],
  [410, 300, 130],
  [460, 340, 170],
  [520, 390, 210],
];
const ITEM_COSTS = 3480;
const EXPENSES = 640;

const monthTotal = (m: [number, number, number]) => m[0] + m[1] + m[2];
const TALLEST = Math.max(...REVENUE.map(monthTotal));
const BY_PLATFORM = PLATFORMS.map((_, p) =>
  REVENUE.reduce((sum, m) => sum + m[p], 0),
);
const REVENUE_TOTAL = BY_PLATFORM.reduce((a, b) => a + b, 0);
const PROFIT = REVENUE_TOTAL - ITEM_COSTS - EXPENSES;

const TICK_MS = 100;
const CYCLE = 120; // 12s
const DRAW_START = 6;
const TICKS_PER_MONTH = 4;
const DRAW_END = DRAW_START + REVENUE.length * TICKS_PER_MONTH;
const DELTA_AT = DRAW_END + 4;
const INSIGHT_AT = DRAW_END + 14;

function pounds(n: number): string {
  return `£${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

export function AnalyticsScene() {
  const reduced = usePrefersReducedMotion();
  const tick = useTick(TICK_MS);
  const phase = reduced ? CYCLE - 1 : tick % CYCLE;

  const drawn = Math.min(
    REVENUE.length,
    Math.max(0, Math.ceil((phase - DRAW_START) / TICKS_PER_MONTH)),
  );
  const done = drawn === REVENUE.length;
  const showDelta = phase >= DELTA_AT;
  const showInsight = phase >= INSIGHT_AT;

  // Profit builds with the months drawn so far, ending exactly on PROFIT.
  const drawnRevenue = REVENUE.slice(0, drawn).reduce((s, m) => s + monthTotal(m), 0);
  const profitSoFar = done ? PROFIT : (PROFIT * drawnRevenue) / REVENUE_TOTAL;
  const margin = Math.round((PROFIT / REVENUE_TOTAL) * 100);

  return (
    <div className="cascade-list flex flex-col items-center gap-4 lg:gap-6">
      <div
        className="cascade-item w-full max-w-[340px] rounded-xl border border-black/[0.08] bg-white p-3.5 lg:max-w-[420px] lg:p-4 dark:border-white/10 dark:bg-white/[0.02]"
        style={{ "--stagger-delay": "0ms" } as CSSProperties}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-500 lg:text-[10px] dark:text-zinc-400">
            Net profit
          </span>
          <div className="flex gap-0.5 rounded-full bg-black/[0.04] p-0.5 dark:bg-white/[0.06]">
            {["7D", "30D", "90D", "12M"].map((p) => (
              <span
                key={p}
                className={`rounded-full px-1.5 py-[2px] font-mono text-[8.5px] font-semibold ${
                  p === "12M"
                    ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-50"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {p}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[28px] font-medium tabular-nums leading-none tracking-tight text-zinc-900 lg:text-[34px] dark:text-zinc-50">
            {pounds(profitSoFar)}
          </span>
          <span
            aria-hidden={!showDelta}
            className={`rounded-sm bg-emerald-500/15 px-1.5 py-[2px] font-mono text-[9px] font-semibold text-emerald-700 transition-opacity duration-500 dark:bg-emerald-400/15 dark:text-emerald-300 ${
              showDelta ? "opacity-100" : "opacity-0"
            }`}
          >
            +18%
          </span>
        </div>
        <div className="mt-1 font-mono text-[9px] text-zinc-500 dark:text-zinc-400">
          {margin}% margin · after costs and expenses
        </div>

        {/* Stacked columns, Depop at the base. Each column is its full height
            from the start and scales up from the baseline when its month is
            drawn, so the layout never shifts. */}
        <div className="mt-3.5 flex h-24 items-end gap-1 border-b border-black/10 lg:h-32 dark:border-white/15">
          {REVENUE.map((m, i) => (
            <div
              key={i}
              className="flex flex-1 origin-bottom flex-col-reverse overflow-hidden rounded-t-[3px] transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{
                height: `${(monthTotal(m) / TALLEST) * 100}%`,
                transform: `scaleY(${i < drawn ? 1 : 0})`,
              }}
            >
              {PLATFORMS.map((p, j) => (
                <div
                  key={p}
                  className={COLOR[p]}
                  style={{ height: `${(m[j] / monthTotal(m)) * 100}%` }}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-1" aria-hidden>
          {MONTHS.map((m, i) => (
            <span key={i} className="flex-1 text-center font-mono text-[8px] text-zinc-400 dark:text-zinc-500">
              {m}
            </span>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {PLATFORMS.map((p, j) => (
            <div key={p} className="flex min-w-0 items-center gap-1.5">
              <span className={`size-1.5 shrink-0 rounded-full ${COLOR[p]}`} />
              <PlatformBadge platform={p} size={11} />
              <span
                className={`truncate font-mono text-[9.5px] tabular-nums text-zinc-700 transition-opacity duration-500 dark:text-zinc-300 ${
                  done ? "opacity-100" : "opacity-0"
                }`}
              >
                {pounds(BY_PLATFORM[j])}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* The fade sits on an inner box: cascade-item's entrance animation
          sets opacity on its own element and would override it. */}
      <div
        className="cascade-item w-full max-w-[340px] lg:max-w-[420px]"
        style={{ "--stagger-delay": "120ms" } as CSSProperties}
      >
        <div
          aria-hidden={!showInsight}
          className={`flex items-start gap-2 rounded-lg border border-black/[0.06] bg-zinc-50 px-3 py-2 transition-opacity duration-500 dark:border-white/10 dark:bg-white/[0.03] ${
            showInsight ? "opacity-100" : "opacity-0"
          }`}
        >
          <span className="mt-[1px] shrink-0 font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
            Worth knowing
          </span>
          <span className="text-[11px] leading-snug text-zinc-700 dark:text-zinc-300">
            Star beanies sell twice as fast on Depop as on Vinted.
          </span>
        </div>
      </div>
    </div>
  );
}
