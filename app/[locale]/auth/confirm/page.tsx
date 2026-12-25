"use client";

// Landing page for every auth email link (recovery, signup, magiclink,
// email_change, invite).
//
// CRITICAL: only signup may verify on mount. A mail scanner that runs JavaScript
// spends the token, which leaves any other type with a dead link.

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { trackSignupConversion } from "@/lib/tracking";

type EmailOtpType =
  | "signup"
  | "recovery"
  | "invite"
  | "magiclink"
  | "email_change"
  | "email";

function isSafePath(path: string): boolean {
  // Reject protocol-relative ("//evil.com") and backslash ("/\evil.com")
  // paths: browsers normalise both to an off-origin URL. See lib/auth/safe-next.
  return (
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.startsWith("/\\")
  );
}

// Only same-origin relative paths are safe to forward to. Anything else (a
// full URL, a protocol-relative //evil.com) is discarded for the default.
function safeNext(raw: string | null): string {
  if (!raw) return "/account";
  try {
    let url: URL | null = null;
    if (raw.startsWith("http")) {
      url = new URL(raw);
      // Reject a foreign origin outright rather than keeping its path. Not an
      // open redirect either way (the result is always same-origin), but
      // harvesting /steal out of https://evil.com/steal is not a sane default.
      if (url.origin !== window.location.origin) return "/account";
    }
    const path = url ? url.pathname + url.search : raw;
    if (!isSafePath(path)) return "/account";

    // The email's redirect_to targets /auth/callback?next=/x, which exists to
    // exchange a code for a session. We have already verified here, so skip
    // that hop and go straight to the inner destination. This is not just an
    // optimisation: /auth/callback lives outside [locale], so next-intl's
    // router would prefix it to /fr/auth/callback and 404 for every non-English
    // user.
    if (path.startsWith("/auth/callback")) {
      const query = path.split("?")[1] ?? "";
      const inner = new URLSearchParams(query).get("next");
      return inner && isSafePath(inner) ? inner : "/account";
    }

    return path;
  } catch {
    return "/account";
  }
}

function normaliseType(raw: string | null): EmailOtpType {
  switch (raw) {
    case "recovery":
    case "signup":
    case "invite":
    case "magiclink":
    case "email_change":
      return raw;
    // Supabase sends email_change_current / email_change_new for the two-sided
    // secure email change; both verify as "email_change".
    case "email_change_current":
    case "email_change_new":
      return "email_change";
    default:
      return "email";
  }
}

// useSearchParams needs a Suspense boundary, otherwise the prerender bails.
export default function ConfirmPage() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-sm px-6 py-20" />}>
      <ConfirmInner />
    </Suspense>
  );
}

function ConfirmInner() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const params = useSearchParams();

  const tokenHash = params.get("token_hash");
  const type = normaliseType(params.get("type"));
  // A recovery link exists to set a new password, so it always lands on the
  // reset form no matter what `next` says. Supabase rewrites redirect_to to the
  // bare Site URL whenever the requested one is not in the Redirect URLs
  // allowlist, and honouring that dropped the user on the homepage, signed in
  // via verifyOtp but never asked to choose a password.
  const next =
    type === "recovery" ? "/auth/reset-password" : safeNext(params.get("next"));

  const isSignup = type === "signup";
  const toWelcome = isSignup && next === "/get-started";
  const autoStarted = useRef(false);

  const [status, setStatus] = useState<
    "idle" | "verifying" | "used" | "done"
  >(isSignup ? "verifying" : "idle");
  const [error, setError] = useState<string | null>(null);

  async function onConfirm() {
    if (!tokenHash) return;
    setStatus("verifying");
    setError(null);

    const supabase = createBrowserClient();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (error) {
      if (isSignup && error.code === "otp_expired") {
        setStatus("used");
        return;
      }
      setStatus("idle");
      if (!isSignup) setError(error.message);
      return;
    }

    // The verified-email moment is the "signup" conversion for our Google
    // Ads campaigns (no-op without the visitor's ads consent).
    if (isSignup) trackSignupConversion();

    if (isSignup && !toWelcome) setStatus("done");
    else goNext();
  }

  function goNext() {
    router.replace(toWelcome ? "/get-started?confirmed=1" : next);
    router.refresh();
  }

  useEffect(() => {
    if (status !== "done") return;
    const timer = setTimeout(goNext, 3000);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    // Strict Mode runs effects twice, and the second call would find the token spent.
    if (!isSignup || autoStarted.current) return;
    autoStarted.current = true;
    void onConfirm();
  });

  if (!tokenHash) {
    return (
      <main className="mx-auto w-full max-w-sm px-6 py-20">
        <h1 className="text-3xl font-semibold tracking-tight">
          {t("confirm.invalidTitle")}
        </h1>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          {t("confirm.invalidBody")}
        </p>
        <Link
          href="/auth/forgot-password"
          className="mt-6 inline-block underline"
        >
          {t("confirm.requestNew")}
        </Link>
      </main>
    );
  }

  if (status === "done") {
    return (
      <main className="mx-auto w-full max-w-sm px-6 py-20">
        <div role="status">
          <h1 className="text-3xl font-semibold tracking-tight">
            {t("confirm.doneTitle")}
          </h1>
        </div>
        <button
          type="button"
          onClick={goNext}
          className="mt-8 w-full rounded-lg bg-black px-4 py-3 text-white dark:bg-white dark:text-black"
        >
          {t("confirm.doneContinue")}
        </button>
      </main>
    );
  }

  if (status === "used") {
    return (
      <main className="mx-auto w-full max-w-sm px-6 py-20">
        <h1 className="text-3xl font-semibold tracking-tight">
          {t("confirm.usedTitle")}
        </h1>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          {t("confirm.usedBody")}
        </p>
        <Link
          href={{ pathname: "/auth/login", query: { next } }}
          className="mt-8 block w-full rounded-lg bg-black px-4 py-3 text-center text-white dark:bg-white dark:text-black"
        >
          {t("signup.signIn")}
        </Link>
        <Link
          href="/auth/signup"
          className="mt-4 inline-block text-sm underline"
        >
          {t("confirm.usedSignUpAgain")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-sm px-6 py-20">
      <h1 className="text-3xl font-semibold tracking-tight">
        {t(type === "recovery" ? "confirm.recoveryTitle" : "confirm.title")}
      </h1>
      {isSignup ? (
        status === "idle" && (
          <p role="alert" className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {t("confirm.retryBody")}
          </p>
        )
      ) : (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {t(type === "recovery" ? "confirm.recoveryBody" : "confirm.body")}
        </p>
      )}

      <button
        type="button"
        onClick={onConfirm}
        disabled={status === "verifying"}
        className="mt-8 w-full rounded-lg bg-black px-4 py-3 text-white disabled:opacity-50 dark:bg-white dark:text-black"
      >
        {status === "verifying"
          ? t("confirm.submitSubmitting")
          : t(type === "recovery" ? "confirm.recoverySubmit" : "confirm.submit")}
      </button>

      {error && (
        <div className="mt-4">
          <p className="text-sm text-red-600">{error}</p>
          <Link
            href="/auth/forgot-password"
            className="mt-2 inline-block text-sm underline"
          >
            {t("confirm.requestNew")}
          </Link>
        </div>
      )}
    </main>
  );
}
