"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { useAuthPreview } from "@/components/auth/AuthPreview";
import { AUTH_BUTTON, AUTH_H1, AUTH_INPUT, AUTH_MAIN } from "@/components/auth/styles";

export default function ResetPasswordPage() {
  const router = useRouter();
  const t = useTranslations("Auth");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting">("idle");
  const [error, setError] = useState<string | null>(null);
  // updateUser needs a recovery session. Reaching this page without one used to
  // render a form that could only fail on submit, so check up front and send
  // the user somewhere useful instead.
  const [checked, setSession] = useState<"checking" | "present" | "missing">(
    "checking",
  );
  const preview = useAuthPreview();
  const session = preview === "present" || preview === "missing" ? preview : checked;

  useEffect(() => {
    const supabase = createBrowserClient();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ? "present" : "missing");
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(t("pwTooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("pwMismatch"));
      return;
    }

    setStatus("submitting");
    const supabase = createBrowserClient();
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setStatus("idle");
      setError(error.message);
      return;
    }

    // Revoke every other session (other browsers, the extension) now that the
    // password changed. 'others' keeps this recovery session signed in.
    await supabase.auth.signOut({ scope: "others" });

    router.push("/account");
    router.refresh();
  }

  if (session === "checking") {
    return <main className={AUTH_MAIN} />;
  }

  if (session === "missing") {
    return (
      <main className={AUTH_MAIN}>
        <h1 className={AUTH_H1}>
          {t("resetPassword.noSessionTitle")}
        </h1>
        <p className="mt-4 text-sm text-muted">
          {t("resetPassword.noSessionBody")}
        </p>
        <Link
          href="/auth/forgot-password"
          className={`${AUTH_BUTTON} mt-8`}
        >
          {t("linkError.requestNew")}
        </Link>
      </main>
    );
  }

  return (
    <main className={AUTH_MAIN}>
      <h1 className={AUTH_H1}>
        {t("resetPassword.title")}
      </h1>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t("resetPassword.newPwPlaceholder")}
          autoComplete="new-password"
          className={AUTH_INPUT}
        />
        <input
          type="password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder={t("resetPassword.confirmPlaceholder")}
          autoComplete="new-password"
          className={AUTH_INPUT}
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className={AUTH_BUTTON}
        >
          {status === "submitting"
            ? t("resetPassword.submitSubmitting")
            : t("resetPassword.submitIdle")}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
    </main>
  );
}
