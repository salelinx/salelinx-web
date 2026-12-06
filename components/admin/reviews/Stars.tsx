"use client";

// Five stars for a rating out of five, in the console's amber (mirrored for
// the dark console in app/admin/admin.css). Its own file so the user drawer
// can draw them without pulling in the whole Reviews page.

const STAR_PATH =
  "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

// Five stars, filled to `value` (fractions fill part of a star). Decorative:
// the number beside them, or an sr-only line, says the same thing.
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-px">
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <svg viewBox="0 0 24 24" width={size} height={size} className="absolute inset-0 text-zinc-300">
              <path d={STAR_PATH} fill="currentColor" />
            </svg>
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <svg viewBox="0 0 24 24" width={size} height={size} className="text-amber-400">
                <path d={STAR_PATH} fill="currentColor" />
              </svg>
            </span>
          </span>
        );
      })}
    </span>
  );
}
