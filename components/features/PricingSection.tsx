import { getTranslations } from "next-intl/server";
import { PricingCards } from "@/components/features/PricingCards";
import { ReferralDiscountBanner } from "@/components/ReferralDiscountBanner";
import { AffiliateDiscountBanner } from "@/components/AffiliateDiscountBanner";
import { Icon, type IconName } from "@/components/Icon";
import { SectionHeading } from "@/components/home/SectionHeading";
import type { TierConfig, TierId } from "@/lib/types/tiers";
import { BASIC_LIMITS } from "@/lib/basic-plan";

const PAID_TIER_ORDER: Exclude<TierId, "trial">[] = ["starter", "pro", "business"];

const PRICE_IDS: Partial<Record<TierId, string | undefined>> = {
  starter: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER,
  pro: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO,
  business: process.env.NEXT_PUBLIC_STRIPE_PRICE_BUSINESS,
};

const TIER_META: Record<
  Exclude<TierId, "trial">,
  { name: string; highlight?: boolean }
> = {
  starter: { name: "Starter" },
  pro: { name: "Pro", highlight: true },
  business: { name: "Business" },
};

const FEATURE_ICONS: Record<string, IconName> = {
  analytics: "chart",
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
  custom_dashboards: "grid",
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

// The Analytics tab is on every plan, Basic included, so it has no key in
// tier_limits.features and the extension never gates it. It is listed so the
// cards don't suggest it is paid: the row under it, dead_stock, is the Dead
// stock view inside Analytics, which is Starter and up.
const ALWAYS_INCLUDED = new Set<string>(["analytics"]);

const FEATURE_ORDER = [
  "messages",
  "offers",
  "preset_sync",
  "analytics",
  "dead_stock",
  "shop_designer",
  "auto_offer",
  "auto_refresh",
  "account_linking",
  "shipping_labels",
  "custom_dashboards",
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
    <div className="@container mt-6 text-[0.9375rem]">
      <ul className="space-y-2.5">
        {LIMIT_ORDER.filter(
          (k) => k !== "cloud_storage_bytes" && tier.limits[k] !== undefined,
        ).map((key) => (
          <li key={key} className="flex justify-between gap-2">
            <span className="opacity-75">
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
                included ? "" : "opacity-50"
              }`}
            >
              <Icon name="cloud" className="h-4 w-4 shrink-0" />
              <span
                className={`flex-1 ${included ? "" : "line-through"}`}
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
      </ul>

      <ul className="mt-5 grid gap-x-3 gap-y-2.5 border-t border-current/10 pt-5 text-sm @[19rem]:grid-cols-[auto_auto]">
        {FEATURE_ORDER.map((key) => {
          const included = ALWAYS_INCLUDED.has(key) || Boolean(tier.features[key]);
          return (
            <li
              key={key}
              className={`flex items-center gap-2 ${
                included ? "" : "opacity-50"
              }`}
            >
              <Icon name={FEATURE_ICONS[key]} className="h-4 w-4 shrink-0" />
              <span
                className={included ? "" : "line-through"}
              >
                {t(`feature.${key}`)}
                <NotIncluded included={included} t={t} />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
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
}: {
  tiers: TierConfig[];
  standalone?: boolean;
}) {
  const t = await getTranslations("Pricing");
  const formatLimit = makeFormatLimit(t);

  const cards = PAID_TIER_ORDER.flatMap((tierId) => {
    const tier = tiers.find((row) => row.tier_id === tierId);
    if (!tier) return [];
    return {
      tierId,
      ...TIER_META[tierId],
      priceId: PRICE_IDS[tierId],
      features: <FeatureList tier={tier} formatLimit={formatLimit} t={t} />,
    };
  });

  return (
    <section
      id="pricing"
      className={`py-14 sm:py-20 ${standalone ? "" : "scroll-mt-20"}`}
    >
      {standalone ? (
        <div className="pb-12">
          <h1 className="text-balance mt-5 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            {t("sectionHeader.title")}
          </h1>
          <p className="mt-5 max-w-2xl text-base text-zinc-600 dark:text-zinc-400">
            {t("sectionHeader.body")}
          </p>
        </div>
      ) : (
        <SectionHeading title={t("sectionHeader.title")} body={t("sectionHeader.body")} />
      )}
      <ReferralDiscountBanner />
      <AffiliateDiscountBanner />

      <PricingCards cards={cards} />

      {/* Basic, the free plan, gets a line rather than a card: the cards are
          the plans you can buy, and Basic is what an account has without one.
          Its allowances are not in tier_limits, so they come from
          lib/basic-plan.ts. */}
      <div className={`mt-8 max-w-2xl space-y-3 text-sm text-muted ${standalone ? "" : "mx-auto text-center"}`}>
        <p className="text-base">
          {t.rich("basicNote", {
            strong: (chunks) => <strong className="font-semibold text-ink">{chunks}</strong>,
            crosslists: BASIC_LIMITS.crosslists_per_month,
            relists: BASIC_LIMITS.relists_per_month,
          })}
        </p>
        <p>{t("ebayNote")}</p>
        <p>{t("vatNote")}</p>
      </div>
    </section>
  );
}
