"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { openBillingPortal } from "@/components/ManageSubscriptionButton";

type Props = {
  priceId: string;
  label?: string;
  highlight?: boolean;
  /** Ask for the free trial. The trial card and the Starter card post the same
   *  price, so this is what tells them apart. Eligibility is still decided
   *  entirely server-side; this only expresses intent. */
  withTrial?: boolean;
  /** The visitor is mid-trial. Checkout refuses them (a trial IS a live
   *  subscription), so this button ends the trial and starts billing instead
   *  - which is the only way a capped trial user can actually upgrade. */
  upgradeFromTrial?: boolean;
  /** Target tier, sent to change-plan so a trialing user can jump straight to
   *  Pro or Business rather than only starting Starter early. */
  tierId?: string;
  className?: string;
  /** Display price and plan name for the end-trial confirmation. */
  price?: string;
  planName?: string;
};

export function SubscribeButton({
  priceId,
  label,
  highlight,
  withTrial = false,
  upgradeFromTrial = false,
  tierId,
  className,
  price,
  planName,
}: Props) {
  const t = useTranslations("Subscribe");
  const locale = useLocale();
  const [loading, setLoading] = useState(false);
  const [waiver, setWaiver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [declined, setDeclined] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  async function onClick() {
    const supabase = createBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.push(`/auth/login?next=${encodeURIComponent("/pricing")}`);
      return;
    }

    // Mid-trial: Checkout would 409, so end the trial instead. This bills the
    // card straight away and loses whatever days were left, so it is the one
    // path here that asks first - everything else on this button only ever
    // opens Stripe's own confirm screen.
    if (upgradeFromTrial) {
      setError(null);
      dialogRef.current?.showModal();
      return;
    }

    setError(null);
    setLoading(true);

    // Redirect URLs and trial LENGTH are decided by the Edge Function, not sent
    // from here: they control what the customer is charged and where they land
    // afterwards, so the browser is not allowed a say. `withTrial` is only a
    // request for the standard trial; the function still applies every
    // eligibility gate and caps the length itself.
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-checkout-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ priceId, withTrial, locale }),
        },
      );

      if (res.status === 409) {
        // Billed through Apple: the account page says where that plan is managed.
        const refusal = (await res.json().catch(() => null)) as {
          code?: string;
        } | null;
        if (refusal?.code === "apple_billed" || refusal?.code === "google_billed") {
          router.push("/account");
          return;
        }
        // Already subscribed: plan changes happen in the Customer Portal.
        const portal = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-portal-session`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${session.access_token}` },
          },
        );
        if (portal.ok) {
          const { url } = (await portal.json()) as { url: string };
          window.location.href = url;
        } else {
          router.push("/account");
        }
        return;
      }

      if (!res.ok) {
        setLoading(false);
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(body?.error ?? t("errorAlert"));
        return;
      }

      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch {
      // Network failure. Without this the promise rejects and the button stays
      // stuck on its disabled loading state with no explanation.
      setLoading(false);
      setError(t("errorAlert"));
    }
  }

  async function startPlan() {
    setError(null);
    setDeclined(false);
    setLoading(true);
    try {
      const supabase = createBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/change-plan`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ tierId, waiver }),
        },
      );
      if (!res.ok) {
        setLoading(false);
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (body?.error === "stripe_update_failed") {
          setDeclined(true);
          return;
        }
        setError(
          body?.error === "downgrade_not_supported"
            ? t("downgradeViaPortal")
            : (body?.error ?? t("errorAlert")),
        );
        return;
      }
      dialogRef.current?.close();
      router.push(`/account/started?type=paid&tier=${tierId ?? "starter"}`);
    } catch {
      setLoading(false);
      setError(t("errorAlert"));
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className={
          className ??
          `mt-6 h-12 w-full rounded-xl font-medium transition-colors disabled:opacity-60 ${
            highlight
              ? "bg-ink text-white hover:bg-ink/85"
              : "ring-1 ring-inset ring-ink/20 hover:bg-white"
          }`
        }
      >
        {loading ? t("loading") : (label ?? t("label"))}
      </button>
      {error && !upgradeFromTrial && (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      )}
      {upgradeFromTrial && (
        <dialog
          ref={dialogRef}
          onClose={() => {
            setLoading(false);
            setDeclined(false);
            setWaiver(false);
          }}
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-cream p-6 text-left text-ink shadow-xl scale-95 opacity-0 transition-all transition-discrete duration-200 ease-out backdrop:bg-ink/0 backdrop:transition-all backdrop:transition-discrete backdrop:duration-200 open:scale-100 open:opacity-100 open:backdrop:bg-ink/40 starting:open:scale-95 starting:open:opacity-0 starting:open:backdrop:bg-ink/0 motion-reduce:transition-none"
        >
          <h2 className="text-lg font-[650] tracking-[-0.025em] rtl:tracking-normal">
            {t("endTrialTitle", { plan: planName ?? "" })}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {t("endTrialBody", { plan: planName ?? "", price: price ?? "" })}
          </p>
          <label className="mt-4 flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={waiver}
              onChange={(e) => setWaiver(e.target.checked)}
              className="mt-0.5"
            />
            <span>{t("endTrialWaiver")}</span>
          </label>
          {declined && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm"
            >
              <p className="font-semibold text-red-700">
                {t("declinedTitle")}
              </p>
              <p className="mt-1 text-red-700/90">
                {t("declinedBody")}
              </p>
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="mt-3 text-sm text-red-600"
            >
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              disabled={loading}
              className="inline-flex h-12 items-center justify-center rounded-xl px-5 font-medium ring-1 ring-inset ring-ink/20 transition-colors hover:bg-white disabled:opacity-60"
            >
              {t("cancel")}
            </button>
            {declined && (
              <button
                type="button"
                onClick={async () => {
                  setLoading(true);
                  if (!(await openBillingPortal())) {
                    setLoading(false);
                    setError(t("errorAlert"));
                  }
                }}
                disabled={loading}
                className="inline-flex h-12 items-center justify-center rounded-xl px-5 font-medium ring-1 ring-inset ring-ink/20 transition-colors hover:bg-white disabled:opacity-60"
              >
                {t("updateCard")}
              </button>
            )}
            <button
              type="button"
              onClick={startPlan}
              disabled={loading || !waiver}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85 disabled:opacity-60"
            >
              {loading
                ? t("loading")
                : declined
                  ? t("tryAgain")
                  : t("endTrialCta", { price: price ?? "" })}
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
