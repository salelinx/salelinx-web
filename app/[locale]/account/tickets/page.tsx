import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { createServerClient } from "@/lib/supabase/server";
import type { SupportTicket, SupportReply } from "@/lib/types/support";
import { TicketList } from "@/components/support/TicketList";
import { isAuthUnreachable } from "@/lib/supabase/auth-errors";

type Props = {
  params: Promise<{ locale: string }>;
};

// Private, auth-gated page: keep it out of search results.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Support" });
  return {
    title: t("ticketsTitle"),
    robots: { index: false, follow: false },
  };
}

async function fetchReplies(
  supabase: Awaited<ReturnType<typeof createServerClient>>,
  ticketIds: string[],
): Promise<SupportReply[]> {
  if (ticketIds.length === 0) return [];
  const { data } = await supabase
    .from("support_ticket_replies")
    .select("*")
    .in("ticket_id", ticketIds)
    .order("created_at", { ascending: true });
  return (data as SupportReply[] | null) ?? [];
}

// Track-only: the user's tickets + threads. Creating a ticket lives on the
// /help/support contact form. Staff manage every ticket on the /admin route.
export default async function AccountTicketsPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Support" });

  const supabase = await createServerClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  const user = auth.user;

  if (!user) {
    // A null user because auth was unreachable is NOT a signed-out user.
    // Rethrow so the error boundary can say "we're temporarily down"
    // rather than bouncing a signed-in person to a login page that will
    // not work either. See lib/supabase/auth-errors.ts.
    if (isAuthUnreachable(authError)) throw authError;
    redirect({ href: "/auth/login", locale });
    return null;
  }

  // RLS scopes the SELECT to the user's own rows.
  const { data: myTicketsData } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  const myTickets = (myTicketsData as SupportTicket[] | null) ?? [];
  const myReplies = await fetchReplies(
    supabase,
    myTickets.map((tk) => tk.id),
  );

  return (
    <main className="home-page mx-auto w-full max-w-3xl px-6 py-16 text-ink">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-[650] tracking-[-0.025em] rtl:tracking-normal">
            {t("ticketsTitle")}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {t("ticketsSubtitle")}
          </p>
        </div>
        <Link
          href="/help/support"
          className="shrink-0 inline-flex h-12 items-center justify-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
        >
          {t("contactSupportCta")}
        </Link>
      </div>

      <TicketList
        userId={user.id}
        initialTickets={myTickets}
        initialReplies={myReplies}
      />
    </main>
  );
}
