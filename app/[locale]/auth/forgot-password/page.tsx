"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { useAuthPreview } from "@/components/auth/AuthPreview";
import { AUTH_BUTTON, AUTH_H1, AUTH_INPUT, AUTH_MAIN } from "@/components/auth/styles";

export default function ForgotPasswordPage() {
  const t = useTranslations("Auth");
  const preview = useAuthPreview();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setError(null);

    const supabase = createBrowserClient();
    // Recovery no longer routes through /auth/callback: the emailed link lands
    // on /auth/confirm, which verifies the token and always sends the user to
    // /auth/reset-password. This value only reaches the email as `next`, and
    // recovery deliberately ignores it, but point it somewhere honest rather
    // than at a code-exchange route this flow no longer uses.
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/reset-password`,
    });

    if (error) {
      setStatus("idle");
      setError(error.message);
      return;
    }

    setStatus("done");
  }

  if (status === "done" || preview === "done") {
    return (
      <main className={AUTH_MAIN}>
        <h1 className={AUTH_H1}>
          {t("checkEmailTitle")}
        </h1>
        <p className="mt-4 text-sm text-muted">
          {t.rich("forgotPassword.checkEmailBody", {
            email: () => <strong>{email || "you@example.com"}</strong>,
          })}
        </p>
      </main>
    );
  }

  return (
    <main className={AUTH_MAIN}>
      <h1 className={AUTH_H1}>
        {t("forgotPassword.title")}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {t("forgotPassword.subtitle")}
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          autoComplete="email"
          className={AUTH_INPUT}
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className={AUTH_BUTTON}
        >
          {status === "submitting"
            ? t("forgotPassword.submitSubmitting")
            : t("forgotPassword.submitIdle")}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <div className="mt-6 text-sm">
        <Link href="/auth/login" className="underline">
          {t("forgotPassword.backToSignIn")}
        </Link>
      </div>
    </main>
  );
}
