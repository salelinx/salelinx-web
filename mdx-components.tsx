import type { MDXComponents } from 'mdx/types';
import { Callout } from '@/components/docs/mdx/Callout';
import { Figure } from '@/components/docs/mdx/Figure';
import { VideoEmbed } from '@/components/docs/mdx/VideoEmbed';
import { InstallPinCallout } from '@/components/docs/mdx/InstallPinCallout';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { AppStoreButton, GooglePlayButton } from '@/components/AppButtons';
import { CompareTable } from '@/components/blog/CompareTable';
import { SaleLinxHelps } from '@/components/blog/SaleLinxHelps';
import { headingId } from '@/lib/blog/faq';

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h1: ({ children }) => (
      <h1 className="mt-2 mb-6 text-4xl font-[650] leading-[1.06] tracking-[-0.03em] rtl:tracking-normal sm:text-5xl">
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2
        id={typeof children === 'string' ? headingId(children) : undefined}
        className="mt-12 mb-4 scroll-mt-24 text-2xl font-[650] leading-tight tracking-[-0.025em] rtl:tracking-normal sm:text-3xl"
      >
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="mt-8 mb-3 text-lg font-[650] tracking-[-0.015em] rtl:tracking-normal">
        {children}
      </h3>
    ),
    p: ({ children }) => (
      <p className="my-4 leading-relaxed text-ink/80">
        {children}
      </p>
    ),
    ul: ({ children }) => (
      <ul className="my-4 list-disc space-y-1.5 pl-6 text-ink/80">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="my-4 list-decimal space-y-1.5 pl-6 text-ink/80">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    a: ({ href, children }) => (
      <a
        href={href}
        className="underline underline-offset-4 hover:text-ink"
      >
        {children}
      </a>
    ),
    code: ({ children }) => (
      <code className="rounded bg-ink/5 px-1.5 py-0.5 font-mono text-[0.85em]">
        {children}
      </code>
    ),
    pre: ({ children }) => (
      <pre className="my-4 overflow-x-auto rounded-2xl bg-cream p-5 font-mono text-sm">
        {children}
      </pre>
    ),
    hr: () => (
      <hr className="my-10 border-t border-ink/10" />
    ),
    blockquote: ({ children }) => (
      <blockquote className="my-4 border-l-2 border-ink/20 pl-4 text-muted italic">
        {children}
      </blockquote>
    ),
    Callout,
    Figure,
    VideoEmbed,
    InstallPinCallout,
    InstallExtensionButton,
    AppStoreButton,
    GooglePlayButton,
    CompareTable,
    SaleLinxHelps,
    ...components,
  };
}
