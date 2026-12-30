import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { DeleteAccountConfirm } from "@/components/DeleteAccountConfirm";

// Landing page for the emailed deletion link. The signed token names the
// account, so no session is needed: app users never sign in on the web.

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
};

// Private, token-carrying page: keep it out of search results.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "DeleteAccountConfirm",
  });
  return {
    title: t("title"),
    robots: { index: false, follow: false },
  };
}

export default async function DeleteConfirmPage({
  params,
  searchParams,
}: Props) {
  const [{ locale }, { token }] = await Promise.all([params, searchParams]);
  const t = await getTranslations({ locale, namespace: "DeleteAccountConfirm" });

  if (!token) {
    redirect({ href: "/account", locale });
    return null;
  }

  return (
    <main className="home-page mx-auto w-full max-w-xl px-6 py-16 text-ink">
      <h1 className="text-3xl font-[650] tracking-[-0.025em] rtl:tracking-normal text-red-600">
        {t("title")}
      </h1>
      <DeleteAccountConfirm token={token} />
    </main>
  );
}
