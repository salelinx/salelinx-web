import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { NewTicketForm } from "@/components/support/NewTicketForm";
import { pageMetadata } from "@/lib/site";
import { isAuthUnreachable } from "@/lib/supabase/auth-errors";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Help" });
  return pageMetadata({
    locale,
    path: "/help/support",
    title: t("supportMetaTitle"),
    description: t("supportMetaDescription"),
  });
}

// Contact form (create a ticket) for signed-in users. Ticket tracking lives
// separately at /account/tickets.
//
// Signed-OUT visitors used to be redirected to login, which failed the case
// that matters most: someone who cannot sign in is exactly the person who
// needs support, and bouncing them to the login page is a dead end. They now
// get the email route plus links to the self-serve pages, with signing in
// offered as the better option rather than the only one. The ticket form
// itself still requires an account - it writes a row keyed to a user.
export default async function HelpSupportPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Help" });

  const supabase = await createServerClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  const user = auth.user;

  if (!user) {
    // A null user because auth was unreachable is NOT a signed-out user.
    // Rethrow so the error boundary can say "we're temporarily down"
    // rather than bouncing a signed-in person to a login page that will
    // not work either. See lib/supabase/auth-errors.ts.
    if (isAuthUnreachable(authError)) throw authError;
    return (
      <main className="home-page mx-auto w-full max-w-3xl px-6 py-16 text-ink">
        <h1 className="text-3xl font-[650] tracking-[-0.025em] rtl:tracking-normal">
          {t("supportTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {t("supportSignedOutBody")}
        </p>

        <div className="mt-8 rounded-3xl bg-cream p-6">
          <h2 className="text-lg font-medium tracking-tight">
            {t("supportEmailHeading")}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {t("supportEmailBody")}
          </p>
          <a
            href="mailto:support@salelinx.com"
            className="mt-4 inline-flex h-12 items-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
          >
            support@salelinx.com
          </a>
        </div>

        <div className="mt-6 rounded-3xl bg-cream p-6">
          <h2 className="text-lg font-medium tracking-tight">
            {t("supportSignInHeading")}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {t("supportSignInBody")}
          </p>
          <Link
            href="/auth/login"
            className="mt-4 inline-flex h-12 items-center justify-center rounded-xl px-5 font-medium ring-1 ring-inset ring-ink/20 transition-colors hover:bg-white"
          >
            {t("supportSignInCta")}
          </Link>
        </div>

        {/* Most tickets are answered by one of these, and all three are public. */}
        <p className="mt-8 text-sm text-muted">
          {t("supportSelfServe")}{" "}
          <Link href="/help/faq" className="underline underline-offset-4">
            {t("supportFaqLink")}
          </Link>
          {", "}
          <Link href="/docs" className="underline underline-offset-4">
            {t("supportDocsLink")}
          </Link>
          {", "}
          <Link href="/docs/status" className="underline underline-offset-4">
            {t("supportStatusLink")}
          </Link>
          .
        </p>
      </main>
    );
  }

  return (
    <main className="home-page mx-auto w-full max-w-3xl px-6 py-16 text-ink">
      <div>
        <h1 className="text-3xl font-[650] tracking-[-0.025em] rtl:tracking-normal">
          {t("supportTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {t("supportBody")}
        </p>
      </div>

      <NewTicketForm userId={user.id} />
    </main>
  );
}
