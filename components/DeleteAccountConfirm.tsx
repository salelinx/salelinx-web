"use client";

// Final step of self-serve account deletion: the emailed link lands on
// /account/delete-confirm, which renders this. One last explicit click calls
// the delete-account Edge Function with the signed token, which alone names
// the account. On success we drop the local session if it was that account's
// and hard-navigate home.

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createBrowserClient } from "@/lib/supabase/client";

type Status = "idle" | "deleting";

export function DeleteAccountConfirm({ token }: { token: string }) {
  const t = useTranslations("DeleteAccountConfirm");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function confirmDelete() {
    if (status === "deleting") return;
    setError(null);
    setStatus("deleting");

    let res: Response;
    try {
      res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/delete-account`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ stage: "confirm", token }),
        },
      );
    } catch {
      setStatus("idle");
      setError(t("errorGeneric"));
      return;
    }

    if (!res.ok) {
      let message = t("errorGeneric");
      try {
        const body = (await res.json()) as { error?: string };
        if (body.error === "invalid_token") message = t("errorInvalidToken");
        if (body.error === "admin_account") message = t("errorGeneric");
      } catch {
        // non-JSON error body; keep the generic message
      }
      setStatus("idle");
      setError(message);
      return;
    }

    // Local only: a server signOut would 403 now the user is gone.
    const supabase = createBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user.id === token.split(".")[0]) {
      await supabase.auth.signOut({ scope: "local" });
    }
    window.location.assign("/");
  }

  return (
    <div className="mt-8 rounded-2xl border border-red-500/30 bg-red-50 p-6">
      <p className="text-sm text-red-900">
        {t("body")}
      </p>
      {error && (
        <p className="mt-3 text-sm text-red-700">{error}</p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void confirmDelete()}
          disabled={status === "deleting"}
          className="inline-flex h-12 items-center justify-center rounded-xl bg-red-600 px-5 font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
        >
          {status === "deleting" ? t("deleting") : t("confirm")}
        </button>
        <Link
          href="/account"
          className="inline-flex h-12 items-center justify-center rounded-xl px-5 font-medium ring-1 ring-inset ring-ink/20 transition-colors hover:bg-white"
        >
          {t("keepAccount")}
        </Link>
      </div>
    </div>
  );
}
