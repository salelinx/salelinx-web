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
  create_listing: "cube",
  ai_autofill: "sparkle",
  bulk_edit: "pencil",
  duplicate: "grid",
  csv_import: "upload",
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

// On every plan, so none of these has a key in tier_limits.features.
const BASIC_FEATURES = [
  "create_listing",
  "ai_autofill",
  "bulk_edit",
  "analytics",
  "duplicate",
  "csv_import",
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
  "custom_dashboards",
  "restocker",
  "auto_markdown",
] as const;

const BOLD = new Set<string>(["restocker", "auto_markdown"]);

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

function limitRows(limits: TierConfig["limits"]) {
  return LIMIT_ORDER.filter((k) => limits[k] !== undefined && (k !== "cloud_storage_bytes" || limits[k] !== 0)).length;
}

function FeatureList({
  tier,
  rows,
  below,
  formatLimit,
  t,
}: {
  tier: Pick<TierConfig, "limits" | "features">;
  rows: number;
  below?: { name: string; features: TierConfig["features"] };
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
          if (!included) return null;
          return (
            <li className="flex items-center gap-2">
              <Icon name="cloud" className="h-4 w-4 shrink-0" />
              <span className="flex-1">{t("cloudStorage")}</span>
              <span className="font-medium">
                {formatLimit("cloud_storage_bytes", storage)}
              </span>
            </li>
          );
        })()}

        {Array.from({ length: rows - limitRows(tier.limits) }, (_, i) => (
          <li key={i} aria-hidden className="max-md:hidden">&nbsp;</li>
        ))}
      </ul>

      <ul className="mt-5 grid gap-x-1.5 gap-y-2.5 border-t border-current/10 pt-5 text-[0.8125rem] hyphens-auto @[14rem]:grid-cols-[auto_auto] @[19rem]:gap-x-3 @[19rem]:text-sm">
        {below && <li className="col-span-full font-medium">{t("everythingIn", { plan: below.name })}</li>}
        {(below
          ? FEATURE_ORDER.filter((key) => tier.features[key] && !below.features[key])
          : BASIC_FEATURES
        ).map((key) => (
          <li
            key={key}
            className={`flex items-center gap-1.5 @[19rem]:gap-2 ${BOLD.has(key) ? "font-bold" : ""} ${key === "custom_dashboards" ? "col-span-full" : ""}`}
          >
            <Icon name={FEATURE_ICONS[key]} className="size-3.5 shrink-0 @[19rem]:size-4" />
            {t(`feature.${key}`)}
          </li>
        ))}
      </ul>
    </div>
  );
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

  const rows = Math.max(...tiers.map((tier) => limitRows(tier.limits)));

  const paid = PAID_TIER_ORDER.flatMap((tierId) => {
    const tier = tiers.find((row) => row.tier_id === tierId);
    return tier ? [{ tierId, tier }] : [];
  });
  const cards = paid.map(({ tierId, tier }, i) => {
    const below = i
      ? { name: TIER_META[paid[i - 1].tierId].name, features: paid[i - 1].tier.features }
      : { name: t("tier.basic.name"), features: {} };
    return {
      tierId,
      ...TIER_META[tierId],
      priceId: PRICE_IDS[tierId],
      features: <FeatureList tier={tier} rows={rows} below={below} formatLimit={formatLimit} t={t} />,
    };
  });

  return (
    <section
      id="pricing"
      className={`py-14 sm:py-20 ${standalone ? "" : "scroll-mt-20"}`}
    >
      {standalone ? (
        <div className="pb-10 text-ink sm:pb-14">
          <h1 className="text-balance max-w-3xl text-[2.5rem] font-[650] leading-[1.03] tracking-[-0.035em] sm:text-[3.5rem] rtl:tracking-normal">
            {t("sectionHeader.title")}
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-[1.0625rem] leading-normal text-muted sm:text-lg">
            {t("sectionHeader.body")}
          </p>
        </div>
      ) : (
        <SectionHeading title={t("sectionHeader.title")} body={t("sectionHeader.body")} />
      )}
      <ReferralDiscountBanner />
      <AffiliateDiscountBanner />

      <PricingCards
        cards={cards}
        basicFeatures={
          <FeatureList
            tier={{ limits: BASIC_LIMITS, features: {} }}
            rows={rows}
            formatLimit={formatLimit}
            t={t}
          />
        }
      />

      <p className={`mt-6 max-w-5xl text-pretty text-[0.8125rem] leading-normal text-muted ${standalone ? "" : "mx-auto text-center"}`}>
        {t("ebayNote")} {t("vatNote")}
      </p>
    </section>
  );
}
