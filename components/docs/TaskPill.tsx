import { Link } from '@/i18n/navigation';

export type TaskPillProps = {
  label: string;
  href: string;
};

export function TaskPill({ label, href }: TaskPillProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-full bg-cream px-4 py-1.5 text-sm text-ink/80 transition hover:bg-ink hover:text-white"
    >
      {label}
    </Link>
  );
}
