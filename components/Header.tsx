import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MobileMenu } from "@/components/MobileMenu";
import { HelpMenu } from "@/components/HelpMenu";
import { AuthSwitch } from "@/components/AuthSwitch";

export async function Header() {
  const [t, tAccount] = await Promise.all([
    getTranslations("Header"),
    getTranslations("Account"),
  ]);

  return (
    <header className="sticky top-0 z-40 bg-background/85 font-display backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-6 px-4 sm:px-6 md:h-[76px] lg:px-14">
        <div className="flex items-center">
          <Link href="/" className="inline-flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- small fixed-size logo with dark:invert; next/image adds no value here */}
            <img
              src="/salelinx-logo.png"
              alt=""
              aria-hidden="true"
              width={21}
              height={28}
              className="relative -top-0.5 h-7 w-auto object-contain dark:invert"
            />
            <span className="text-[1.1875rem] font-semibold tracking-tight">
              SaleLinx
            </span>
          </Link>
        </div>

        <nav className="hidden items-center gap-6 text-[0.9375rem] font-medium md:flex lg:ms-4 lg:gap-8">
          <Link
            href="/features"
            className="text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-100"
          >
            {t("navFeatures")}
          </Link>
          <Link
            href="/pricing"
            className="text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-100"
          >
            {t("navPricing")}
          </Link>
          <Link
            href="/roadmap"
            className="text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-100"
          >
            {t("navRoadmap")}
          </Link>
          <Link
            href="/blog"
            className="hidden text-zinc-900 underline-offset-4 hover:underline lg:block dark:text-zinc-100"
          >
            {t("navBlog")}
          </Link>
        </nav>

        <nav className="ms-auto hidden items-center gap-5 text-[0.9375rem] font-medium text-zinc-900 md:flex lg:gap-6">
          <AuthSwitch
            signedIn={
              <>
                <div className="group relative hidden md:block">
                  <Link
                    href="/help"
                    className="transition-colors duration-200 hover:text-black dark:hover:text-white"
                  >
                    {t("support")}
                  </Link>
                  <HelpMenu
                    labels={{
                      faq: t("navFaq"),
                      docs: t("navDocs"),
                      status: t("navStatus"),
                      contact: t("supportContact"),
                    }}
                  />
                </div>
                <div className="group relative">
                  <Link
                    href="/account"
                    className="transition-colors duration-200 hover:text-black dark:hover:text-white"
                  >
                    {t("account")}
                  </Link>
                  {/* pt-2 keeps the hover area contiguous between trigger and panel */}
                  <div className="invisible absolute left-1/2 top-full -translate-x-1/2 pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    <div className="w-52 rounded-xl border border-black/10 bg-white p-1.5 shadow-lg dark:border-white/10 dark:bg-zinc-900">
                      {(
                        [
                          ["#plan", t("accountPlan")],
                          ["#security", t("accountSecurity")],
                          ["#referrals", t("accountReferrals")],
                          ["#support", t("accountSupport")],
                        ] as const
                      ).map(([hash, label]) => (
                        <Link
                          key={hash}
                          href={`/account${hash}`}
                          className="block rounded-lg px-3 py-2 text-zinc-700 hover:bg-black/5 hover:text-black dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          {label}
                        </Link>
                      ))}
                      <form action="/auth/signout" method="post">
                        <button
                          type="submit"
                          className="block w-full rounded-lg px-3 py-2 text-start text-zinc-700 hover:bg-black/5 hover:text-black dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          {t("signOut")}
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </>
            }
            signedOut={
              <>
                <Link href="/auth/login" className="underline-offset-4 hover:underline">
                  {t("signIn")}
                </Link>
                <Link
                  href="/auth/signup"
                  className="inline-flex h-10 items-center rounded-[10px] bg-ink px-4 text-white transition-colors hover:bg-ink/85"
                >
                  {tAccount("startTrial")}
                </Link>
              </>
            }
          />
          <LanguageSwitcher />
        </nav>

        {/* One cluster, both controls 36px, so they sit on a shared centre line.
            They used to be separate siblings at 28px and 36px, which is what
            made the pair look off-axis. */}
        <div className="ms-auto flex items-center gap-2 md:hidden">
          <LanguageSwitcher triggerClassName="h-9 w-9" />
          <MobileMenu
            labels={{
              navFeatures: t("navFeatures"),
              navPricing: t("navPricing"),
              navRoadmap: t("navRoadmap"),
              navFaq: t("navFaq"),
              navDocs: t("navDocs"),
              navBlog: t("navBlog"),
              navTools: t("navTools"),
              account: t("account"),
              support: t("support"),
              signOut: t("signOut"),
              signIn: t("signIn"),
              getStarted: tAccount("startTrial"),
              addToChrome: t("addToChrome"),
              openMenu: "Open menu",
              closeMenu: "Close menu",
            }}
          />
        </div>
      </div>
    </header>
  );
}
