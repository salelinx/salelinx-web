"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { isDisposableEmail } from "@/lib/auth/disposable-domains";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { TERMS_VERSION } from "@/lib/site";
import { marketingChoiceMetadata } from "@/lib/marketing-choice";
import { readSignupSource } from "@/lib/signup-source";
import { trackSignupSubmitted } from "@/lib/tracking";
import { useAuthPreview } from "@/components/auth/AuthPreview";
import { AUTH_BUTTON, AUTH_H1, AUTH_INPUT, AUTH_MAIN } from "@/components/auth/styles";

export default function SignupPage() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const preview = useAuthPreview();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  // The marketing email question has no default, and the form refuses to
  // submit until it is answered one way or the other.
  const [marketing, setMarketing] = useState<boolean | null>(null);
  const [marketingMissing, setMarketingMissing] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (marketing === null) {
      setMarketingMissing(true);
      return;
    }

    if (password.length < 8) {
      setError(t("pwTooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("pwMismatch"));
      return;
    }
    // Early, friendly feedback only - the enforcement that matters happens
    // server-side in create-checkout-session, which denies the free trial to
    // disposable domains regardless of how the account got created.
    if (isDisposableEmail(email)) {
      setError(t("signup.disposableEmail"));
      return;
    }

    setStatus("submitting");
    const supabase = createBrowserClient();
    // Record acceptance of the Terms shown above the form. Stored in user
    // metadata as evidence of who accepted which version, and when.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback?next=/get-started`,
        data: {
          preferred_locale: locale,
          terms_version: TERMS_VERSION,
          terms_accepted_at: new Date().toISOString(),
          ...marketingChoiceMetadata(marketing),
          signup_source: await readSignupSource(),
        },
      },
    });

    if (error) {
      setStatus("idle");
      setError(error.message);
      return;
    }

    // Supabase anti-enumeration: signing up with an already-registered email
    // returns a fake success with an EMPTY identities array and sends no
    // email. Without this check the user sits on "check your inbox" forever.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      setStatus("idle");
      setError(t("signup.emailInUse"));
      return;
    }

    trackSignupSubmitted();

    // If email confirmation is disabled in Supabase, we get a session immediately.
    if (data.session) {
      window.location.href = "/get-started";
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
          {t.rich("signup.checkEmailBody", {
            email: () => <strong>{email || "you@example.com"}</strong>,
          })}
        </p>
      </main>
    );
  }

  return (
    <main className={AUTH_MAIN}>
      <h1 className={AUTH_H1}>
        {t("signup.title")}
      </h1>

      {/* First on purpose: it is the quickest way in. It does not wait for
          the marketing email question further down. If that is unanswered,
          MarketingChoicePrompt asks it straight after sign-in instead. */}
      <div className="mt-6">
        <GoogleSignInButton next="/get-started" marketing={marketing ?? undefined} />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <div className="h-px flex-1 bg-ink/10" />
        {t("orDivider")}
        <div className="h-px flex-1 bg-ink/10" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          autoComplete="email"
          className={AUTH_INPUT}
        />
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t("signup.passwordPlaceholder")}
          autoComplete="new-password"
          className={AUTH_INPUT}
        />
        <input
          type="password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder={t("signup.confirmPlaceholder")}
          autoComplete="new-password"
          className={AUTH_INPUT}
        />
        {/* Worded to cover both ways in ("By creating an account"): the
            Google button above creates one in a click, and /auth/callback
            records the Terms acceptance for it. */}
        <p className="text-xs text-muted">
          {t.rich("signup.legalNotice", {
            terms: (chunks) => (
              <Link href="/legal/terms" className="underline">
                {chunks}
              </Link>
            ),
            privacy: (chunks) => (
              <Link href="/legal/privacy" className="underline">
                {chunks}
              </Link>
            ),
          })}
        </p>

        {/* Neither answer preselected; the form will not submit without one. */}
        <fieldset className="text-xs text-muted">
          <legend>{t("signup.marketingQuestion")}</legend>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
            {([true, false] as const).map((value) => (
              <label key={String(value)} className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="marketing"
                  className="accent-ink"
                  checked={marketing === value}
                  onChange={() => {
                    setMarketing(value);
                    setMarketingMissing(false);
                  }}
                />
                {t(value ? "signup.marketingYes" : "signup.marketingNo")}
              </label>
            ))}
          </div>
          {marketingMissing && (
            <p role="alert" className="mt-2 text-red-600">
              {t("signup.marketingRequired")}
            </p>
          )}
        </fieldset>

        <button
          type="submit"
          disabled={status === "submitting"}
          className={AUTH_BUTTON}
        >
          {status === "submitting"
            ? t("signup.submitSubmitting")
            : t("signup.submitIdle")}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <div className="mt-6 text-sm">
        {t("signup.haveAccount")}{" "}
        <Link href="/auth/login" className="underline">
          {t("signup.signIn")}
        </Link>
      </div>
    </main>
  );
}
