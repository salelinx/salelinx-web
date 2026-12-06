// Rating requests (/admin/reviews, migration 070_review_requests.sql): ask
// specific users to rate SaleLinx out of five, with an optional comment, in
// their extension. A request is an announcement of kind 'rating', so it is
// saved through admin_save_announcement and shares the announcements' copy
// rules (lib/announcements/types.ts); the answers are review_responses rows,
// written by the extension through submit_review(). Internal only: nothing
// here is ever shown on the public site.

import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_ERROR_MESSAGE,
  ANNOUNCEMENT_LOCALES,
  ANNOUNCEMENT_RECIPIENTS_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  cleanText,
  emailLooksOk,
  type AnnouncementText,
  type AnnouncementTextInput,
} from '@/lib/announcements/types';

// Where a request can show: the places in the panel where the extension draws
// stars. The RPC refuses any other.
export const REVIEW_PLACEMENTS = ['popup', 'banner'] as const;
export type ReviewPlacement = (typeof REVIEW_PLACEMENTS)[number];

export const REVIEW_PLACEMENT_LABEL: Record<ReviewPlacement, string> = {
  popup: 'Popup',
  banner: 'Banner',
};

export const REVIEW_PLACEMENT_HINT: Record<ReviewPlacement, string> = {
  popup: 'Over the panel when they open it. Hard to miss.',
  banner: 'At the top of the panel, on every tab. Quieter.',
};

// The extension caps the comment box at this, and submit_review() cuts to it.
export const REVIEW_COMMENT_MAX = 500;

// How long a new request stays open unless the admin picks another end.
export const REVIEW_DEFAULT_DAYS = 14;

// The newest requests the page lists. Older ones stay in the table (and in
// the user drawer) until their answers are pruned at 24 months.
export const REVIEW_REQUESTS_SHOWN = 100;

// The starting copy for a new request, in the extension's four languages and
// its own tone (French vous, German du, Spanish tú).
export const REVIEW_DEFAULT_QUESTION: AnnouncementText = {
  en: 'How would you rate SaleLinx?',
  fr: 'Quelle note donneriez-vous à SaleLinx ?',
  es: '¿Qué puntuación le darías a SaleLinx?',
  de: 'Wie würdest du SaleLinx bewerten?',
};

// Short, because the extension adds "Only the SaleLinx team reads this" under
// the comment box itself.
export const REVIEW_DEFAULT_NOTE: AnnouncementText = {
  en: 'It takes a few seconds, and it helps us decide what to improve next.',
  fr: 'Cela prend quelques secondes et nous aide à décider quoi améliorer ensuite.',
  es: 'Solo te llevará unos segundos y nos ayuda a decidir qué mejorar.',
  de: 'Das dauert nur ein paar Sekunden und hilft uns zu entscheiden, was wir als Nächstes verbessern.',
};

// One answer, with the email of the person who gave it (null when the lookup
// found none).
export type ReviewAnswer = {
  announcement_id: string;
  user_id: string;
  email: string | null;
  rating: number;
  comment: string | null;
  version: string | null;
  locale: string | null;
  created_at: string;
};

// One request as the page lists it.
export type ReviewRequestRow = {
  id: string;
  question: AnnouncementText;
  note: AnnouncementText;
  placements: string[];
  starts_at: string;
  ends_at: string | null;
  created_at: string;
  // Emails of everyone it was sent to (accounts deleted since drop out).
  recipients: string[];
  // Newest first.
  answers: ReviewAnswer[];
};

// What the form sends to the server action.
export type ReviewRequestInput = {
  question: AnnouncementTextInput;
  note: AnnouncementTextInput;
  placements: ReviewPlacement[];
  // ISO; must be in the future.
  ends_at: string | null;
  recipients: string[];
};

export type ReviewSummary = {
  count: number;
  // Null with no answers.
  average: number | null;
  // Index 0 is one star, index 4 is five.
  distribution: [number, number, number, number, number];
};

export function summarizeRatings(ratings: readonly number[]): ReviewSummary {
  const distribution: ReviewSummary['distribution'] = [0, 0, 0, 0, 0];
  let total = 0;
  let count = 0;
  for (const r of ratings) {
    if (!Number.isInteger(r) || r < 1 || r > 5) continue;
    distribution[r - 1] += 1;
    total += r;
    count += 1;
  }
  return { count, average: count ? total / count : null, distribution };
}

// "4.3", or a dash with no answers.
export function formatAverage(average: number | null): string {
  return average === null ? '-' : average.toFixed(1);
}

