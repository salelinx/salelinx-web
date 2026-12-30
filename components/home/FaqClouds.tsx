// top is % of the FAQ column, gap how far outside it the bubble sits, delay the float offset in seconds.
const BUBBLES = [
  { right: false, top: 7, gap: 0.3, size: 96, tone: 'fill-depop', dots: false, tilt: -8, delay: 0 },
  { right: false, top: 42, gap: 0.08, size: 64, tone: 'fill-ebay', dots: true, tilt: 6, delay: -3.2 },
  { right: false, top: 72, gap: 0.34, size: 78, tone: 'fill-vinted', dots: false, tilt: -5, delay: -5.1 },
  { right: true, top: 3, gap: 0.1, size: 68, tone: 'fill-ebay', dots: false, tilt: 7, delay: -1.6 },
  { right: true, top: 34, gap: 0.32, size: 100, tone: 'fill-vinted', dots: true, tilt: -6, delay: -4.4 },
  { right: true, top: 76, gap: 0.12, size: 72, tone: 'fill-depop', dots: false, tilt: 5, delay: -2.5 },
];

export function FaqClouds() {
  return BUBBLES.map((b, i) => {
    const ink = b.tone === 'fill-ebay' ? 'fill-ink' : 'fill-white';
    return (
      <span
        key={i}
        aria-hidden
        className="faq-bubble pointer-events-none absolute hidden lg:block"
        style={{
          top: `${b.top}%`,
          [b.right ? 'left' : 'right']: `calc(100% + (100vw - 60rem) * ${b.gap})`,
          rotate: `${b.tilt}deg`,
          animationDelay: `${b.delay}s`,
        }}
      >
        <svg viewBox="0 0 64 58" width={b.size} height={(b.size * 58) / 64}>
          <path
            d="M17 1h30a16 16 0 0 1 16 16v12a16 16 0 0 1-16 16H30c-4 6-9 10-16 12 2-4 3-8 3-12A16 16 0 0 1 1 29V17A16 16 0 0 1 17 1z"
            transform={b.right ? 'translate(64 0) scale(-1 1)' : undefined}
            className={b.tone}
          />
          {b.dots ? (
            [22, 32, 42].map((cx, n) => (
              <circle key={cx} cx={cx} cy="23" r="3.5" className={`faq-dot ${ink}`} style={{ animationDelay: `${n * 0.2}s` }} />
            ))
          ) : (
            <text x="32" y="24.5" textAnchor="middle" dominantBaseline="middle" fontSize="27" fontWeight="700" className={ink}>
              ?
            </text>
          )}
        </svg>
      </span>
    );
  });
}
