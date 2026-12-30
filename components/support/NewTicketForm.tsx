"use client";

// The "send us a message" form (creates a support_tickets row). Extracted from
// the former SupportClient so it can live on the login-gated /help/support
// contact page, separate from the ticket-tracking list on /account/tickets.
// The insert + RLS (user creates own row, source web/extension) is unchanged.

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import type { TicketType } from "@/lib/types/support";

const TICKET_TYPES: TicketType[] = ["bug", "feature", "feedback", "other"];

type Props = {
  userId: string;
};

export function NewTicketForm({ userId }: Props) {
  const t = useTranslations("Support");
  const locale = useLocale();
  const supabase = createBrowserClient();

  // Empty default: the user must pick a type. "" renders the placeholder option.
  const [type, setType] = useState<TicketType | "">("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formStatus, setFormStatus] = useState<
    "idle" | "success" | "error" | "rate_limited"
  >("idle");

  async function submitTicket() {
    const text = message.trim();
    if (!text || !type) return;

    setSubmitting(true);
    setFormStatus("idle");

    const { error } = await supabase.from("support_tickets").insert({
      user_id: userId,
      type,
      message: text,
      platform: null,
      source: "web",
      locale,
      user_agent:
        typeof navigator !== "undefined" ? navigator.userAgent : null,
    });

    setSubmitting(false);

    if (error) {
      // The DB trigger raises these when the per-user caps are hit (max 3
      // open, max 5 per 24h - 003_support.sql). Distinct copy so a legit user
      // hitting the cap sees "slow down" rather than "something broke".
      setFormStatus(
        error.message.includes("support_ticket_daily_limit") ||
          error.message.includes("support_ticket_open_limit")
          ? "rate_limited"
          : "error",
      );
      return;
    }

    setFormStatus("success");
    setMessage("");
    setType("");
  }

  return (
    <section className="mt-10 rounded-3xl bg-cream p-6">
      <h2 className="text-xl font-[650] tracking-[-0.025em] rtl:tracking-normal">{t("newTicketTitle")}</h2>
      <p className="mt-1 text-sm text-muted">
        {t("newTicketBody")}
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <label className="block text-sm font-medium" htmlFor="ticket-type">
            {t("typeLabel")}
          </label>
          <select
            id="ticket-type"
            value={type}
            onChange={(e) => setType(e.target.value as TicketType | "")}
            className="mt-1.5 w-full max-w-xs rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-inset ring-ink/15"
          >
            {/* Options render in a native OS popup (always light), so give them
                explicit dark-on-white colors; without this they inherit the
                page's light text and are unreadable on the white menu. */}
            <option value="" disabled className="bg-white text-muted">
              {t("typePlaceholder")}
            </option>
            {TICKET_TYPES.map((tt) => (
              <option key={tt} value={tt} className="bg-white text-ink">
                {t(`type_${tt}`)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium" htmlFor="ticket-message">
            {t("messageLabel")}
          </label>
          <textarea
            id="ticket-message"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (formStatus !== "idle") setFormStatus("idle");
            }}
            rows={5}
            maxLength={10000}
            placeholder={t("messagePlaceholder")}
            className="mt-1.5 w-full rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-inset ring-ink/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={submitTicket}
            disabled={submitting || !message.trim() || !type}
            className="inline-flex h-12 items-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85 disabled:opacity-60"
          >
            {submitting ? t("submitting") : t("submit")}
          </button>
          {formStatus === "error" && (
            <span className="text-sm text-red-600">{t("submitError")}</span>
          )}
          {formStatus === "rate_limited" && (
            <span className="text-sm text-red-600">
              {t("submitRateLimited")}
            </span>
          )}
        </div>

        {formStatus === "success" && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-50/60 p-4 text-sm">
            <p className="text-emerald-700">
              {t("submitSuccess")}
            </p>
            <Link
              href="/account/tickets"
              className="mt-1 inline-block underline underline-offset-4"
            >
              {t("trackTicketsCta")}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
