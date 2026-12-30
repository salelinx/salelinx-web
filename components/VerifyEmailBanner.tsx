"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createBrowserClient } from "@/lib/supabase/client";

export function VerifyEmailBanner({ email }: { email: string }) {
  const t = useTranslations("VerifyEmailBanner");
  const locale = useLocale();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    setStatus("sending");
    setError(null);

    const supabase = createBrowserClient();
    // Refresh preferred_locale so the confirmation email goes out in the current language.
    await supabase.auth.updateUser({ data: { preferred_locale: locale } });
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback?next=/account`,
      },
    });

    if (error) {
      setStatus("error");
      setError(error.message);
      return;
    }

    setStatus("sent");
  }

  return (
    <div className="rounded-2xl bg-ebay p-4 text-sm text-ink sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-base font-[650]">{t("title")}</p>
          <p className="mt-0.5">
            {t.rich("body", {
              email: () => <strong>{email}</strong>,
            })}
          </p>
        </div>
        <button
          type="button"
          onClick={resend}
          disabled={status === "sending" || status === "sent"}
          className="inline-flex h-10 items-center rounded-xl bg-ink px-4 font-medium text-white transition-colors hover:bg-ink/85 disabled:opacity-60"
        >
          {status === "sending"
            ? t("sending")
            : status === "sent"
              ? t("sent")
              : t("resend")}
        </button>
      </div>
      {error && <p className="mt-2 font-medium">{error}</p>}
    </div>
  );
}
