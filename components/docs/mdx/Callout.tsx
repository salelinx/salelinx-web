import type { ReactNode } from 'react';

type Variant = 'info' | 'warn' | 'tip';

const STYLES: Record<Variant, string> = {
  info: 'border-transparent bg-cream',
  warn: 'border-amber-500/30 bg-amber-500/[0.08]',
  tip: 'border-emerald-500/30 bg-emerald-500/[0.08]',
};

const LABELS: Record<Variant, string> = {
  info: 'Note',
  warn: 'Heads up',
  tip: 'Tip',
};

export function Callout({
  variant = 'info',
  title,
  children,
}: {
  variant?: Variant;
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className={`my-6 rounded-2xl border px-5 py-4 ${STYLES[variant]}`}>
      <div className="text-sm font-[650]">
        {title ?? LABELS[variant]}
      </div>
      <div className="mt-2 text-sm leading-relaxed text-ink/80 [&>p]:my-2">
        {children}
      </div>
    </div>
  );
}
