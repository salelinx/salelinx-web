import { Link } from '@/i18n/navigation';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { AuthSwitch } from '@/components/AuthSwitch';
import { BLOG_COPY } from '@/lib/blog/copy';
import type { BlogLocale } from '@/lib/blog/types';

// End-of-post call to action. Same split as the /features/[slug] landing
// pages: signed-out readers get the trial, signed-in ones the install button.
export function PostCta({ locale = 'en' }: { locale?: BlogLocale }) {
  const c = BLOG_COPY[locale].cta;
  return (
    <aside className="mt-14 rounded-2xl border border-black/10 bg-black/[0.02] p-6 sm:p-8 dark:border-white/15 dark:bg-white/[0.03]">
      <h2 className="text-2xl font-semibold tracking-tight text-balance">
        {c.title}
      </h2>
      <p className="mt-3 text-zinc-600 dark:text-zinc-400">
        {c.body}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <AuthSwitch
          signedIn={
            <InstallExtensionButton
              label={c.install}
              className="inline-flex items-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
            />
          }
          signedOut={
            <Link
              href="/auth/signup"
              className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
            >
              {c.trial}
            </Link>
          }
        />
        <Link
          href="/pricing"
          className="rounded-full border border-black/10 px-6 py-3 text-sm font-medium dark:border-white/20"
        >
          {c.pricing}
        </Link>
      </div>
    </aside>
  );
}
