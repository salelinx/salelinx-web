import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { Link } from "@/i18n/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { isDisposableEmail } from "@/lib/auth/disposable-domains";
import { SubscribeButton } from "@/components/SubscribeButton";
import { ReferralDiscountBanner } from "@/components/ReferralDiscountBanner";
import { ReferralPrice } from "@/components/ReferralPrice";
import { Icon, type IconName } from "@/components/Icon";
import type { TierConfig, TierId } from "@/lib/types/tiers";
import {
  CURRENCY_SYMBOL,
  resolveCurrency,
  TIER_PRICES,
  TRIAL_DAYS,
} from "@/lib/pricing";

const MONO = "font-mono text-[0.68rem] uppercase tracking-[0.12em]";

const PAID_TIER_ORDER: TierId[] = ["starter", "pro", "business"];

const PRICE_IDS: Partial<Record<TierId, string | undefined>> = {
  starter: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER,
  pro: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO,
  business: process.env.NEXT_PUBLIC_STRIPE_PRICE_BUSINESS,
};

// Prices live in lib/pricing.ts, per currency, mirroring the Stripe
// currency_options - the card resolves them by the visitor's currency.
const TIER_META: Record<
  Exclude<TierId, "trial">,
  { name: string; highlight?: boolean }
> = {
  starter: { name: "Starter" },
  pro: { name: "Pro", highlight: true },
  business: { name: "Business" },
};

const FEATURE_ICONS: Record<string, IconName> = {
  auto_refresh: "clock",
  cloud_sync: "lock",
  shop_designer: "layout",
  dead_stock: "search",
  restocker: "rotate",
  auto_offer: "zap",
  shipping_labels: "box",
  messages: "message",
  offers: "tag",
  auto_markdown: "sparkle",
  account_linking: "link",
  preset_sync: "sync",
};

const LIMIT_ORDER = [
  "crosslists_per_month",
  "relists_per_month",
  "refreshes_per_day",
  "follows_per_day",
  "unfollows_per_day",
  "cloud_storage_bytes",
  "support_response_days",
  "support_response_hours",
] as const;

const FEATURE_ORDER = [
  "messages",
  "offers",
  "preset_sync",
  "dead_stock",
  "shop_designer",
  "auto_offer",
  "auto_refresh",
  "account_linking",
  "shipping_labels",
  "restocker",
  "auto_markdown",
] as const;

type LimitKey = (typeof LIMIT_ORDER)[number];

function makeFormatLimit(
  t: (key: string, values?: Record<string, string | number>) => string,
) {
  return (key: LimitKey, value: number | null): string => {
    if (value === null) return t("unlimited");
    if (key === "cloud_storage_bytes") {
      // Sub-1 GB shows as whole MB so a 500 MB cap reads "500 MB" instead
      // of "0.488 GB". 1 GB and up drops to whole GB unless there's a
      // fractional part, in which case one decimal is shown ("1.5 GB").
      const GB = 1024 ** 3;
      const MB = 1024 ** 2;
      if (value < GB) {
        const mb = Math.round(value / MB);
        return t("storageMb", { value: mb });
      }
      const gb = value / GB;
      const display = Number.isInteger(gb) ? gb : Number(gb.toFixed(1));
      return t("storageGb", { value: display });
    }
    if (key === "support_response_hours") return t("supportHours", { value });
    if (key === "support_response_days") return t("supportDays", { value });
    return value.toLocaleString();
  };
}

