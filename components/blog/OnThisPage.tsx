import { headingId } from '@/lib/blog/faq';

export function OnThisPage({ title, headings }: { title: string; headings: string[] }) {
  return (
    <nav
      aria-label={title}
      className="my-6 rounded-2xl bg-cream px-5 py-4"
    >
      <div className="text-sm font-[650]">
        {title}
      </div>
      <ul className="mt-3 gap-x-8 text-sm leading-snug sm:columns-2">
        {headings.map((heading) => (
          <li key={heading} className="mb-2 break-inside-avoid">
            <a
              href={`#${headingId(heading)}`}
              className="text-ink/80 underline-offset-4 hover:underline"
            >
              {heading}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
