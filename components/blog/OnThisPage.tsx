import { headingId } from '@/lib/blog/faq';

export function OnThisPage({ title, headings }: { title: string; headings: string[] }) {
  return (
    <nav
      aria-label={title}
      className="my-6 rounded-lg border border-black/10 px-5 py-4 dark:border-white/10"
    >
      <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-zinc-600 dark:text-zinc-400">
        {title}
      </div>
      <ul className="mt-3 gap-x-8 text-sm leading-snug sm:columns-2">
        {headings.map((heading) => (
          <li key={heading} className="mb-2 break-inside-avoid">
            <a
              href={`#${headingId(heading)}`}
              className="text-zinc-700 underline-offset-4 hover:underline dark:text-zinc-300"
            >
              {heading}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