// The recipients who have not answered, by email, without regard to case.
export function unanswered(request: Pick<ReviewRequestRow, 'recipients' | 'answers'>): string[] {
  const answered = new Set(
    request.answers.map((a) => a.email?.toLowerCase()).filter((e): e is string => !!e),
  );
  return request.recipients.filter((e) => !answered.has(e.toLowerCase()));
}

export type ReviewErrorCode =
  | 'invalid_title'
  | 'invalid_body'
  | 'invalid_placements'
  | 'invalid_schedule'
  | 'missing_end'
  | 'no_recipients'
  | 'too_many_recipients'
  | 'invalid_recipients';

// The form's own check, in the order the RPC checks, so it reports the same
// first problem the server would. Null when it is fine to send.
export function validateReviewRequest(
  input: ReviewRequestInput,
  now: number,
): ReviewErrorCode | null {
  const question = cleanText(input.question, ANNOUNCEMENT_TITLE_MAX);
  if (!question?.en) return 'invalid_title';
  const note = cleanText(input.note, ANNOUNCEMENT_BODY_MAX);
  if (!note?.en) return 'invalid_body';
  if (
    input.placements.length === 0 ||
    !input.placements.every((p) => (REVIEW_PLACEMENTS as readonly string[]).includes(p))
  ) {
    return 'invalid_placements';
  }
  if (!input.ends_at) return 'missing_end';
  const ends = Date.parse(input.ends_at);
  if (Number.isNaN(ends) || ends <= now) return 'invalid_schedule';
  if (input.recipients.length === 0) return 'no_recipients';
  if (input.recipients.length > ANNOUNCEMENT_RECIPIENTS_MAX) return 'too_many_recipients';
  if (!input.recipients.every(emailLooksOk)) return 'invalid_recipients';
  return null;
}

// p_data for admin_save_announcement: a rating request starting now, in the
// shape the RPC requires of one (no buttons or image, signed in only, a close
// button), with a star on the amber theme so it reads as a question rather
// than a notice.
export function reviewRequestRpcData(input: ReviewRequestInput): Record<string, unknown> {
  return {
    kind: 'rating',
    priority: 'normal',
    theme: 'amber',
    icon: 'star',
    emoji: null,
    title: input.question,
    body: input.note,
    image_path: null,
    buttons: [],
    placements: REVIEW_PLACEMENTS.filter((p) => input.placements.includes(p)),
    frequency: 'until_closed',
    audience_tiers: [],
    audience_platforms: [],
    audience_locales: [],
    audience_tabs: [],
    min_version: null,
    max_version: null,
    signed_in_only: true,
    starts_at: null,
    ends_at: input.ends_at,
  };
}

// Every code the RPC or the form can answer, worded for the admin.
export const REVIEW_ERROR_MESSAGE: Record<string, string> = {
  ...ANNOUNCEMENT_ERROR_MESSAGE,
  invalid_title: `The question needs English, and at most ${ANNOUNCEMENT_TITLE_MAX} characters in each language.`,
  invalid_body: `The note needs English, and at most ${ANNOUNCEMENT_BODY_MAX} characters in each language.`,
  invalid_placements: 'Pick the popup, the banner or both.',
  invalid_schedule: 'The end must be in the future.',
  missing_end: 'Pick when the request closes.',
  no_recipients: 'Add at least one person to send it to.',
  invalid_kind: 'This request could not be saved as a rating request.',
  not_found: 'This request no longer exists.',
};

export function reviewErrorText(code: string | undefined): string {
  if (!code) return 'Something went wrong.';
  if (code === 'not authorized') {
    return 'This session is not allowed to send requests. Sign in again with your authenticator code.';
  }
  return REVIEW_ERROR_MESSAGE[code] ?? code;
}

// The language an answer came in, for the table.
export function reviewLocaleLabel(locale: string | null): string {
  if (!locale) return '-';
  return (ANNOUNCEMENT_LOCALES as readonly string[]).includes(locale)
    ? locale.toUpperCase()
    : locale;
}

function csvCell(value: string | number | null): string {
  if (value === null) return '';
  const text = String(value);
  // A leading =, +, - or @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

// The answers to one request as CSV, for a spreadsheet. Holds emails and
// comments, so it is for the team only, like the page.
export function reviewAnswersCsv(
  request: Pick<ReviewRequestRow, 'question'>,
  answers: readonly ReviewAnswer[],
): string {
  const header = ['question', 'email', 'stars', 'comment', 'language', 'version', 'answered_at'];
  const lines = answers.map((a) =>
    [
      request.question.en,
      a.email ?? a.user_id,
      a.rating,
      a.comment,
      a.locale,
      a.version,
      a.created_at,
    ]
      .map(csvCell)
      .join(','),
  );
  return [header.join(','), ...lines].join('\r\n') + '\r\n';
}
