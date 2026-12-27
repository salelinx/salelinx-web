"use client";

import { useState, useTransition } from "react";
import { setIndexRequested } from "@/app/admin/search/actions";

export type IndexRow = {
  url: string;
  path: string;
  title?: string;
  state: string;
  link: string;
  requested: boolean;
};

const BUTTON =
  "whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-medium ";
const LINK = BUTTON + "border-[var(--admin-border)] bg-white hover:bg-zinc-50";

export function AdminIndexList({
  today,
  leftOut,
}: {
  today: { property: string; rows: IndexRow[] }[];
  leftOut: IndexRow[];
}) {
  const all = today.flatMap((group) => group.rows);
  const [requested, setRequested] = useState(
    () => new Set(all.filter((r) => r.requested).map((r) => r.url)),
  );
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function toggle(url: string) {
    startTransition(async () => {
      const on = !requested.has(url);
      const result = await setIndexRequested(url, on);
      setError(result.error);
      if (result.error) return;
      setRequested((prev) => {
        const next = new Set(prev);
        if (on) next.add(url);
        else next.delete(url);
        return next;
      });
    });
  }

  return (
    <>
      <h2 className="px-4 pt-4 text-sm font-semibold">
        Request today
        <span className="ml-2 font-normal text-zinc-500">
          {all.filter((r) => requested.has(r.url)).length} of {all.length} done
        </span>
      </h2>
      <p className="px-4 pb-2 pt-1 text-xs text-zinc-500">
        Copy and open, paste the address into the bar at the top of Search
        Console, press Request indexing, then mark it here. Each section has its
        own daily limit, so if Google says you have hit it, move to the next.
      </p>
      {error && (
        <p role="alert" className="px-4 pb-2 text-xs text-red-700">
          Not saved: {error}
        </p>
      )}
      {today.map(({ property, rows }) => (
        <section
          key={property}
          className="border-t border-[var(--admin-border)]"
        >
          <h3 className="bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-700">
            {property.replace(/^(https:\/\/|sc-domain:)/, "")}
          </h3>
          <ul className="border-t border-[var(--admin-border)]">
            {rows.map((r) => (
              <Row key={r.url} row={r}>
                <a
                  href={`https://search.google.com/search-console?resource_id=${encodeURIComponent(property)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => navigator.clipboard.writeText(r.url)}
                  className={LINK}
                >
                  Copy and open
                </a>
                <button
                  type="button"
                  aria-pressed={requested.has(r.url)}
                  disabled={pending}
                  onClick={() => toggle(r.url)}
                  className={
                    BUTTON +
                    (requested.has(r.url)
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-700")
                  }
                >
                  {requested.has(r.url) ? "Requested" : "Mark as requested"}
                </button>
              </Row>
            ))}
          </ul>
        </section>
      ))}
      {today.length === 0 && (
        <p className="border-t border-[var(--admin-border)] px-4 py-3 text-sm text-zinc-500">
          Nothing to request today.
        </p>
      )}

      {leftOut.length > 0 && (
        <>
          <h2 className="px-4 pt-6 text-sm font-semibold">
            Visited but not added
          </h2>
          <p className="px-4 pb-2 pt-1 text-xs text-zinc-500">
            Google has read these and left them out, so asking again is unlikely
            to help until the page itself changes.
          </p>
          <ul className="border-t border-[var(--admin-border)]">
            {leftOut.map((r) => (
              <Row key={r.url} row={r}>
                <a
                  href={r.link}
                  target="_blank"
                  rel="noreferrer"
                  className={LINK}
                >
                  Open in Search Console
                </a>
              </Row>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Row({ row, children }: { row: IndexRow; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--admin-border)] px-4 py-2 hover:bg-zinc-50">
      <div className="min-w-0 flex-1 basis-60">
        <a
          href={row.url}
          target="_blank"
          rel="noreferrer"
          className="block truncate text-sm text-zinc-800 hover:underline"
        >
          {row.path}
        </a>
        <div className="truncate text-xs text-zinc-500">
          {row.title ? `${row.title}. ` : ""}
          {row.state}
        </div>
      </div>
      {children}
    </li>
  );
}
