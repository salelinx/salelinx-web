import type { ReactNode } from "react";
import Image from "next/image";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Reveal } from "@/components/Reveal";
import { BrandWordmark } from "@/components/BrandWordmark";
import { InstallExtensionButton } from "@/components/InstallExtensionButton";
import { AppleLogo, AppStoreButton, GooglePlayButton } from "@/components/AppButtons";
import { isSignedIn } from "@/lib/auth/session";
import { deviceOf } from "@/lib/device";
import { APP_STORE_URL } from "@/lib/site";
import { RollingPhrase } from "./RollingPhrase";
import { HeroGrid } from "./HeroGrid";
import { YouTubeVideo } from "@/components/YouTubeVideo";

// Sizes chosen so each wordmark's cap-height optically matches the
// surrounding text. depop's viewBox is tight to letter bounds, so 0.85em
// reads roughly the same as a capital letter. Vinted's letters fill ~85%
// of its (cropped) viewBox so we go slightly larger.
const HERO_BRAND_TAGS = {
  depop: () => (
    <BrandWordmark
      brand="depop"
      variant="wordmark"
      height="0.85em"
      className="mx-[0.06em]"
    />
  ),
  vinted: () => (
    <BrandWordmark
      brand="vinted"
      variant="wordmark"
      height="1em"
      className="mx-[0.06em]"
    />
  ),
  // The three marketplaces as a row of their own under the headline. Sizes
  // even out each logo's lowercase height; the row is scaled down so it
  // supports the headline rather than outweighing it.
  //
  // The logos are SVGs, so as text the h1 ended at "One tool for": that is
  // what search and AI crawlers took as the page's main heading. The message
  // carries the names inside the tag ("Depop, Vinted and eBay", translated),
  // shown only to text readers, and the logo row is hidden from screen
  // readers so they hear the names once.
  logos: (names: ReactNode) => (
    <span className="mt-[0.5em] block text-[0.8em] sm:mt-[0.4em]">
      <span className="sr-only">{names}</span>
      <span aria-hidden>
        <BrandWordmark brand="depop" variant="wordmark" height="0.8em" className="logo-bob mx-[0.15em]" />
        <BrandWordmark brand="vinted" variant="wordmark" height="1em" className="logo-bob mx-[0.15em] [animation-delay:-1.5s]" />
        <BrandWordmark brand="ebay" variant="wordmark" height="1em" className="logo-bob mx-[0.15em] [animation-delay:-3s]" />
      </span>
    </span>
  ),
};

const MAIN_BUTTON =
  "inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-black/10 bg-white/70 px-4 py-2 text-[13px] font-medium sm:px-5 sm:py-2.5 sm:text-base text-zinc-900 backdrop-blur transition hover:border-black/20 hover:bg-white dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-50 dark:hover:border-white/25 dark:hover:bg-white/[0.08]";
const OTHER_LINK =
  "inline-flex items-center gap-1.5 whitespace-nowrap transition hover:text-zinc-900 dark:hover:text-zinc-50";

function IphoneSoon({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-zinc-600 sm:text-sm dark:text-zinc-400">
      <AppleLogo />
      {label}
    </span>
  );
}

