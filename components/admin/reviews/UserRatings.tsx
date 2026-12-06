"use client";

// The Ratings part of the user drawer: every rating this user gave in answer
// to a rating request (review_responses, migration 070_review_requests.sql),
// newest first, with the question it answered. Read with the admin's own
// session through the table's is_admin() policy, in its own small query so
// the drawer's admin_user_detail() bundle stays as it is. A failure here says
// so in this part only.

import { useEffect, useState } from "react";
import Link from "next/link";
import { createBrowserClient } from "@/lib/supabase/client";
import { LocalTime } from "@/components/admin/social/LocalTime";
import { Stars } from "./Stars";

type Rating = {
  announcement_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  announcements: { title: { en?: string } | null } | null;
};

export function UserRatings({ userId }: { userId: string }) {
  const [ratings, setRatings] = useState<Rating[] | null>(null);
  const [failed, setFailed] = useState(false);

  // The drawer remounts per user (its parent keys it on the user id), so the
  // initial state is already right and the effect only sets state when the
  // query answers.
  useEffect(() => {
    let cancelled = false;
    createBrowserClient()
      .from("review_responses")
      .select("announcement_id, rating, comment, created_at, announcements(title)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setFailed(true);
        else setRatings((data ?? []) as unknown as Rating[]);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (failed) return <p className="text-sm text-zinc-500">Could not load ratings.</p>;
  if (ratings === null) return <p className="text-sm text-zinc-500">Loading...</p>;
  if (ratings.length === 0) return <p className="text-sm text-zinc-500">No ratings.</p>;

  return (
    <ul className="space-y-3">
      {ratings.map((r) => (
        <li key={r.announcement_id} className="text-sm">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="sr-only">{r.rating} out of 5</span>
            <Stars value={r.rating} size={13} />
            <span className="text-xs text-zinc-500">
              <LocalTime iso={r.created_at} />
            </span>
          </div>
          {r.announcements?.title?.en && (
            <p className="mt-0.5 text-xs text-zinc-500">{r.announcements.title.en}</p>
          )}
          {r.comment && (
            <p className="mt-1 whitespace-pre-line break-words text-zinc-800">{r.comment}</p>
          )}
        </li>
      ))}
      <li>
        <Link
          href="/admin/reviews"
          className="text-xs text-zinc-900 underline underline-offset-2 hover:text-zinc-600"
        >
          Open Reviews
        </Link>
      </li>
    </ul>
  );
}
