"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import {
  REVIEW_PLACEMENTS,
  reviewRequestRpcData,
  validateReviewRequest,
  type ReviewRequestInput,
} from "@/lib/reviews/types";

// Server actions behind /admin/reviews.
//
// A rating request is an announcement of kind 'rating', so these call the
// is_admin()-gated announcement RPCs (064, with kind from 070), which are the
// real boundary (the web app never holds the service-role key) and write
// their own audit entries. These wrappers marshal arguments and revalidate;
// they enforce nothing the RPCs do not. The extension hears about a new or
// ended request from the announcement_signal counter every write bumps.

export type ReviewResult = {
  ok: boolean;
  error?: string;
  // For unknown_recipients: the emails that match no account.
  emails?: string[];
};

type Supabase = Awaited<ReturnType<typeof createServerClient>>;

type RpcAnswer = { ok?: boolean; error?: string; emails?: unknown };

async function call(
  supabase: Supabase,
  fn: string,
  args: Record<string, unknown>,
): Promise<RpcAnswer> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: error.message };
  const answer = (data ?? null) as RpcAnswer | null;
  if (!answer?.ok) return { ...answer, ok: false, error: answer?.error ?? "failed" };
  return answer;
}

const refresh = () => revalidatePath("/admin/reviews");

export async function sendReviewRequest(input: ReviewRequestInput): Promise<ReviewResult> {
  const clean: ReviewRequestInput = {
    question: input.question ?? {},
    note: input.note ?? {},
    placements: Array.isArray(input.placements)
      ? input.placements.filter((p) => (REVIEW_PLACEMENTS as readonly string[]).includes(p))
      : [],
    ends_at: typeof input.ends_at === "string" ? input.ends_at : null,
    recipients: Array.isArray(input.recipients)
      ? input.recipients.filter((e): e is string => typeof e === "string")
      : [],
  };
  const invalid = validateReviewRequest(clean, Date.now());
  if (invalid) return { ok: false, error: invalid };

  const supabase = await createServerClient();
  const answer = await call(supabase, "admin_save_announcement", {
    p_id: null,
    p_is_new: true,
    p_data: reviewRequestRpcData(clean),
    p_recipient_emails: clean.recipients,
    p_show_again: false,
  });
  if (!answer.ok) {
    const emails = Array.isArray(answer.emails)
      ? answer.emails.filter((e): e is string => typeof e === "string")
      : undefined;
    return { ok: false, error: answer.error, ...(emails ? { emails } : {}) };
  }
  refresh();
  return { ok: true };
}

export async function endReviewRequest(id: string): Promise<ReviewResult> {
  const supabase = await createServerClient();
  const answer = await call(supabase, "admin_end_announcement", { p_id: id });
  if (!answer.ok) return { ok: false, error: answer.error };
  refresh();
  return { ok: true };
}

// Deletes the request and, through the foreign key, every answer to it. The
// audit entry keeps the request but not the answers, so the page asks for
// step-up reauth first when there are any (requireReauth runs in the browser,
// like every other step-up in the console).
export async function deleteReviewRequest(id: string): Promise<ReviewResult> {
  const supabase = await createServerClient();
  const answer = await call(supabase, "admin_delete_announcement", { p_id: id });
  if (!answer.ok) return { ok: false, error: answer.error };
  refresh();
  return { ok: true };
}
