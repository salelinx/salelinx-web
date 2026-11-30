"use client";

// /admin/reviews: ask specific users to rate SaleLinx out of five in their
// extension, and read what they said. Internal only.
//
// A request is an announcement of kind 'rating' (migration
// 070_review_requests.sql): the extension shows it as a popup or banner with
// five stars and an optional comment, and the answer lands in
// review_responses through submit_review(). This page writes requests through
// the is_admin()-gated announcement RPCs (which write their own audit
// entries) and reads the answers with the admin's own session.
//
// Each request lists who it went to, how many answered, the average and the
// count at each star, then every answer with the person (opens their user
// drawer), the stars, the comment, the language and the extension version.
//
// Deleting a request deletes its answers, which the audit log does not keep,
// so a request with answers needs step-up reauth first (the console's rule
// for anything irreversible); one with none is reversible from the log and
// only asks for a confirm, as on the announcements page.

import { useState, useTransition } from "react";
import { AdminRefreshButton } from "@/components/admin/AdminRefreshButton";
import { AdminSection } from "@/components/admin/AdminSection";
import { ReauthModal } from "@/components/admin/ReauthModal";
import { UserEmailLink } from "@/components/admin/UserEmailLink";
import { LocalTime } from "@/components/admin/social/LocalTime";
import { IconClock, IconPlus, IconTrash, IconX } from "@/components/admin/social/icons";
import { createBrowserClient } from "@/lib/supabase/client";
import { Stars } from "./Stars";
import { useClientNow } from "@/lib/admin/use-client-now";
import { requireReauth } from "@/lib/admin/reauth";
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_LOCALES,
  ANNOUNCEMENT_LOCALE_LABEL,
  ANNOUNCEMENT_RECIPIENTS_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  charCount,
  emailLooksOk,
  fromLocalInput,
  parseRecipientEmails,
  toLocalInput,
  type AnnouncementLocale,
  type AnnouncementTextInput,
} from "@/lib/announcements/types";
import {
  REVIEW_DEFAULT_DAYS,
  REVIEW_DEFAULT_NOTE,
  REVIEW_DEFAULT_QUESTION,
  REVIEW_PLACEMENTS,
  REVIEW_PLACEMENT_HINT,
  REVIEW_PLACEMENT_LABEL,
  REVIEW_REQUESTS_SHOWN,
  formatAverage,
  reviewAnswersCsv,
  reviewErrorText,
  reviewLocaleLabel,
  summarizeRatings,
  unanswered,
  validateReviewRequest,
  type ReviewPlacement,
  type ReviewRequestRow,
} from "@/lib/reviews/types";
import {
  deleteReviewRequest,
  endReviewRequest,
  sendReviewRequest,
  type ReviewResult,
} from "@/app/admin/reviews/actions";
import {
  ChipToggle,
  FieldLabel,
  IconLayout,
  IconSend,
  IconStop,
  IconUsers,
  errorClass,
  ghostButton,
  hintClass,
  inputClass,
  primaryButton,
  secondaryButton,
} from "@/components/admin/announcements/parts";

type Message = { ok: boolean; text: string };

const DAY_MS = 24 * 60 * 60 * 1000;

// The clock, read only in event handlers (the form's "7 days" buttons and
// Send), never while rendering.
const clock = () => Date.now();

