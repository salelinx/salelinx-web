import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { InstallExtensionButton } from "@/components/InstallExtensionButton";
import { BrandWordmark } from "@/components/BrandWordmark";
import { Confetti, RefreshUntilReady } from "@/components/PlanStartedClient";

const PILL =
  "inline-flex h-12 items-center rounded-xl bg-white px-6 ring-1 ring-inset ring-ink/10 transition-colors hover:ring-ink/30";

export async function PlanStartedView({
  locale,
  kind,
  plan,
  date,
}: {
  locale: string;
  kind: "trial" | "paid" | "pending";
  plan: string;
  date: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "PlanStarted" });

  if (kind === "pending") {
    return (
      <main className="home-page mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col justify-center px-6 py-16 text-ink">
        <RefreshUntilReady />
        <h1 className="text-3xl font-[650] tracking-[-0.03em] rtl:tracking-normal">
          {t("pendingTitle")}
        </h1>
        <p className="mt-3 text-muted">
          {t("pendingBody")}
        </p>
      </main>
    );
  }

  return (
    <main className="home-page mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center px-6 py-16 text-center text-ink">
      <Confetti />
      <div className="animate-[popIn_0.5s_ease-out_both]">
        <h1 className="text-3xl font-[650] tracking-[-0.03em] rtl:tracking-normal sm:text-4xl">
          {kind === "trial" ? t("titleTrial") : t("titlePaid")}
        </h1>
        <p className="mt-3 text-muted">
          {kind === "trial"
            ? date
              ? t("bodyTrial", { date })
              : t("bodyTrialNoDate")
            : t("bodyPaid", { plan })}
        </p>
      </div>

      <div className="mt-10 w-full rounded-3xl bg-cream p-6 sm:rounded-[30px] sm:p-8">
        <p className="font-semibold">{t("nextTitle")}</p>
        <p className="mt-1 text-sm text-muted">
          {t("nextBody")}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <a href="https://www.depop.com" aria-label="Depop" className={PILL}>
            <BrandWordmark brand="depop" variant="wordmark" height="1.05rem" />
          </a>
          <a
            href="https://www.vinted.co.uk"
            aria-label="Vinted"
            className={PILL}
          >
            <BrandWordmark brand="vinted" variant="wordmark" height="1.35rem" />
          </a>
          <a href="https://www.ebay.co.uk" aria-label="eBay" className={PILL}>
            <BrandWordmark brand="ebay" variant="wordmark" height="1.3rem" />
          </a>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-ink/10 pt-6 text-sm text-muted">
          {t("noExtension")}
          <InstallExtensionButton
            label={t("addToChrome")}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-inset ring-ink/10 transition-colors hover:ring-ink/30"
          />
        </div>
      </div>

      <Link
        href="/account"
        className="mt-8 inline-flex h-12 items-center justify-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
      >
        {t("toAccount")}
      </Link>
    </main>
  );
}
