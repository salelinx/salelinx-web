"use client";

// Step 1 of self-serve GDPR account deletion (docs/GDPR.md). Click-through:
// the button opens an inline confirm panel that requires the user's password
// (same step-up pattern as the admin console, lib/admin/reauth.ts:
// signInWithPassword proves current possession of the password, blunting a
// hijacked-but-idle session). On success the delete-account Edge Function
// emails a signed confirmation link; the actual erasure happens on
// /account/delete-confirm (DeleteAccountConfirm), reached from that email.

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createBrowserClient } from "@/lib/supabase/client";

type Status = "idle" | "open" | "sending" | "sent";

export function DeleteAccountCard({
  email,
  hasPassword,
}: {
  email: string;
  // Google-only accounts have no password to re-enter; for them the step-up
  // is the emailed confirmation link alone (it expires in 60 minutes and
  // only works while signed in to this account, see the Edge Function).
  hasPassword: boolean;
}) {
  const t = useTranslations("DeleteAccount");
  const locale = useLocale();
  const [status, setStatus] = useState<Status>("idle");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function requestDeletion(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending" || (hasPassword && !password)) return;
    setError(null);
    setStatus("sending");

    const supabase = createBrowserClient();

    if (hasPassword) {
      const { error: pwErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (pwErr) {
        setStatus("open");
        setError(t("errorWrongPassword"));
        return;
      }
    }

    // Session AFTER the recheck (signInWithPassword rotates it).
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setStatus("open");
      setError(t("errorGeneric"));
      return;
    }

    let res: Response;
    try {
      res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/delete-account`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ stage: "request", locale }),
        },
      );
    } catch {
      setStatus("open");
      setError(t("errorGeneric"));
      return;
    }

    if (!res.ok) {
      let message = t("errorGeneric");
      try {
        const body = (await res.json()) as { error?: string };
        if (body.error === "admin_account") message = t("errorAdmin");
      } catch {
        // non-JSON error body; keep the generic message
      }
      setStatus("open");
      setError(message);
      return;
    }

    setPassword("");
    setStatus("sent");
  }

  return (
    <section id="danger" className="mt-6 scroll-mt-24 rounded-3xl border border-red-500/30 bg-cream p-6">
      <h2 className="text-xl font-[650] tracking-[-0.025em] rtl:tracking-normal text-red-600">
        {t("title")}
      </h2>
      <p className="mt-2 text-sm text-muted">
        {t("body")}
      </p>

      {status === "sent" ? (
        <p className="mt-4 text-sm text-emerald-600">
          {t.rich("sentBody", {
            email: () => <strong>{email}</strong>,
          })}
        </p>
      ) : status === "idle" ? (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setStatus("open");
          }}
          className="mt-4 inline-flex h-12 items-center justify-center rounded-xl px-5 font-medium text-red-600 ring-1 ring-inset ring-red-500/40 transition-colors hover:bg-red-50"
        >
          {t("cta")}
        </button>
      ) : (
        <form
          onSubmit={requestDeletion}
          className="mt-4 flex max-w-sm flex-col gap-3 rounded-xl border border-red-500/30 bg-red-50 p-4"
        >
          <p className="text-sm text-red-900">
            {t.rich(hasPassword ? "confirmBody" : "confirmBodyNoPassword", {
              email: () => <strong>{email}</strong>,
            })}
          </p>
          {hasPassword && (
            <input
              type="password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t("passwordPlaceholder")}
              autoComplete="current-password"
              className="w-full rounded-xl border border-red-500/30 bg-white px-4 py-3 text-sm"
            />
          )}
          {error && (
            <p className="text-sm text-red-700">{error}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={status === "sending" || (hasPassword && !password)}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-red-600 px-5 font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              {status === "sending" ? t("sending") : t("confirm")}
            </button>
            <button
              type="button"
              onClick={() => {
                setStatus("idle");
                setPassword("");
                setError(null);
              }}
              disabled={status === "sending"}
              className="inline-flex h-12 items-center justify-center rounded-xl px-5 font-medium ring-1 ring-inset ring-ink/20 transition-colors hover:bg-white disabled:opacity-60"
            >
              {t("cancel")}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
