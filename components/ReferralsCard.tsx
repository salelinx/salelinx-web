"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type Props = {
  link: string;
  pending: number;
  converting: number;
  rewarded: number;
  // Pre-formatted server-side (locale + currency aware); null until the
  // first reward lands
  creditEarned: string | null;
};

export function ReferralsCard({
  link,
  pending,
  converting,
  rewarded,
  creditEarned,
}: Props) {
  const t = useTranslations("Referrals");
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable (permissions, http); the link is
      // visible and selectable as a fallback.
    }
  }

  const stats: Array<{ label: string; value: number }> = [
    { label: t("statSignedUp"), value: pending },
    { label: t("statSubscribed"), value: converting },
    { label: t("statRewarded"), value: rewarded },
  ];

  return (
    <section
      id="referrals"
      className="mt-6 scroll-mt-24 rounded-3xl bg-cream p-6"
    >
      <h2 className="text-xl font-[650] tracking-[-0.025em] rtl:tracking-normal">{t("title")}</h2>
      <p className="mt-2 text-sm text-muted">
        {t("body")}
      </p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <code className="min-w-0 flex-1 truncate rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-inset ring-ink/15">
          {link}
        </code>
        <button
          type="button"
          onClick={copyLink}
          className="shrink-0 inline-flex h-12 items-center justify-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
        >
          {copied ? t("copied") : t("copy")}
        </button>
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-ink/10 pt-5 text-sm">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-muted">{s.label}</dt>
            <dd className="mt-0.5 text-base font-medium">{s.value}</dd>
          </div>
        ))}
      </dl>

      {creditEarned && (
        <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
          {t("creditEarned", { amount: creditEarned })}
        </p>
      )}

      <p className="mt-4 text-xs text-muted">
        {t("termsNote")}{" "}
        <Link href="/legal/referral-terms" className="underline">
          {t("termsLink")}
        </Link>
      </p>
    </section>
  );
}
