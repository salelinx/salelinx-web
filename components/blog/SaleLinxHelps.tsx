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
      className="my-12 rounded-3xl bg-cream p-6 sm:rounded-[30px] sm:p-8"
    >
      <h2
        id="salelinx-helps"
        className="flex items-center gap-3 text-2xl font-[650] leading-tight tracking-[-0.025em] rtl:tracking-normal sm:text-3xl"
      >
        <Image src="/salelinx-logo.png" alt="" width={21} height={28} className="h-8 w-auto" />
        {c.title}
      </h2>
      <Image
        src={`/blog/panel/${shot}.webp`}
        alt={c.shots[shot]}
        // Fixed 600 so crawlers get the 1200px 2x file (under 100KB), not the 3840px original.
        width={600}
        height={338}
        className="mt-6 aspect-[4/3] w-full rounded-2xl object-cover object-[100%_0] sm:aspect-video"
      />
      {children}
      <Link
        href="/pricing"
        className="mt-2 inline-flex h-12 items-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
      >
        {c.button}
      </Link>
    </section>
  );
}
