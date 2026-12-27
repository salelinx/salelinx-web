"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthSwitch } from "@/components/AuthSwitch";
import { InstallExtensionButton } from "@/components/InstallExtensionButton";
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

const CARD = "row-span-2 grid grid-cols-1 grid-rows-subgrid gap-y-0 rounded-3xl p-6 sm:rounded-[30px] sm:p-8 xl:p-6";
const NAME = "text-2xl font-[650] tracking-[-0.02em]";
const BUTTON =
  "mt-6 h-12 w-full rounded-xl font-medium transition-colors disabled:opacity-60";
const FREE_BUTTON = `${BUTTON} flex shrink-0 items-center justify-center gap-2 bg-ink text-white hover:bg-ink/85`;

// The page is cached for everyone, so nothing visitor-specific may show until it is known.
const hiddenUntil = (known: boolean) => (known ? "" : "invisible noscript:visible");

export function PricingCards({
  cards,
  basicFeatures,
}: {
  cards: PricingCard[];
  basicFeatures: ReactNode;
}) {
  const t = useTranslations("Pricing");
  const tHome = useTranslations("Home");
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
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className={`${CARD} bg-cream text-ink`}>
        <div>
          <h3 className={NAME}>{t("tier.basic.name")}</h3>
          <p className="mt-1 opacity-75">{t("tier.basic.tagline")}</p>
        </div>
        <div>
          <p className="mt-6 text-5xl font-[650] tracking-[-0.03em] rtl:tracking-normal">{t("tier.basic.price")}</p>
          <AuthSwitch
            signedIn={<InstallExtensionButton label={tHome("ctaAddToChrome")} className={FREE_BUTTON} />}
            signedOut={
              <Link href="/auth/signup" className={FREE_BUTTON}>
                {t("tier.basic.cta")}
              </Link>
            }
          />
          {basicFeatures}
        </div>
      </div>
      {cards.map(({ tierId, name, highlight, priceId, features }) => {
        // The trial is Starter for free (066), so it rides on Starter's card.
        const trial = eligible && tierId === "starter";
        const price = TIER_PRICES[tierId][currency];
        return (
          <div
            key={tierId}
            className={`${CARD} ${
              highlight ? "bg-ink text-white" : "bg-cream text-ink"
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <h3 className={NAME}>{name}</h3>
                {highlight && (
                  <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-medium text-ink">
                    {t("popular")}
                  </span>
                )}
                {trial && (
                  <span
                    className={`rounded-lg px-2.5 py-1 text-sm font-medium ring-1 ring-inset ring-ink/15 ${statusHidden}`}
                  >
                    {t("trial.name")}
                  </span>
                )}
              </div>
              <p className="mt-1 opacity-75">
                {t(`tier.${tierId}.tagline`)}
              </p>
            </div>

            <div>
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
                    className={`${BUTTON} ${
                      highlight
                        ? "bg-white text-ink hover:bg-white/90"
                        : "ring-1 ring-inset ring-ink/15 hover:bg-ink/5"
                    }`}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  disabled
                  className={`${BUTTON} ring-1 ring-inset ring-current/15`}
                >
                  {t("comingSoon")}
                </button>
              )}

              {/* Listed twice because CSS cannot reliably force a closed <details> open. */}
              <details className="disclosure group mt-6 md:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-4 py-3 font-medium ring-1 ring-inset ring-current/15">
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
                <p className={`mt-6 text-sm text-muted ${priceHidden} ${statusHidden}`}>
                  {t("trial.thenPrice", { price })}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