export async function Hero() {
  const t = await getTranslations("Home");
  const signedIn = await isSignedIn();
  const device = deviceOf((await headers()).get("user-agent") ?? "");

  // The hero holds the viewport on its own: it fills the screen below the
  // sticky header (72px) and centres the headline in it, so the fold ends
  // cleanly on the hero and the first scene starts just below it.
  //
  // This was 82svh for a while, deliberately trimmed so the crosslist scene
  // peeked in at the bottom edge: a full-height hero means nothing moves until
  // you have scrolled a whole viewport, and the peek was there to earn that
  // first scroll. It was reverted because of what actually peeked. The scene
  // is a two-column grid with items-center, so the tall panel column starts
  // higher than the centred copy, and the only thing above the fold was the
  // panel's two platform wordmarks floating with no heading near them. That
  // read as stray logos, not as a section worth scrolling to.
  //
  // The scroll cue is now carried by the arrow under the CTAs instead. If the
  // first-scroll rate drops, put the peek back by showing the scene's heading
  // rather than the top of its panel, not by trimming svh again.
  return (
    <section className="relative isolate flex min-h-[calc(100svh-61px)] flex-col items-center justify-center overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {/* The hero draws its own grid over the page's, with rows that fit it
            exactly and a fade relative to the hero itself (Chrome has no fixed
            mask-attachment, so the page grid's rows would run straight through
            the headline). */}
        <div className="absolute inset-0 bg-[var(--background)]" />
        <HeroGrid />
        <div className="absolute inset-0 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.05)_1px,transparent_1.5px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,black,transparent)]" />
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-6 py-10 text-center">
        {/* The box keeps the old 3D canvas size so the hero spacing is
            unchanged; the mark fills about as much of it as the 3D one did. */}
        <div aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center sm:h-48 sm:w-48">
          <Image
            src="/salelinx-logo.png"
            alt=""
            width={625}
            height={840}
            priority
            className="hero-logo h-[56%] w-auto"
          />
        </div>

        <Reveal delay={120}>
          <h1 className="mt-0 max-w-3xl sm:mt-1 text-balance text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.03em] text-zinc-900 sm:text-6xl md:text-[4.5rem] dark:text-zinc-50">
            {t.rich("heroTitle", HERO_BRAND_TAGS)}
          </h1>
        </Reveal>

        <Reveal delay={220}>
          {/* Google stitched the rolling phrases into a run-on search snippet. */}
          <p
            data-nosnippet
            className="mt-5 max-w-xl text-balance text-[13px] leading-relaxed text-zinc-600 sm:mt-[29px] sm:text-lg dark:text-zinc-400"
          >
            {t.rich("heroSubtitle", {
              word: () => (
                <RollingPhrase words={t.raw("heroWords") as string[]} />
              ),
            })}
          </p>
        </Reveal>

        <Reveal delay={320}>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:mt-5 sm:gap-3">
            {!signedIn && (
              <Link
                href="/auth/signup"
                className="group relative inline-flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2 text-[13px] font-medium sm:px-5 sm:py-2.5 sm:text-base text-white shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_10px_30px_-12px_rgba(0,0,0,0.45)] transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
              >
                {t("ctaGetStarted")}
                <svg
                  viewBox="0 0 14 14"
                  fill="none"
                  aria-hidden="true"
                  className="h-[1.05em] w-[1.05em] transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  <path
                    d="M5.5 3.5L9 7l-3.5 3.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            )}
            {device === "android" && <GooglePlayButton className={MAIN_BUTTON} />}
            {device === "desktop" && (
              <InstallExtensionButton label={t("ctaAddToChrome")} className={MAIN_BUTTON} />
            )}
            {device === "iphone" &&
              (APP_STORE_URL ? <AppStoreButton className={MAIN_BUTTON} /> : <IphoneSoon label={t("iphoneSoon")} />)}
          </div>
          <p className="mt-3 text-[11px] text-zinc-500 sm:mt-4 sm:text-sm dark:text-zinc-400">{t("ctaNote")}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-zinc-600 sm:text-sm dark:text-zinc-400">
            {device !== "desktop" && (
              <InstallExtensionButton label={t("chromeOnComputer")} className={OTHER_LINK} />
            )}
            {device !== "iphone" &&
              (APP_STORE_URL ? <AppStoreButton className={OTHER_LINK} /> : <IphoneSoon label={t("iphoneSoon")} />)}
            {device !== "android" && <GooglePlayButton className={OTHER_LINK} />}
          </div>
        </Reveal>

        <Reveal delay={420} className="mt-10 w-full max-w-3xl sm:mt-12">
          <YouTubeVideo
            id="9jv2Ppa6iNM"
            poster="/videos/hero-thumbnail.webp"
            label={t("videoLabel")}
            className="rounded-2xl shadow-2xl ring-1 ring-black/10 dark:ring-white/10"
          />
        </Reveal>
      </div>

      {/* The demo itself now lives in ScrollWorldDemo, mounted as its own
          section in page.tsx. It has to sit outside this element because the
          hero clips overflow, and a clipping ancestor kills position: sticky.
          This chevron is the handoff into it. */}
      <div className="flex justify-center px-6 pb-10">
        <Reveal delay={420}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 14 14"
            fill="none"
            aria-hidden="true"
            className="hero-preview-arrow text-zinc-400 dark:text-zinc-500"
          >
            <path
              d="M7 3.5v6.5M4 7l3 3 3-3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Reveal>
      </div>
    </section>
  );
}
