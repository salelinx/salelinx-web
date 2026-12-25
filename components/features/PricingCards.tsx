"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ReferralPrice } from "@/components/ReferralPrice";
import { SubscribeButton } from "@/components/SubscribeButton";
import { createBrowserClient } from "@/lib/supabase/client";
import { resolveCurrency, TIER_PRICES } from "@/lib/pricing";
import { loadTrialStatus, NEW_VISITOR, type TrialStatus } from "@/lib/trial-status";

export type PricingCard = {
  tierId: keyof typeof TIER_PRICES;
  name: string;
  highlight?: boolean;
  priceId?: string;
  features: ReactNode;
};

// The page is cached for everyone, so nothing visitor-specific may show until it is known.
const hiddenUntil = (known: boolean) => (known ? "" : "invisible noscript:visible");

export function PricingCards({ cards }: { cards: PricingCard[] }) {
  const t = useTranslations("Pricing");
  const locale = useLocale();
  // undefined until /api/geo answers, null when it can't place the visitor.
  const [country, setCountry] = useState<string | null>();
  const [status, setStatus] = useState<TrialStatus>();

  useEffect(() => {
    const devCountry = process.env.NODE_ENV === "development" ? window.location.search : "";
    fetch(`/api/geo${devCountry}`, { cache: "no-store", signal: AbortSignal.timeout(3000) })
      .then((r) => r.json())
      .then((geo) => setCountry(geo.country ?? null))
      .catch(() => setCountry(null));
    loadTrialStatus(createBrowserClient())
      .then(setStatus)
      .catch(() => setStatus(NEW_VISITOR));
  }, []);

  // Match the currency Stripe Checkout will pick for this visitor (IP-based).
  const currency = resolveCurrency(country ?? null, locale);
  const { eligible, trialing } = status ?? NEW_VISITOR;
  const priceHidden = hiddenUntil(country !== undefined);
  const statusHidden = hiddenUntil(status !== undefined);

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {cards.map(({ tierId, name, highlight, priceId, features }) => {
        // The trial is Starter for free (066), so it rides on Starter's card.
        const trial = eligible && tierId === "starter";
        const price = TIER_PRICES[tierId][currency];
        return (
          <div
            key={tierId}
            className={`rounded-2xl border bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-zinc-900 ${
              highlight
                ? "border-black dark:border-white"
                : "border-black/10 dark:border-white/10"
            }`}
          >
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold">{name}</h3>
              {highlight && (
                <span className="rounded-full bg-black px-2 py-0.5 text-xs text-white dark:bg-white dark:text-black">
                  {t("popular")}
                </span>
              )}
              {trial && (
                <span
                  className={`rounded-full border border-black/10 px-2 py-0.5 text-xs dark:border-white/20 ${statusHidden}`}
                >
                  {t("trial.name")}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {t(`tier.${tierId}.tagline`)}
            </p>

            <div className={priceHidden}>
              <ReferralPrice price={price} suffix={t("perMonth")} tier={tierId} />
            </div>

            {priceId ? (
              <div className={statusHidden}>
                <SubscribeButton
                  priceId={priceId}
                  highlight={highlight}
                  upgradeFromTrial={trialing}
                  tierId={tierId}
                  planName={name}
                  price={price}
                  label={
                    trial
                      ? t("trial.cta")
                      : trialing && tierId === "starter"
                        ? t("startStarterNow")
                        : undefined
                  }
                  withTrial={trial}
                />
              </div>
            ) : (
              <button
                type="button"
                disabled
                className="mt-6 w-full rounded-full border border-black/10 py-2.5 text-sm font-medium opacity-60 dark:border-white/20"
              >
                {t("comingSoon")}
              </button>
            )}

            {/* Listed twice because CSS cannot reliably force a closed <details> open. */}
            <details className="disclosure group mt-6 md:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-full border border-black/10 px-4 py-2 text-sm font-medium dark:border-white/20">
                {t("whatsIncluded")}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                  className="h-4 w-4 transition-transform group-open:rotate-180"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              {features}
            </details>

            <div className="hidden md:block">{features}</div>

            {/* Last, so the buttons and feature rows stay in line across cards. */}
            {trial && (
              <p className={`mt-4 text-xs text-zinc-500 dark:text-zinc-400 ${priceHidden} ${statusHidden}`}>
                {t("trial.thenPrice", { price })}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
