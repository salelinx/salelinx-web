import Link from "next/link";

const VIEWS = [
  { key: "pages", label: "Pages" },
  { key: "searches", label: "Searches" },
  { key: "index", label: "Request today" },
] as const;

export type SearchView = (typeof VIEWS)[number]["key"];

export function SearchTabs({ view, days }: { view: SearchView; days: number }) {
  return (
    <div className="flex overflow-hidden rounded-md border border-[var(--admin-border)] text-xs">
      {VIEWS.map((v) => (
        <Link
          key={v.key}
          href={`/admin/search?view=${v.key}&days=${days}`}
          className={
            "px-2.5 py-1.5 " +
            (v.key === view
              ? "bg-zinc-900 text-white"
              : "bg-white text-zinc-600 hover:bg-zinc-50")
          }
        >
          {v.label}
        </Link>
      ))}
    </div>
  );
}
