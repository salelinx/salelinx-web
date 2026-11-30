import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  REVIEW_COMMENT_MAX,
  REVIEW_DEFAULT_NOTE,
  REVIEW_DEFAULT_QUESTION,
  REVIEW_ERROR_MESSAGE,
  REVIEW_PLACEMENTS,
  formatAverage,
  reviewAnswersCsv,
  reviewRequestRpcData,
  summarizeRatings,
  unanswered,
  validateReviewRequest,
  type ReviewAnswer,
  type ReviewRequestInput,
} from '../lib/reviews/types';
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_LOCALES,
  ANNOUNCEMENT_TITLE_MAX,
  charCount,
} from '../lib/announcements/types';

const migration = (name: string) =>
  readFileSync(path.resolve(__dirname, `../supabase/migrations/${name}`), 'utf8');
const REVIEWS = migration('070_review_requests.sql');
const LOGIN = migration('065_announcement_login_place.sql');

const NOW = Date.parse('2026-11-30T12:00:00Z');

function input(over: Partial<ReviewRequestInput> = {}): ReviewRequestInput {
  return {
    question: { ...REVIEW_DEFAULT_QUESTION },
    note: { ...REVIEW_DEFAULT_NOTE },
    placements: ['popup'],
    ends_at: '2026-12-14T12:00:00Z',
    recipients: ['seller@example.com'],
    ...over,
  };
}

function answer(over: Partial<ReviewAnswer> = {}): ReviewAnswer {
  return {
    announcement_id: 'r1',
    user_id: 'u1',
    email: 'seller@example.com',
    rating: 5,
    comment: null,
    version: '1.3.1',
    locale: 'en',
    created_at: '2026-11-30T12:00:00Z',
    ...over,
  };
}

describe('summarizeRatings', () => {
  it('counts each star and averages', () => {
    const s = summarizeRatings([5, 4, 4, 1]);
    expect(s.count).toBe(4);
    expect(s.average).toBe(3.5);
    expect(s.distribution).toEqual([1, 0, 0, 2, 1]);
  });

  it('has no average with no answers', () => {
    expect(summarizeRatings([])).toEqual({ count: 0, average: null, distribution: [0, 0, 0, 0, 0] });
    expect(formatAverage(null)).toBe('-');
    expect(formatAverage(4.25)).toBe('4.3');
  });

  it('ignores anything that is not a whole star from 1 to 5', () => {
    expect(summarizeRatings([0, 6, 2.5, 3]).distribution).toEqual([0, 0, 1, 0, 0]);
  });
});

describe('unanswered', () => {
  it('lists recipients with no answer, without regard to case', () => {
    expect(
      unanswered({
        recipients: ['a@x.com', 'B@x.com', 'c@x.com'],
        answers: [answer({ email: 'b@X.com' }), answer({ email: null, user_id: 'gone' })],
      }),
    ).toEqual(['a@x.com', 'c@x.com']);
  });
});

describe('validateReviewRequest', () => {
  it('accepts the defaults with one person and an end in the future', () => {
    expect(validateReviewRequest(input(), NOW)).toBeNull();
  });

  it('needs an English question and note within the caps', () => {
    expect(validateReviewRequest(input({ question: { fr: 'Note ?' } }), NOW)).toBe('invalid_title');
    expect(
      validateReviewRequest(input({ question: { en: 'x'.repeat(ANNOUNCEMENT_TITLE_MAX + 1) } }), NOW),
    ).toBe('invalid_title');
    expect(validateReviewRequest(input({ note: { en: '  ' } }), NOW)).toBe('invalid_body');
  });

  it('needs a place, an end in the future and someone to send to', () => {
    expect(validateReviewRequest(input({ placements: [] }), NOW)).toBe('invalid_placements');
    expect(
      validateReviewRequest(input({ placements: ['launcher' as never] }), NOW),
    ).toBe('invalid_placements');
    expect(validateReviewRequest(input({ ends_at: null }), NOW)).toBe('missing_end');
    expect(validateReviewRequest(input({ ends_at: '2026-11-30T11:00:00Z' }), NOW)).toBe(
      'invalid_schedule',
    );
    expect(validateReviewRequest(input({ recipients: [] }), NOW)).toBe('no_recipients');
    expect(validateReviewRequest(input({ recipients: ['not an email'] }), NOW)).toBe(
      'invalid_recipients',
    );
  });

  it('has a message for every code it can answer', () => {
    for (const code of [
      'invalid_title',
      'invalid_body',
      'invalid_placements',
      'invalid_schedule',
      'missing_end',
      'no_recipients',
      'too_many_recipients',
      'invalid_recipients',
      'unknown_recipients',
      'invalid_kind',
    ]) {
      expect(REVIEW_ERROR_MESSAGE[code], code).toBeTruthy();
    }
  });
});

