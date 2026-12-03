// The amber warning triangle beside a nav entry that needs attention (Support,
// Alerts). The caller sets size and colour, since the amber has to change on
// the dark active row. The title is both the tooltip and the accessible name.
export function WarningTriangle({
  title,
  className,
}: {
  title: string;
  className: string;
}) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <title>{title}</title>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}
