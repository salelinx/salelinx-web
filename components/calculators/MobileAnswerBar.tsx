'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { EASE } from './motion';

/**
 * Phones stack the inputs above the answer, so while someone edits the
 * inputs the answer is off screen. This keeps it in a bar at the bottom of
 * the screen whenever the calculator is in view and the answer figure is not
 * fully visible above the bar. Put answerRef on the figure itself. Tapping
 * the bar scrolls to it.
 */
export function useAnswerBar(): {
  panelRef: RefObject<HTMLDivElement | null>;
  answerRef: RefObject<HTMLParagraphElement | null>;
  show: boolean;
} {
  const panelRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLParagraphElement>(null);
  const [answerHidden, setAnswerHidden] = useState(false);
  const [panelInView, setPanelInView] = useState(false);

  useEffect(() => {
    const answer = answerRef.current;
    const panel = panelRef.current;
    if (!answer || !panel) return;
    // The bottom 88px is where the bar sits, so a figure there counts as hidden.
    // A callback can carry several entries after a fast scroll; the last is current.
    const a = new IntersectionObserver((es) => setAnswerHidden(es[es.length - 1].intersectionRatio < 0.98), {
      threshold: [0, 0.98, 1],
      rootMargin: '0px 0px -88px 0px',
    });
    const p = new IntersectionObserver((es) => setPanelInView(es[es.length - 1].isIntersecting), {
      rootMargin: '0px 0px -40% 0px',
    });
    a.observe(answer);
    p.observe(panel);
    return () => {
      a.disconnect();
      p.disconnect();
    };
  }, []);

  return { panelRef, answerRef, show: answerHidden && panelInView };
}

export function MobileAnswerBar({
  show,
  label,
  figure,
  answerRef,
}: {
  show: boolean;
  label: string;
  figure: string;
  answerRef: RefObject<HTMLParagraphElement | null>;
}) {
  return (
    <button
      type="button"
      onClick={() => answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      style={{ transitionTimingFunction: EASE }}
      className={`fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-4 rounded-2xl bg-zinc-950 px-5 py-3.5 text-start text-white shadow-[0_12px_32px_-8px_rgba(0,0,0,0.45)] transition-[transform,opacity] duration-300 motion-reduce:transition-none lg:hidden ${
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[140%] opacity-0'
      }`}
    >
      <span className="truncate text-sm text-zinc-300">{label}</span>
      <span className="shrink-0 text-lg font-semibold tabular-nums">{figure}</span>
    </button>
  );
}
