import Image from 'next/image';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { BLOG_COPY, type PanelShot } from '@/lib/blog/copy';
import type { BlogLocale } from '@/lib/blog/types';

// The product pitch inside a post. French and German posts pass lang, since
// an MDX component cannot see which content tree it was imported from; an
// English post rendered under /fr/blog/<slug> must still read in English.
export function SaleLinxHelps({
  shot,
  lang = 'en',
  children,
}: {
  shot: PanelShot;
  lang?: BlogLocale;
  children: ReactNode;
}) {
  const c = BLOG_COPY[lang].helps;
  return (
    <section
      aria-labelledby="salelinx-helps"
      className="my-12 rounded-2xl border border-black/10 bg-zinc-50 p-6 sm:p-8 dark:border-white/15 dark:bg-white/[0.03]"
    >
      <h2
        id="salelinx-helps"
        className="flex items-center gap-3 text-2xl font-semibold tracking-tight sm:text-3xl"
      >
        <Image src="/salelinx-logo.png" alt="" width={21} height={28} className="h-8 w-auto dark:invert" />
        {c.title}
      </h2>
      <Image
        src={`/blog/panel/${shot}.webp`}
        alt={c.shots[shot]}
        // Fixed 600 so crawlers get the 1200px 2x file (under 100KB), not the 3840px original.
        width={600}
        height={338}
        className="mt-6 aspect-[4/3] w-full rounded-lg border border-black/10 object-cover object-[100%_0] shadow-xl sm:aspect-video dark:border-white/10"
      />
      {children}
      <Link
        href="/pricing"
        className="mt-2 inline-block rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
      >
        {c.button}
      </Link>
    </section>
  );
}
