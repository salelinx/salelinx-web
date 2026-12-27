"use client";

// Where Supabase's auth-link failures land. proxy.ts redirects here whenever a
// request carries ?error_code=, which previously just rendered the homepage
// with the explanation sitting unread in the URL.
//
// Supabase repeats the error in the URL hash as well as the query string, and
// the hash never reaches the server, so we read it here as a fallback for any
// path that reached this page without query params.

import { Suspense, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AUTH_BUTTON, AUTH_H1, AUTH_MAIN } from "@/components/auth/styles";

// useSearchParams needs a Suspense boundary, otherwise the prerender bails.
export default function LinkErrorPage() {
  return (
    <Suspense fallback={<main className={AUTH_MAIN} />}>
      <LinkErrorInner />
    </Suspense>
  );
}

const subscribeToNothing = () => () => {};

function LinkErrorInner() {
  const t = useTranslations("Auth");
  const params = useSearchParams();

  const code = params.get("error_code");
  const description = params.get("error_description");

  // The hash is client-only and never reaches the server, so it is read through
  // useSyncExternalStore rather than an effect. It does not change while the
  // page is mounted, hence the no-op subscribe.
  const hash = useSyncExternalStore(
    subscribeToNothing,
    () => window.location.hash,
    () => "",
  );
  const hashDescription = hash
    ? new URLSearchParams(hash.replace(/^#/, "")).get("error_description")
    : null;

  const detail = description ?? hashDescription;
  const expired = code === "otp_expired";

  return (
    <main className={AUTH_MAIN}>
      <h1 className={AUTH_H1}>
        {t(expired ? "linkError.expiredTitle" : "linkError.title")}
      </h1>
      <p className="mt-4 text-sm text-muted">
        {t(expired ? "linkError.expiredBody" : "linkError.body")}
      </p>

      {detail && (
        <p className="mt-4 rounded-xl bg-white px-4 py-3 text-xs text-muted ring-1 ring-inset ring-ink/10">
          {detail}
        </p>
      )}

      <Link
        href="/auth/forgot-password"
        className={`${AUTH_BUTTON} mt-8`}
      >
        {t("linkError.requestNew")}
      </Link>

      <div className="mt-6 text-sm">
        <Link href="/auth/login" className="underline">
          {t("forgotPassword.backToSignIn")}
        </Link>
      </div>
    </main>
  );
}
