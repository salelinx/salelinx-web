import { RECIPIENTS_ORDER, rpcAll } from '@/lib/admin/rpc-all';
import { createServerClient } from '@/lib/supabase/server';
import type { AnnouncementText } from '@/lib/announcements/types';
import { REVIEW_REQUESTS_SHOWN, type ReviewAnswer, type ReviewRequestRow } from './types';

// Loader for /admin/reviews (migration 070_review_requests.sql). Reads with
// the admin's own session: announcements and review_responses have only the
// is_admin() read policy, and admin_announcement_recipients() and
// admin_user_emails() are admin-only too, so nobody else gets a row.
// Uncached, so a new request or answer shows on the next load.

type RequestRow = {
  id: string;
  title: AnnouncementText;
  body: AnnouncementText;
  placements: string[];
  starts_at: string;
  ends_at: string | null;
  created_at: string;
};

type AnswerRow = Omit<ReviewAnswer, 'email'>;

/**
 * The newest rating requests, each with the emails it was sent to and its
 * answers (newest first, with the answerer's email). `now` is the server's
 * clock at read time, which the page groups by until its own clock takes
 * over. An error from any read is returned rather than swallowed, so a
 * missing migration reads as an error, not as an empty page.
 */
export async function getReviewRequestsForAdmin(): Promise<{
  requests: ReviewRequestRow[];
  now: string;
  error: string | null;
}> {
  const supabase = await createServerClient();
  const now = new Date().toISOString();

  const requestsRes = await supabase
    .from('announcements')
    .select('id, title, body, placements, starts_at, ends_at, created_at')
    .eq('kind', 'rating')
    .order('created_at', { ascending: false })
    .limit(REVIEW_REQUESTS_SHOWN);
  if (requestsRes.error) {
    return { requests: [], now, error: requestsRes.error.message };
  }
  const rows = (requestsRes.data ?? []) as RequestRow[];
  if (rows.length === 0) return { requests: [], now, error: null };
  const ids = rows.map((r) => r.id);

  const [recipientsRes, answersRes] = await Promise.all([
    rpcAll<{ announcement_id: string; email: string | null }>(
      supabase,
      'admin_announcement_recipients',
      {},
      RECIPIENTS_ORDER,
    ),
    supabase
      .from('review_responses')
      .select('announcement_id, user_id, rating, comment, version, locale, created_at')
      .in('announcement_id', ids)
      .order('created_at', { ascending: false }),
  ]);
  const readError = recipientsRes.error ?? answersRes.error;
  if (readError) return { requests: [], now, error: readError.message };

  const answers = (answersRes.data ?? []) as AnswerRow[];
  const userIds = [...new Set(answers.map((a) => a.user_id))];
  const emails = new Map<string, string>();
  if (userIds.length > 0) {
    const { data, error } = await rpcAll<{ user_id: string; email: string | null }>(
      supabase,
      'admin_user_emails',
      { p_user_ids: userIds },
      ['user_id'],
    );
    if (error) return { requests: [], now, error: error.message };
    for (const row of data ?? []) {
      if (row.email) emails.set(row.user_id, row.email);
    }
  }

  const wanted = new Set(ids);
  const recipients = new Map<string, string[]>();
  const pairs = recipientsRes.data ?? [];
  for (const { announcement_id: id, email } of pairs) {
    if (!email || !wanted.has(id)) continue;
    const list = recipients.get(id);
    if (list) list.push(email);
    else recipients.set(id, [email]);
  }

  const answersBy = new Map<string, ReviewAnswer[]>();
  for (const a of answers) {
    const row: ReviewAnswer = { ...a, email: emails.get(a.user_id) ?? null };
    const list = answersBy.get(a.announcement_id);
    if (list) list.push(row);
    else answersBy.set(a.announcement_id, [row]);
  }

  return {
    requests: rows.map((r) => ({
      id: r.id,
      question: r.title,
      note: r.body,
      placements: r.placements,
      starts_at: r.starts_at,
      ends_at: r.ends_at,
      created_at: r.created_at,
      recipients: recipients.get(r.id) ?? [],
      answers: answersBy.get(r.id) ?? [],
    })),
    now,
    error: null,
  };
}