function FeatureList({
  tier,
  formatLimit,
  t,
}: {
  tier: TierConfig;
  formatLimit: (key: LimitKey, value: number | null) => string;
  t: (key: string, values?: Record<string, string | number>) => string;
}) {
  return (
    <ul className="mt-6 space-y-2 text-sm">
      {LIMIT_ORDER.filter(
        (k) => k !== "cloud_storage_bytes" && tier.limits[k] !== undefined,
      ).map((key) => (
        <li key={key} className="flex justify-between gap-2">
          <span className="text-zinc-600 dark:text-zinc-400">
            {t(`limit.${key}`)}
          </span>
          <span className="font-medium">
            {formatLimit(key, tier.limits[key])}
          </span>
        </li>
      ))}

      {(() => {
        const storage = tier.limits.cloud_storage_bytes;
        const included =
          storage !== undefined && (storage === null || storage > 0);
        return (
          <li
            className={`flex items-center gap-2 ${
              included ? "" : "text-zinc-400 dark:text-zinc-600"
            }`}
          >
            <Icon name="cloud" className="h-4 w-4 shrink-0" />
            <span
              className={`flex-1 ${included ? "" : "line-through decoration-zinc-300 dark:decoration-zinc-700"}`}
            >
              {t("cloudStorage")}
              <NotIncluded included={included} t={t} />
            </span>
            {included && storage !== undefined && (
              <span className="font-medium">
                {formatLimit("cloud_storage_bytes", storage)}
              </span>
            )}
          </li>
        );
      })()}

      {FEATURE_ORDER.map((key) => {
        const included = Boolean(tier.features[key]);
        return (
          <li
            key={key}
            className={`flex items-center gap-2 ${
              included ? "" : "text-zinc-400 dark:text-zinc-600"
            }`}
          >
            <Icon name={FEATURE_ICONS[key]} className="h-4 w-4 shrink-0" />
            <span
              className={
                included
                  ? ""
                  : "line-through decoration-zinc-300 dark:decoration-zinc-700"
              }
            >
              {t(`feature.${key}`)}
              <NotIncluded included={included} t={t} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// A missing feature is shown only by grey strikethrough, which is styling:
// screen readers, and the search and AI crawlers that read the page as text,
// saw every feature listed under every plan, so an answer engine could say
// Starter has the Restocker. This puts "(not included)" in the text itself.
function NotIncluded({
  included,
  t,
}: {
  included: boolean;
  t: (key: string) => string;
}) {
  if (included) return null;
  return <span className="sr-only">{` (${t("notIncluded")})`}</span>;
}

export async function PricingSection({
  tiers,
  standalone = false,
  eyebrow,
  centered = false,
}: {
  tiers: TierConfig[];
  standalone?: boolean;
  eyebrow?: string;
  centered?: boolean;
}) {
  const t = await getTranslations("Pricing");
  const formatLimit = makeFormatLimit(t);

  // Match the currency Stripe Checkout will pick for this visitor (IP-based),
  // falling back to the locale when there is no geo header (local dev).
  const country = (await headers()).get("x-vercel-ip-country");
  const currency = resolveCurrency(country, await getLocale());

  const paidTiers = PAID_TIER_ORDER.map((id) =>
    tiers.find((tier) => tier.tier_id === id),
  ).filter((tier): tier is NonNullable<typeof tier> => Boolean(tier));

  const starterTier = paidTiers.find((tier) => tier.tier_id === "starter");

  // The trial has its own tier row, and its allowances are deliberately lower
  // than Starter's - that gap is what the upgrade sells. The card must show
  // the trial's real numbers, not Starter's, or we advertise an allowance the
  // trial does not grant. Falls back to Starter only if the row is missing,
  // which is the pre-split behaviour.
  const trialTier =
    tiers.find((tier) => tier.tier_id === "trial") ?? starterTier;
  const starterPriceId = PRICE_IDS.starter;

  // Mirror ALL THREE gates create-checkout-session applies, not just the
  // subscription-history one. It also refuses a trial for disposable email
  // domains and for any platform account that has trialled before (those
  // tombstones survive account deletion by design). Checking only the
  // subscription count showed "0 for 14 days" to a returning user who had
  // deleted their account and re-linked the same Depop shop, and then charged
  // them 7.99 immediately with no trial. Keep the two in step.
  let trialEligible = true;
  // Is the visitor mid-trial right now? If so their Subscribe buttons must
  // start billing instead of opening Checkout, which refuses them with a 409
  // because a trialing subscription is already a live one.
  let isTrialing = false;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const { data: subRows, count } = await supabase
      .from("subscriptions")
      .select("status", { count: "exact" })
      .eq("user_id", user.id);
    trialEligible = (count ?? 0) === 0;
    isTrialing = (subRows ?? []).some((r) => r.status === "trialing");

    if (trialEligible && isDisposableEmail(user.email ?? ""))
      trialEligible = false;

    if (trialEligible) {
      // Same RPC the Edge Function calls; runs as the caller and only inspects
      // their own linked accounts. Fail OPEN on an error: showing the card to
      // someone who turns out to be ineligible is a worse-but-recoverable
      // outcome than hiding a genuine trial behind a transient RPC blip.
      const { data: platformTrialed, error } = await supabase.rpc(
        "has_trialed_platform_account",
      );
      if (!error && platformTrialed === true) trialEligible = false;
    }
  }

  const showTrialCard = Boolean(starterTier) && trialEligible;

  const Heading = standalone ? "h1" : "h2";

  return (
    <section
      id="pricing"
      className={
        standalone
          ? "py-14 sm:py-20"
          : "scroll-mt-20 border-t border-black/10 py-14 sm:py-20 dark:border-white/10"
      }
    >
      <div className={centered ? "pb-12 text-center" : "pb-12"}>
        {!standalone && (
          <span className={`${MONO} text-zinc-500 dark:text-zinc-400`}>
            {eyebrow ?? t("sectionHeader.eyebrow")}
          </span>
        )}
        <Heading
          className={
            centered
              ? "mx-auto mt-4 max-w-2xl text-balance text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50"
              : "mt-5 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl"
          }
        >
          {t("sectionHeader.title")}
        </Heading>
        <p className={`mt-5 max-w-2xl text-base text-zinc-600 dark:text-zinc-400 ${centered ? "mx-auto text-balance" : ""}`}>
          {t("sectionHeader.body")}
        </p>
      </div>
      <ReferralDiscountBanner />

      <div
        className={`grid gap-6 md:grid-cols-2 ${
          showTrialCard ? "lg:grid-cols-4" : "lg:grid-cols-3"
        }`}
      >
        {showTrialCard && trialTier && (
          <div className="rounded-2xl border border-black/10 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/10 dark:bg-zinc-900">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold">{t("trial.name")}</h3>
            </div>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {t("trial.tagline")}
            </p>

            <p className="mt-6 text-4xl font-bold">
              {CURRENCY_SYMBOL[currency]}0
              <span className="text-base font-normal text-zinc-500 dark:text-zinc-400">
                {" "}
                {t("trial.priceSuffix", { days: TRIAL_DAYS })}
              </span>
            </p>

            {starterPriceId ? (
              <SubscribeButton
                priceId={starterPriceId}
                label={t("trial.cta")}
                withTrial
              />
            ) : (
              <Link
                href="/auth/signup"
                className="mt-6 block w-full rounded-full border border-black/10 py-2.5 text-center text-sm font-medium dark:border-white/20"
              >
                {t("trial.cta")}
              </Link>
            )}

            {/* Collapsed on mobile exactly like the paid cards below. It leads
                the section, so leaving it expanded was tempting — but 18 rows
                of limits and features is most of a phone screen before the
                visitor has seen that there are other tiers at all. */}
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
              <FeatureList tier={trialTier} formatLimit={formatLimit} t={t} />
            </details>

            <div className="hidden md:block">
              <FeatureList tier={trialTier} formatLimit={formatLimit} t={t} />
            </div>

            {/* Last, so it adds no height ABOVE anything the other three cards
                also render. This line is their only structural difference:
                between price and button it knocked this card's CTA out of line,
                and between button and features it knocked the feature rows out
                of line. It stays on the card because "then you are billed" is a
                material payment term, and it carries "card required" too. */}
            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
              {t("trial.thenPrice", { price: TIER_PRICES.starter[currency] })}
            </p>
          </div>
        )}

        {paidTiers.map((tier) => {
          const meta = TIER_META[tier.tier_id as Exclude<TierId, "trial">];
          return (
            <div
              key={tier.tier_id}
              className={`rounded-2xl border bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-zinc-900 ${
                meta.highlight
                  ? "border-black dark:border-white"
                  : "border-black/10 dark:border-white/10"
              }`}
            >
              <div className="flex items-baseline justify-between">
                <h3 className="text-xl font-semibold">{meta.name}</h3>
                {meta.highlight && (
                  <span className="rounded-full bg-black px-2 py-0.5 text-xs text-white dark:bg-white dark:text-black">
                    {t("popular")}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {t(`tier.${tier.tier_id}.tagline`)}
              </p>

              <ReferralPrice
                price={TIER_PRICES[tier.tier_id as keyof typeof TIER_PRICES][currency]}
                suffix={t("perMonth")}
                tier={tier.tier_id}
              />

              {PRICE_IDS[tier.tier_id] ? (
                <SubscribeButton
                  priceId={PRICE_IDS[tier.tier_id]!}
                  highlight={meta.highlight}
                  upgradeFromTrial={isTrialing}
                  tierId={tier.tier_id}
                  planName={meta.name}
                  price={
                    TIER_PRICES[tier.tier_id as keyof typeof TIER_PRICES][
                      currency
                    ]
                  }
                  label={
                    isTrialing && tier.tier_id === "starter"
                      ? t("startStarterNow")
                      : undefined
                  }
                />
              ) : (
                <button
                  type="button"
                  disabled
                  className="mt-6 w-full rounded-full border border-black/10 py-2.5 text-sm font-medium opacity-60 dark:border-white/20"
                >
                  {t("comingSoon")}
                </button>
              )}

              {/* Each card lists 8 limits plus 10 features. On a desktop grid
                  that is a scannable column; stacked on a phone it made the
                  three cards 5.4 screens tall on an iPhone, which is most of
                  the page. Collapsed behind a disclosure on mobile, unchanged
                  from md up.

                  A <details> rather than state so it works with no JS, and the
                  list is rendered twice rather than being toggled by CSS: a
                  closed <details> hides its children through the UA stylesheet,
                  and overriding that reliably across browsers is not worth the
                  bytes this saves. */}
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
                <FeatureList tier={tier} formatLimit={formatLimit} t={t} />
              </details>

              <div className="hidden md:block">
                <FeatureList tier={tier} formatLimit={formatLimit} t={t} />
              </div>
            </div>
          );
        })}
      </div>

      {/* The cards list every feature, and a few of them don't work on
          eBay. Said once here rather than on each card. */}
      <p className="mt-8 max-w-2xl text-xs text-zinc-500 dark:text-zinc-400">
        {t("ebayNote")}
      </p>
      <p className="mt-2 max-w-2xl text-xs text-zinc-500 dark:text-zinc-400">
        {t("vatNote")}
      </p>
    </section>
  );
}