export function AdminReviews({
  requests,
  now,
  error,
}: {
  requests: ReviewRequestRow[];
  // The server's clock when it read the rows (ISO). Groups the first render,
  // so the server and the client agree, until the client's clock takes over.
  now: string;
  error: string | null;
}) {
  const [composing, setComposing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<Message | null>(null);
  // The request whose deletion is waiting on step-up reauth.
  const [reauthFor, setReauthFor] = useState<ReviewRequestRow | null>(null);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [reauthError, setReauthError] = useState<string | null>(null);
  const clientNow = useClientNow() ?? Date.parse(now);

  const open = requests.filter((r) => !r.ends_at || Date.parse(r.ends_at) > clientNow);
  const closed = requests.filter((r) => r.ends_at && Date.parse(r.ends_at) <= clientNow);
  const overall = summarizeRatings(requests.flatMap((r) => r.answers.map((a) => a.rating)));

  function act(work: () => Promise<ReviewResult>, success: string) {
    setMessage(null);
    startTransition(async () => {
      const res = await work();
      setMessage(
        res.ok ? { ok: true, text: success } : { ok: false, text: reviewErrorText(res.error) },
      );
    });
  }

  function end(r: ReviewRequestRow) {
    act(
      () => endReviewRequest(r.id),
      `Closed "${r.question.en}". Open extensions drop it within about 15 seconds; answers so far are kept.`,
    );
  }

  function askDelete(r: ReviewRequestRow) {
    setMessage(null);
    if (r.answers.length > 0) {
      setReauthError(null);
      setReauthFor(r);
    } else {
      setConfirmDelete(r.id);
    }
  }

  // A request with no answers: a confirm is enough.
  function remove(r: ReviewRequestRow) {
    setConfirmDelete(null);
    act(() => deleteReviewRequest(r.id), `Deleted "${r.question.en}". The audit log keeps a copy.`);
  }

  // A request with answers: after step-up reauth.
  async function removeAfterReauth(secret: string) {
    const r = reauthFor;
    if (!r) return;
    setReauthBusy(true);
    setReauthError(null);
    try {
      await requireReauth(secret);
    } catch (err) {
      setReauthBusy(false);
      setReauthError(err instanceof Error ? err.message : "Re-authentication failed.");
      return;
    }
    const res = await deleteReviewRequest(r.id);
    setReauthBusy(false);
    if (!res.ok) {
      setReauthError(reviewErrorText(res.error));
      return;
    }
    setReauthFor(null);
    const n = r.answers.length;
    setMessage({
      ok: true,
      text: `Deleted "${r.question.en}" and its ${n} ${n === 1 ? "answer" : "answers"}.`,
    });
  }

  const sections = [
    {
      key: "open",
      title: "Open",
      rows: open,
      empty: "No request is open. Nobody is being asked for a rating right now.",
      defaultOpen: true,
    },
    {
      key: "closed",
      title: "Closed",
      rows: closed,
      empty: "No request has closed yet.",
      defaultOpen: true,
    },
  ];

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2.5">
        <div className="min-w-0">
          <h1 className="text-sm font-semibold">Reviews</h1>
          <p className="text-xs text-zinc-500">
            Ask specific people to rate SaleLinx out of five in their extension, with an optional
            comment. Only admins see the answers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={composing}
            onClick={() => {
              setMessage(null);
              setComposing((c) => !c);
            }}
            className={primaryButton}
            disabled={!!error}
          >
            <IconPlus size={14} />
            New request
          </button>
          <AdminRefreshButton />
        </div>
      </header>

      {composing && (
        <NewRequest
          onClose={() => setComposing(false)}
          onSent={(text) => {
            setComposing(false);
            setMessage({ ok: true, text });
          }}
        />
      )}

      {(error || message) && (
        <div
          role="status"
          className={`flex shrink-0 items-start gap-2 border-b border-[var(--admin-border)] px-4 py-2 text-xs ${
            error || !message?.ok ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
          }`}
        >
          <span className="min-w-0 flex-1">
            {error ? `Could not load requests: ${error}. Has migration 070 been applied?` : message?.text}
          </span>
          {!error && (
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setMessage(null)}
              className="-my-0.5 rounded p-0.5 opacity-70 hover:opacity-100"
            >
              <IconX size={14} />
            </button>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto">
        {!error && overall.count > 0 && (
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-[var(--admin-border)] px-4 py-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                Average
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-2xl font-semibold tabular-nums">
                {formatAverage(overall.average)}
                <Stars value={overall.average ?? 0} size={16} />
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                Answers
              </p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums">{overall.count}</p>
            </div>
            <Distribution distribution={overall.distribution} className="w-full max-w-xs" />
            <p className="text-xs text-zinc-500">
              Across the {requests.length === REVIEW_REQUESTS_SHOWN ? `latest ${REVIEW_REQUESTS_SHOWN}` : "requests"}{" "}
              below.
            </p>
          </div>
        )}

        {sections.map((s) => (
          <AdminSection
            key={s.key}
            storageKey={`reviews-${s.key}`}
            title={s.title}
            defaultOpen={s.defaultOpen}
            summary={`${s.rows.length}`}
          >
            {s.rows.length === 0 ? (
              <div className="mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[var(--admin-border)] px-4 py-4 text-xs text-zinc-500">
                <span>{error ? "Requests could not be loaded." : s.empty}</span>
                {s.key === "open" && !error && !composing && (
                  <button type="button" onClick={() => setComposing(true)} className={secondaryButton}>
                    <IconPlus size={13} />
                    New request
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-[var(--admin-border)] border-t border-[var(--admin-border)]">
                {s.rows.map((r) => (
                  <RequestRow
                    key={r.id}
                    r={r}
                    isOpen={s.key === "open"}
                    disabled={pending}
                    confirming={confirmDelete === r.id}
                    onEnd={() => end(r)}
                    onAskDelete={() => askDelete(r)}
                    onKeep={() => setConfirmDelete(null)}
                    onDelete={() => remove(r)}
                  />
                ))}
              </ul>
            )}
          </AdminSection>
        ))}
      </div>

      {reauthFor && (
        <ReauthModal
          title="Delete this request and its answers"
          description={`"${reauthFor.question.en}" and its ${reauthFor.answers.length} ${
            reauthFor.answers.length === 1 ? "answer" : "answers"
          } are deleted for good; the audit log keeps the request but not the answers. Close now instead keeps them.`}
          confirmLabel="Delete"
          busyLabel="Deleting..."
          danger
          busy={reauthBusy}
          error={reauthError}
          onCancel={() => {
            setReauthFor(null);
            setReauthError(null);
          }}
          onConfirm={(secret) => void removeAfterReauth(secret)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// New request
// ---------------------------------------------------------------------------

function NewRequest({ onClose, onSent }: { onClose: () => void; onSent: (text: string) => void }) {
  const [question, setQuestion] = useState<AnnouncementTextInput>({ ...REVIEW_DEFAULT_QUESTION });
  const [note, setNote] = useState<AnnouncementTextInput>({ ...REVIEW_DEFAULT_NOTE });
  const [placements, setPlacements] = useState<ReviewPlacement[]>(["popup"]);
  const [ends, setEnds] = useState(() =>
    toLocalInput(new Date(clock() + REVIEW_DEFAULT_DAYS * DAY_MS).toISOString()),
  );
  const [recipientText, setRecipientText] = useState("");
  const [lang, setLang] = useState<AnnouncementLocale>("en");
  const [error, setError] = useState<string | null>(null);
  const [unknown, setUnknown] = useState<string[]>([]);
  const [meNote, setMeNote] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const recipients = parseRecipientEmails(recipientText);
  const badEmails = recipients.filter((e) => !emailLooksOk(e));
  const unknownShown = unknown.filter((e) => recipients.includes(e));

  async function justMe() {
    setMeNote(null);
    const { data } = await createBrowserClient()
      .auth.getUser()
      .catch(() => ({ data: { user: null } }));
    const email = data.user?.email;
    if (!email) {
      setMeNote("Could not read your own email. Type it in instead.");
      return;
    }
    setRecipientText(email.toLowerCase());
  }

  function setDays(days: number) {
    setEnds(toLocalInput(new Date(clock() + days * DAY_MS).toISOString()));
  }

  function send() {
    const input = {
      question,
      note,
      placements,
      ends_at: fromLocalInput(ends),
      recipients,
    };
    const invalid = validateReviewRequest(input, clock());
    if (invalid) {
      setError(reviewErrorText(invalid));
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await sendReviewRequest(input);
      if (res.ok) {
        const people = recipients.length === 1 ? "1 person" : `${recipients.length} people`;
        onSent(
          `Sent to ${people}. Open extensions show it within about 15 seconds, the rest on their next marketplace page. It reaches only extension versions that can show stars.`,
        );
        return;
      }
      setUnknown(res.emails ?? []);
      setError(
        res.error === "unknown_recipients" && res.emails?.length
          ? `No account has ${res.emails.join(", ")}.`
          : reviewErrorText(res.error),
      );
    });
  }

  const questionValue = question[lang] ?? "";
  const noteValue = note[lang] ?? "";

  return (
    <section
      aria-labelledby="review-new-title"
      className="slx-fade shrink-0 border-b border-[var(--admin-border)] bg-[var(--admin-bg)] px-4 py-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="review-new-title" className="text-[13px] font-semibold">
            New rating request
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Each person sees five stars and an optional comment box in their extension, in their
            display language (English when a language is left blank). They can answer once, or
            close it with Not now.
          </p>
        </div>
        <button
          type="button"
          aria-label="Close without sending"
          onClick={onClose}
          className="-mr-1 rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
        >
          <IconX size={16} />
        </button>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div role="group" aria-label="Language to edit" className="flex flex-wrap gap-1.5">
            {ANNOUNCEMENT_LOCALES.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  lang === l
                    ? "border-zinc-900 bg-zinc-900 font-medium text-white"
                    : "border-[var(--admin-border)] text-zinc-600 hover:border-zinc-400"
                }`}
              >
                {ANNOUNCEMENT_LOCALE_LABEL[l]}
                {l === "en" ? " (required)" : ""}
              </button>
            ))}
          </div>
          <div>
            <FieldLabel
              htmlFor="review-question"
              end={`${charCount(questionValue)}/${ANNOUNCEMENT_TITLE_MAX}`}
            >
              Question
            </FieldLabel>
            <input
              id="review-question"
              className={inputClass}
              value={questionValue}
              lang={lang}
              placeholder={lang === "en" ? "" : `Blank shows the English: ${question.en ?? ""}`}
              onChange={(e) => setQuestion({ ...question, [lang]: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="review-note" end={`${charCount(noteValue)}/${ANNOUNCEMENT_BODY_MAX}`}>
              Note under it
            </FieldLabel>
            <textarea
              id="review-note"
              rows={2}
              className={inputClass}
              value={noteValue}
              lang={lang}
              placeholder={lang === "en" ? "" : `Blank shows the English: ${note.en ?? ""}`}
              onChange={(e) => setNote({ ...note, [lang]: e.target.value })}
            />
            <span className={hintClass}>
              {
                'Starts filled in for all four languages. The extension adds "Only the SaleLinx team reads this" under the comment box itself.'
              }
            </span>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <FieldLabel htmlFor="review-people" end={recipients.length > 0 ? `${recipients.length}` : undefined}>
              Send to
            </FieldLabel>
            <textarea
              id="review-people"
              rows={3}
              value={recipientText}
              placeholder="Emails, one per line or separated by commas"
              onChange={(e) => setRecipientText(e.target.value)}
              className={`${inputClass} font-mono text-xs`}
              aria-invalid={badEmails.length || unknownShown.length ? true : undefined}
            />
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => void justMe()} className={secondaryButton}>
                Just me
              </button>
              <span
                className={`text-xs ${
                  recipients.length > ANNOUNCEMENT_RECIPIENTS_MAX ? "text-red-600" : "text-zinc-500"
                }`}
              >
                {recipients.length === 0
                  ? `Up to ${ANNOUNCEMENT_RECIPIENTS_MAX} people with a SaleLinx account.`
                  : recipients.length === 1
                    ? "1 person"
                    : `${recipients.length} people`}
              </span>
              {meNote && <span className="text-xs text-red-600">{meNote}</span>}
            </div>
            {badEmails.length > 0 && (
              <span className={errorClass}>Not an email: {badEmails.join(", ")}</span>
            )}
            {unknownShown.length > 0 && (
              <span className={errorClass}>No account: {unknownShown.join(", ")}</span>
            )}
          </div>

          <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-zinc-700">Where it shows</span>
              <div className="flex flex-wrap gap-1.5">
                {REVIEW_PLACEMENTS.map((p) => (
                  <ChipToggle
                    key={p}
                    checked={placements.includes(p)}
                    title={REVIEW_PLACEMENT_HINT[p]}
                    onChange={(on) =>
                      setPlacements(
                        REVIEW_PLACEMENTS.filter((q) => (q === p ? on : placements.includes(q))),
                      )
                    }
                  >
                    {REVIEW_PLACEMENT_LABEL[p]}
                  </ChipToggle>
                ))}
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="review-ends">Closes</FieldLabel>
              <input
                id="review-ends"
                type="datetime-local"
                value={ends}
                onChange={(e) => setEnds(e.target.value)}
                className="rounded-md border border-[var(--admin-border)] bg-white px-2 py-1.5 text-xs text-zinc-800"
              />
              <div className="mt-1.5 flex gap-1">
                {[7, 14, 30].map((d) => (
                  <button key={d} type="button" onClick={() => setDays(d)} className={ghostButton}>
                    {d} days
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="button" onClick={send} disabled={busy} className={primaryButton}>
              <IconSend size={13} />
              {busy
                ? "Sending..."
                : recipients.length > 1
                  ? `Send to ${recipients.length} people`
                  : "Send"}
            </button>
            {error && (
              <span role="alert" className="text-xs text-red-600">
                {error}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// One request
// ---------------------------------------------------------------------------

function RequestRow({
  r,
  isOpen,
  disabled,
  confirming,
  onEnd,
  onAskDelete,
  onKeep,
  onDelete,
}: {
  r: ReviewRequestRow;
  isOpen: boolean;
  disabled: boolean;
  confirming: boolean;
  onEnd: () => void;
  onAskDelete: () => void;
  onKeep: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const summary = summarizeRatings(r.answers.map((a) => a.rating));
  const waiting = unanswered(r);
  const sent = r.recipients.length;
  const rate = sent > 0 ? Math.round((summary.count / sent) * 100) : null;
  const places = r.placements
    .filter((p): p is ReviewPlacement => (REVIEW_PLACEMENTS as readonly string[]).includes(p))
    .map((p) => REVIEW_PLACEMENT_LABEL[p]);
  const panelId = `review-${r.id}`;

  function download() {
    const text = reviewAnswersCsv(r, r.answers);
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `salelinx-ratings-${r.created_at.slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <li className="px-4 py-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className={`min-w-0 flex-1 ${isOpen ? "" : "opacity-80"}`}>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => setExpanded((e) => !e)}
            className="min-w-0 break-words text-left text-sm font-semibold text-zinc-900 hover:underline"
          >
            {r.question.en}
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1.5">
              <Stars value={summary.average ?? 0} size={13} />
              <span className="font-medium tabular-nums text-zinc-900">
                {formatAverage(summary.average)}
              </span>
            </span>
            <Fact icon={<IconUsers size={13} />}>
              {summary.count} of {sent} answered{rate !== null ? ` (${rate}%)` : ""}
            </Fact>
            <Fact icon={<IconLayout size={13} />}>{places.join(" and ") || "-"}</Fact>
            <Fact icon={<IconClock size={13} />}>
              Sent <LocalTime iso={r.starts_at} />
              {r.ends_at && (
                <>
                  , {isOpen ? "closes" : "closed"} <LocalTime iso={r.ends_at} />
                </>
              )}
            </Fact>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1">
          {confirming ? (
            <>
              <span className="mr-1 text-xs text-zinc-600">
                {isOpen ? "Delete for good? Close now takes it down instead." : "Delete for good?"}
              </span>
              <button
                type="button"
                onClick={onDelete}
                disabled={disabled}
                className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                Delete
              </button>
              <button type="button" onClick={onKeep} className={ghostButton}>
                Keep
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setExpanded((e) => !e)}
                className={ghostButton}
              >
                {expanded ? "Hide answers" : "Answers"}
              </button>
              {isOpen && (
                <button type="button" onClick={onEnd} disabled={disabled} className={ghostButton}>
                  <IconStop size={13} />
                  Close now
                </button>
              )}
              <button
                type="button"
                onClick={onAskDelete}
                disabled={disabled}
                aria-label={`Delete "${r.question.en}"`}
                title="Delete"
                className={`${ghostButton} hover:text-red-600`}
              >
                <IconTrash size={13} />
              </button>
            </>
          )}
        </div>
      </div>

      {expanded && (
        <div id={panelId} className="mt-4 space-y-4">
          <div className="flex flex-wrap items-start gap-x-10 gap-y-4">
            <Distribution distribution={summary.distribution} className="w-full max-w-xs" />
            {r.note.en && (
              <p className="max-w-md text-xs text-zinc-500">
                <span className="font-medium text-zinc-700">Note shown: </span>
                {r.note.en}
              </p>
            )}
          </div>

          {r.answers.length === 0 ? (
            <p className="text-xs text-zinc-500">No answers yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[var(--admin-border)]">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Person</th>
                    <th scope="col" className="px-3 py-2 font-medium">Stars</th>
                    <th scope="col" className="px-3 py-2 font-medium">Comment</th>
                    <th scope="col" className="px-3 py-2 font-medium">Language</th>
                    <th scope="col" className="px-3 py-2 font-medium">Version</th>
                    <th scope="col" className="px-3 py-2 font-medium">Answered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {r.answers.map((a) => (
                    <tr key={a.user_id} className="align-top">
                      <td className="px-3 py-2">
                        <UserEmailLink
                          userId={a.user_id}
                          email={a.email}
                          fallbackClassName="font-mono text-[11px] text-zinc-500"
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <span className="sr-only">{a.rating} out of 5</span>
                        <Stars value={a.rating} size={12} />
                      </td>
                      <td className="max-w-md whitespace-pre-line break-words px-3 py-2 text-zinc-800">
                        {a.comment ?? <span className="text-zinc-400">No comment</span>}
                      </td>
                      <td className="px-3 py-2 text-zinc-600">{reviewLocaleLabel(a.locale)}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-zinc-600">{a.version ?? "-"}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-zinc-600">
                        <LocalTime iso={a.created_at} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {r.answers.length > 0 && (
              <button type="button" onClick={download} className={secondaryButton}>
                Download CSV
              </button>
            )}
            {waiting.length > 0 && (
              <details className="text-xs text-zinc-600">
                <summary className="cursor-pointer select-none">
                  Not answered yet: {waiting.length}
                </summary>
                <p className="mt-1.5 break-words font-mono text-[11px] text-zinc-500">
                  {waiting.join(", ")}
                </p>
              </details>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

function Fact({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <span className="shrink-0 text-zinc-400">{icon}</span>
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

// How many answers gave each number of stars, five at the top.
function Distribution({
  distribution,
  className = "",
}: {
  distribution: readonly number[];
  className?: string;
}) {
  const most = Math.max(1, ...distribution);
  return (
    <ul className={`space-y-1 ${className}`} aria-label="Answers by stars">
      {[5, 4, 3, 2, 1].map((stars) => {
        const count = distribution[stars - 1] ?? 0;
        return (
          <li key={stars} className="flex items-center gap-2 text-xs">
            <span className="w-10 shrink-0 tabular-nums text-zinc-600">
              {stars} <span className="sr-only">{stars === 1 ? "star" : "stars"}</span>
              <span aria-hidden="true" className="text-amber-500">
                &#9733;
              </span>
            </span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
              <span
                className="block h-full rounded-full bg-amber-400"
                style={{ width: `${(count / most) * 100}%` }}
              />
            </span>
            <span className="w-8 shrink-0 text-right tabular-nums text-zinc-600">{count}</span>
          </li>
        );
      })}
    </ul>
  );
}
