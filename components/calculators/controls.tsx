'use client';

import { useId, useState, type ReactNode } from 'react';
import { parseMoney } from '@/lib/calculators/money';
import { EASE } from './motion';

// Form controls shared by the fee and tax calculators. Native inputs under
// the styling, so keyboard and screen-reader behaviour comes for free.

function formatField(value: number, whole: boolean): string {
  return value.toLocaleString('en-GB', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
}

export function NumberField({
  label,
  hint,
  value,
  onChange,
  prefix = '£',
  suffix,
  whole = false,
  size = 'md',
  max,
}: {
  label: string;
  hint?: ReactNode;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  whole?: boolean;
  size?: 'md' | 'lg';
  max?: number;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  // While focused the field shows exactly what was typed; otherwise the
  // formatted value. No effect needed to keep the two in step.
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? formatField(value, whole);

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-zinc-900">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="mt-0.5 text-[0.8125rem] leading-snug text-zinc-500">
          {hint}
        </p>
      ) : null}
      <div
        className="mt-2 flex cursor-text items-baseline rounded-xl border border-zinc-200 bg-white px-3.5 transition-colors focus-within:border-zinc-900 focus-within:ring-4 focus-within:ring-zinc-900/[0.06] hover:border-zinc-300"
        onPointerDown={(e) => {
          // A tap on the box's own padding (the £ sign, the edges) still lands in the field.
          if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === 'SPAN') {
            e.preventDefault();
            (e.currentTarget.querySelector('input') as HTMLInputElement | null)?.focus();
          }
        }}
      >
        {prefix ? (
          <span aria-hidden className={`me-1 text-zinc-400 ${size === 'lg' ? 'text-2xl' : 'text-base'}`}>
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          type="text"
          inputMode={whole ? 'numeric' : 'decimal'}
          autoComplete="off"
          spellCheck={false}
          aria-describedby={hint ? hintId : undefined}
          value={shown}
          onFocus={(e) => {
            setDraft(value === 0 ? '' : String(value));
            const el = e.currentTarget;
            requestAnimationFrame(() => el.select());
          }}
          onChange={(e) => {
            // Whole-number fields drop anything from a decimal point on ("1000.4"
            // is 1000, never 10004), so what is shown after blur is what was used.
            const raw = whole ? e.target.value.split('.')[0] : e.target.value;
            const next = raw.replace(/[^\d.,£%\s]/g, '');
            setDraft(next);
            // In a whole-number field a comma can only separate thousands.
            const typed = next.replace(/%/g, '');
            const n = parseMoney(whole ? typed.replace(/,/g, '') : typed);
            onChange(max === undefined ? n : Math.min(n, max));
          }}
          onBlur={() => setDraft(null)}
          className={`w-full min-w-0 bg-transparent font-medium tabular-nums text-zinc-950 outline-none placeholder:text-zinc-300 ${
            size === 'lg' ? 'py-3 text-2xl tracking-tight' : 'py-2.5 text-base'
          }`}
          placeholder="0"
        />
        {suffix ? <span aria-hidden className="ms-1 text-zinc-400">{suffix}</span> : null}
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  legend,
  hint,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  hint?: ReactNode;
  name: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  const hintId = useId();
  const n = options.length;
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  return (
    <fieldset aria-describedby={hint ? hintId : undefined}>
      <legend className="text-sm font-medium text-zinc-900">{legend}</legend>
      {hint ? (
        <p id={hintId} className="mt-0.5 text-[0.8125rem] leading-snug text-zinc-500">
          {hint}
        </p>
      ) : null}
      <div
        className="relative mt-2 grid rounded-xl bg-zinc-100 p-1 [--seg-dir:1] rtl:[--seg-dir:-1]"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {/* The white thumb slides to the chosen option. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-1 start-1 rounded-[0.55rem] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.04)] transition-transform duration-300 motion-reduce:transition-none"
          style={{
            width: `calc((100% - 0.5rem) / ${n})`,
            transform: `translateX(calc(${index * 100}% * var(--seg-dir)))`,
            transitionTimingFunction: EASE,
          }}
        />
        {options.map((o) => (
          <label key={o.value} className="relative">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span className="flex h-full cursor-pointer items-center justify-center rounded-[0.55rem] px-2 py-2 text-center text-[0.8125rem] font-medium leading-tight text-zinc-500 transition-colors duration-200 select-none hover:text-zinc-900 peer-checked:text-zinc-950 peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-900">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="block cursor-pointer text-sm font-medium text-zinc-900">
          {label}
        </label>
        {hint ? (
          <p id={hintId} className="mt-0.5 text-[0.8125rem] leading-snug text-zinc-500">
            {hint}
          </p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={hint ? hintId : undefined}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 ${
          checked ? 'bg-zinc-950' : 'bg-zinc-200 hover:bg-zinc-300'
        }`}
      >
        <span
          aria-hidden
          className={`inline-block h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-transform duration-300 motion-reduce:transition-none ${
            checked ? 'translate-x-[1.125rem] rtl:-translate-x-[1.125rem]' : 'translate-x-0.5 rtl:-translate-x-0.5'
          }`}
          style={{ transitionTimingFunction: EASE }}
        />
      </button>
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-zinc-900">
        {label}
      </label>
      <div className="relative mt-2">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          className="w-full appearance-none rounded-xl border border-zinc-200 bg-white py-2.5 ps-3.5 pe-10 text-[0.9375rem] text-zinc-950 outline-none transition-colors hover:border-zinc-300 focus:border-zinc-900 focus:ring-4 focus:ring-zinc-900/[0.06]"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

/** Diagonal hatching: the tool's mark for money that belongs to someone else. */
export function hatch(color: string, strength = 55): React.CSSProperties {
  return {
    backgroundColor: `color-mix(in srgb, ${color} 10%, white)`,
    backgroundImage: `repeating-linear-gradient(-45deg, color-mix(in srgb, ${color} ${strength}%, transparent) 0 1.5px, transparent 1.5px 5px)`,
    boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 35%, transparent)`,
  };
}
