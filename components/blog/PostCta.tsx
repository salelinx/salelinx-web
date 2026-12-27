import { Link } from '@/i18n/navigation';
import { InstallExtensionButton } from '@/components/InstallExtensionButton';
import { AuthSwitch } from '@/components/AuthSwitch';
import { BLOG_COPY } from '@/lib/blog/copy';
import type { BlogLocale } from '@/lib/blog/types';

const BUTTON = 'inline-flex h-12 items-center gap-2 rounded-xl px-5 font-medium transition-colors';

// End-of-post call to action. Same split as the /features/[slug] landing
// pages: signed-out readers get the trial, signed-in ones the install button.
export function PostCta({ locale = 'en' }: { locale?: BlogLocale }) {
  const c = BLOG_COPY[locale].cta;
  return (
    <aside className="mt-14 rounded-3xl bg-ink p-6 text-white sm:rounded-[30px] sm:p-10">
      <h2 className="text-[1.75rem] font-[650] leading-tight tracking-[-0.02em] text-balance">
        {c.title}
      </h2>
      <p className="mt-3 text-white/70">
        {c.body}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <AuthSwitch
          signedIn={
            <InstallExtensionButton
              label={c.install}
              className={`${BUTTON} bg-white text-ink hover:bg-white/85`}
            />
          }
          signedOut={
            <Link
              href="/auth/signup"
              className={`${BUTTON} bg-white text-ink hover:bg-white/85`}
            >
              {c.trial}
            </Link>
          }
        />
        <Link
          href="/pricing"
          className={`${BUTTON} ring-1 ring-inset ring-white/25 hover:bg-white/10`}
        >
          {c.pricing}
        </Link>
      </div>
    </aside>
  );
}
