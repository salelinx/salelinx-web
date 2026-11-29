'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

// Motion shared by the calculators. One easing curve everywhere, every
// transition answers something the person did, and all of it is skipped
// under prefers-reduced-motion.

export const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Opens and closes to its content's natural height (grid rows 0fr to 1fr, so
 * no measuring). Closed content is inert: not focusable, not read out.
 */
export function Collapse({ open, id, children }: { open: boolean; id?: string; children: ReactNode }) {
  return (
    <div
      id={id}
      inert={!open}
      className="grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none"
      style={{
        gridTemplateRows: open ? '1fr' : '0fr',
        opacity: open ? 1 : 0,
        transitionTimingFunction: EASE,
      }}
    >
      {/* The 4px of padding, cancelled by the margin, keeps focus rings at the
          edges from being clipped by overflow-hidden. */}
      <div className="-m-1 min-h-0 overflow-hidden p-1">{children}</div>
    </div>
  );
}

/**
 * One slice of a stacked bar. Always mounted, so a slice that appears grows
 * from nothing instead of popping in; the 2px gap is drawn inside its end.
 */
export function BarSeg({
  width,
  style,
  dashed = false,
}: {
  width: number;
  style?: CSSProperties;
  dashed?: boolean;
}) {
  return (
    <span
      className="relative block h-full shrink-0 transition-[width] duration-500 motion-reduce:transition-none"
      style={{ width: `${Math.max(0, width)}%`, transitionTimingFunction: EASE }}
    >
      <span
        className={`absolute inset-y-0 start-0 end-[2px] rounded-[3px] ${dashed ? 'border border-dashed border-zinc-400' : ''}`}
        style={dashed ? undefined : style}
      />
    </span>
  );
}

/**
 * Eases a displayed number towards its target (about a third of a second).
 * The first render returns the target itself, so the server HTML matches.
 */
export function useTween(target: number, duration = 320): number {
  const [value, setValue] = useState(target);
  const shown = useRef(target);

  useEffect(() => {
    const from = shown.current;
    let raf = 0;
    if (from === target || reducedMotion()) {
      raf = requestAnimationFrame(() => {
        shown.current = target;
        setValue(target);
      });
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      const next = t === 1 ? target : from + (target - from) * eased;
      shown.current = next;
      setValue(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

/** Steps the hero figure down a size as it gets longer, so it never overflows. */
export function heroSize(text: string): string {
  if (text.length <= 9) return 'text-[3.25rem] sm:text-[4rem]';
  if (text.length <= 12) return 'text-[2.6rem] sm:text-[3.5rem]';
  return 'text-[2.1rem] sm:text-[3rem]';
}