describe('default copy', () => {
  it('is in all four extension languages and within the caps', () => {
    for (const l of ANNOUNCEMENT_LOCALES) {
      expect(REVIEW_DEFAULT_QUESTION[l], l).toBeTruthy();
      expect(REVIEW_DEFAULT_NOTE[l], l).toBeTruthy();
      expect(charCount(REVIEW_DEFAULT_QUESTION[l]!)).toBeLessThanOrEqual(ANNOUNCEMENT_TITLE_MAX);
      expect(charCount(REVIEW_DEFAULT_NOTE[l]!)).toBeLessThanOrEqual(ANNOUNCEMENT_BODY_MAX);
    }
  });
});

describe('reviewRequestRpcData', () => {
  it('saves a rating request in the shape the RPC requires', () => {
    const data = reviewRequestRpcData(input({ placements: ['banner', 'popup'] }));
    expect(data).toMatchObject({
      kind: 'rating',
      buttons: [],
      image_path: null,
      frequency: 'until_closed',
      signed_in_only: true,
      starts_at: null,
      ends_at: '2026-12-14T12:00:00Z',
    });
    expect([...(data.placements as string[])].sort()).toEqual(['banner', 'popup']);
    expect(data).not.toHaveProperty('recipients');
  });
});

describe('reviewAnswersCsv', () => {
  it('quotes commas, quotes and line breaks, and defuses formulas', () => {
    const csv = reviewAnswersCsv({ question: { en: 'Rate us, please' } }, [
      answer({ comment: 'Great, "fast"\nthanks' }),
      answer({ user_id: 'u2', email: null, rating: 1, comment: '=HYPERLINK("x")', version: null, locale: null }),
    ]);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('question,email,stars,comment,language,version,answered_at');
    expect(lines[1]).toBe(
      '"Rate us, please",seller@example.com,5,"Great, ""fast""\nthanks",en,1.3.1,2026-11-30T12:00:00Z',
    );
    expect(lines[2]).toBe(`"Rate us, please",u2,1,"'=HYPERLINK(""x"")",,,2026-11-30T12:00:00Z`);
  });
});

describe('migration 070', () => {
  const saveFn = (sql: string) =>
    /CREATE OR REPLACE FUNCTION public\.admin_save_announcement\([\s\S]*?\n\$\$;/.exec(sql)![0];

  it("only adds to 065's admin_save_announcement", () => {
    // Every line of 065's function is still there, in order: 070 adds the
    // kind checks and changes nothing else.
    const added = saveFn(REVIEWS).split('\n');
    let i = 0;
    for (const line of saveFn(LOGIN).split('\n')) {
      const original = line
        .replace('      id, priority, theme,', '      id, kind, priority, theme,')
        .replace('      v_id, v_priority, v_theme,', '      v_id, v_kind, v_priority, v_theme,');
      while (i < added.length && added[i] !== original) i += 1;
      expect(i, `missing from 070: ${line}`).toBeLessThan(added.length);
      i += 1;
    }
  });

  it('matches the console on places and the comment cap', () => {
    const list = [...REVIEW_PLACEMENTS].sort().map((p) => `'${p}'`).join(', ');
    expect(REVIEWS).toContain(`v_placements <@ ARRAY[${list}]`);
    expect(REVIEWS).toContain(`left(v_comment, ${REVIEW_COMMENT_MAX})`);
    expect(REVIEWS).toContain(`char_length(comment) BETWEEN 1 AND ${REVIEW_COMMENT_MAX}`);
  });

  it('keeps rating requests from extensions that cannot draw them', () => {
    expect(REVIEWS).toContain("p_kinds TEXT[] DEFAULT ARRAY['message']::TEXT[]");
    expect(REVIEWS).toContain('GRANT EXECUTE ON FUNCTION public.active_announcements(TEXT[]) TO anon, authenticated;');
  });

  it('lets only signed-in users answer and only admins read', () => {
    expect(REVIEWS).toMatch(/REVOKE ALL ON FUNCTION public\.submit_review\([^)]*\)\s+FROM PUBLIC, anon;/);
    expect(REVIEWS).toContain('REVOKE ALL ON TABLE public.review_responses FROM PUBLIC, anon, authenticated;');
    expect(REVIEWS).toMatch(/"review_responses admin read"[\s\S]*?USING \(public\.is_admin\(\)\)/);
    expect(REVIEWS).toContain('REFERENCES auth.users(id) ON DELETE CASCADE');
  });
});
