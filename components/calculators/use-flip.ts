'use client';

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { EASE } from './motion';

const DURATION = 420;

function currentTranslateY(el: HTMLElement): number {
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  try {
    return new DOMMatrixReadOnly(t).m42;
  } catch {
    return 0;
  }
}

// Slides list rows to their new place when the order changes (FLIP: measure
// first, then last, invert the jump with a transform, then play it back).
//
// - Only an order change animates; a row opening below others just reflows.
// - A reorder that lands mid-slide starts from where the row is on screen,
//   not from its old layout slot, so fast typing never makes rows jump.
// - Reorders in the first moments after mount (a shared link's figures being
//   applied) do not animate.
// - Skipped entirely under prefers-reduced-motion.
export function useFlipList(order: readonly string[]) {
  const nodes = useRef(new Map<string, HTMLElement>());
  const tops = useRef(new Map<string, number>());
  const lastOrder = useRef(order.join('|'));
  const mountedAt = useRef(0);

  useEffect(() => {
    mountedAt.current = performance.now();
  }, []);

  useLayoutEffect(() => {
    const key = order.join('|');
    const reordered = key !== lastOrder.current;
    lastOrder.current = key;
    const settled = mountedAt.current > 0 && performance.now() - mountedAt.current > 400;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    nodes.current.forEach((el, id) => {
      const top = el.offsetTop;
      const before = tops.current.get(id);
      tops.current.set(id, top);
      if (!reordered || !settled || reduce || before === undefined) return;
      const from = before + currentTranslateY(el) - top;
      if (Math.abs(from) < 0.5) return;
      el.style.transition = 'none';
      el.style.transform = `translateY(${from}px)`;
      // Paint the inverted position before animating back to the new slot.
      void el.offsetHeight;
      el.style.transition = `transform ${DURATION}ms ${EASE}`;
      el.style.transform = '';
    });
  });

  return useCallback(
    (id: string) => (el: HTMLElement | null) => {
      if (el) nodes.current.set(id, el);
      else nodes.current.delete(id);
    },
    [],
  );
}
