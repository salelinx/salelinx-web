"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Icon, type IconName } from "@/components/Icon";
import {
  ConversationsPanel,
  CrosslistPanel,
  FollowBotPanel,
  LabelsPanel,
  OffersPanel,
} from "./HeroPreview";
import { RestockerScene } from "./RestockerScene";
import { DeadStockScene } from "./DeadStockScene";
import { AnalyticsScene } from "./AnalyticsScene";
import { PriceDropScene } from "./PriceDropScene";
import { RefresherScene } from "./RefresherScene";
import { AutoOffersScene } from "./AutoOffersScene";
import { SendOffersScene } from "./SendOffersScene";
import { BulkEditScene } from "./BulkEditScene";
import { ListingsScene } from "./ListingsScene";
import { CONTAINER, SectionHeading } from "./SectionHeading";
import { Reveal } from "@/components/Reveal";

/**
 * Feature scenes, one card per capability in a sideways carousel, with tabs
 * that track the current card.
 *
 * This used to be phones only. From lg up the scenes were stacked down the
 * page in alternating two-column rows, which with five scenes already ran to
 * several screens and could not take more without becoming a very long
 * scroll. The carousel holds any number of scenes in one screen's height, so
 * desktop now gets it too, with each card laid out copy-left, panel-right.
 *
 * Scenes animate when their card is on screen and the page scrolls normally
 * throughout. This deliberately replaced a pinned scroll-scrub stage (ported
 * from oso95/scroll-world) that held the viewport and remapped scroll distance
 * onto fixed segments: the animations were the point, not the scroll-jacking,
 * and hijacking the wheel to advance them made the page feel unresponsive.
 * Don't reintroduce a pinned stage here.
 */

interface Scene {
  id: string;
  icon: IconName;
  /** Keys under the `Features` namespace. Paths rather than a single prefix
   *  because the per-feature copy lives under `chapter.*.items.*` as
   *  label/detail, while the merged inbox scene reuses the headline pair
   *  under `headlines.items.*` as title/body. */
  titleKey: string;
  /** Tab label. Falls back to titleKey when absent. */
  shortKey?: string;
  /** The docs guide behind the "Learn more" link on desktop cards. */
  href: string;
  /** Lighter panel below xl: on phones the card is phone-width, and from lg
   *  to xl the panel column is too narrow for anything laid out in two. */
  compactRender?: () => ReactNode;
  render: () => ReactNode;
}

/**
 * Holds a scene's panel: keeps its measured height, and unmounts it while it
 * is off screen.
 *
 * It used to also scale the panel, rendering it at a 680px design width and
 * transforming it down to whatever the column gave it. That is gone. Every
 * panel is responsive on its own, and the scaling was the cause of the
 * long-standing mobile complaint: at 342px the factor was about 0.50, and the
 * panels set type in hard pixels as small as 8.5px, so labels rendered near
 * 4px. Check a panel at phone width in /preview rather than reintroducing a
 * transform.
 *
 * The unmounting is not an optimisation to drop: every scene is mounted at
 * once, so without it all of them run their interval-driven animations for as
 * long as the page is open. The outer box keeps the measured height so
 * nothing collapses or shifts when a panel drops out and comes back.
 */
/** Below lg every card shows its scene at this height, scaled down to fit, so
 *  the phone carousel's cards all come out the same size. */
const PHONE_SCENE_HEIGHT = 220;

function SceneFrame({ children }: { children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [scale, setScale] = useState(1);
  const [active, setActive] = useState(true);
  const heightRef = useRef<number | null>(null);
  // Tallest this scene has ever needed. The box takes this rather than the
  // current measurement, so a panel that changes height mid-animation can
  // never shrink the box back and shove the rest of the page up. Reset only
  // on a width change, where the natural height legitimately differs.
  const tallestRef = useRef(0);
  const widthRef = useRef(0);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        // Never deactivate before the first measurement, or the box would
        // have no height to hold its place with.
        if (entry.isIntersecting) setActive(true);
        else if (heightRef.current !== null) setActive(false);
      },
      // Wake a screenful early so a panel is already running by the time it
      // scrolls into view rather than starting from a dead frame.
      { rootMargin: "300px 0px" },
    );
    io.observe(outer);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!active) return;
    const measure = () => {
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) return;
      const width = outer.clientWidth;
      if (width !== widthRef.current) {
        widthRef.current = width;
        tallestRef.current = 0;
      }
      const h = Math.max(tallestRef.current, inner.offsetHeight);
      tallestRef.current = h;
      const phone = window.innerWidth < 1024;
      const box = phone ? PHONE_SCENE_HEIGHT : h;
      heightRef.current = box;
      setHeight(box);
      setScale(phone ? Math.min(1, PHONE_SCENE_HEIGHT / h) : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (outerRef.current) ro.observe(outerRef.current);
    if (innerRef.current) ro.observe(innerRef.current);
    return () => ro.disconnect();
  }, [active]);

  return (
    <div
      ref={outerRef}
      // overflow-hidden is the backstop: with a fixed height, anything the
      // panel does internally is clipped rather than allowed to reflow the
      // page. overflow-anchor:none stops the browser trying to "helpfully"
      // compensate for changes in here by moving the scroll position, which
      // is what reads as the page jumping up and settling back.
      className="w-full overflow-hidden [overflow-anchor:none] xl:[zoom:1.25]"
      style={height !== null ? { height } : undefined}
    >
      {active ? (
        <div
          ref={innerRef}
          dir="ltr"
          className="w-full origin-top"
          style={scale < 1 ? { transform: `scale(${scale})` } : undefined}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** Tailwind's xl breakpoint. Below it a scene uses its compactRender: at lg
 *  the card is two columns and the panel side is only about 400px wide. */
const WIDE_QUERY = "(min-width: 80rem)";

function useIsWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(WIDE_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE_QUERY).matches,
    // Phone first on the server; the client corrects on hydration.
    () => false,
  );
}

const SHOP_TONES = ["bg-depop text-ink", "bg-vinted text-white", "bg-ebay text-ink"];

const ARROW =
  "grid size-11 place-items-center rounded-xl ring-1 ring-inset ring-ink/15 transition-colors hover:bg-ink/5";

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={`h-3.5 w-3.5 ${flip ? "rotate-180" : ""}`}
    >
      <path
        d="M5.5 3.5L9 7l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * One card per feature, swiped sideways, with tabs that track the current
 * card. Stacked vertically the scenes ran to several screens and it was easy
 * to lose track of which feature an animation showed. SceneFrame unmounts
 * cards clipped out of view, so each animation restarts from the beginning
 * when its card comes in.
 *
 * Desktop has no swipe and a mouse wheel does not scroll sideways, so there
 * are prev/next buttons under the cards, a peeking neighbour card is itself a
 * button to move to it, and the arrow keys work along the tab row.
 */
function SceneCarousel() {
  const tf = useTranslations("Features");
  const th = useTranslations("Home");
  const isWide = useIsWide();
  const trackRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const onScroll = () => {
    const track = trackRef.current!;
    const mid = track.scrollLeft + track.clientWidth / 2;
    const cards = [...track.children] as HTMLElement[];
    const i = cards.reduce(
      (best, c, j) =>
        Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) <
        Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - mid)
          ? j
          : best,
      0,
    );
    setActive(i);
  };

  useEffect(() => {
    // Scroll the tab row itself, never the page. A no-op from lg up, where
    // the row wraps instead of scrolling.
    const tabs = tabsRef.current!;
    const tab = tabs.children[active] as HTMLElement;
    tabs.scrollTo({ left: tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  const goTo = (i: number) => {
    const track = trackRef.current!;
    const card = track.children[i] as HTMLElement;
    track.scrollTo({ left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2, behavior: "smooth" });
  };

  const step = (by: number) => goTo((active + by + SEGMENTS) % SEGMENTS);

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (active + (e.key === "ArrowRight" ? 1 : -1) + SEGMENTS) % SEGMENTS;
    goTo(next);
    (tabsRef.current!.children[next] as HTMLElement).focus();
  };

  // A click anywhere on a neighbouring card brings it to the centre, and is
  // swallowed so it cannot also press a button inside a panel the visitor
  // can only half see.
  const onCardClick = (i: number) => (e: MouseEvent) => {
    if (i === active) return;
    e.preventDefault();
    e.stopPropagation();
    goTo(i);
  };

  return (
    <div className="pb-14 sm:pb-20">
      {/* The first/last auto margins centre the row when it fits and let it
          scroll from the true start when it does not. justify-center on an
          overflowing row clips the first tabs off the left edge with no way
          to scroll back to them. From lg up the row wraps instead, and its
          max width is set so the thirteen tabs break into two rows (seven
          and six, in English) rather than two full rows and a stray one. */}
      <div
        ref={tabsRef}
        role="tablist"
        onKeyDown={onTabKey}
        className="relative flex gap-1 overflow-x-auto px-4 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>:first-child]:ms-auto [&>:last-child]:me-auto lg:mx-auto lg:max-w-[60rem] lg:flex-wrap lg:justify-center lg:overflow-visible lg:pb-8 lg:[&>:first-child]:ms-0 lg:[&>:last-child]:me-0"
      >
        {SCENES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            onClick={() => goTo(i)}
            className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[0.9375rem] font-medium transition-colors ${
              i === active ? "bg-ink text-white" : "text-muted hover:bg-ink/5 hover:text-ink"
            }`}
          >
            <Icon name={s.icon} className="size-4" />
            {tf(s.shortKey ?? s.titleKey)}
          </button>
        ))}
      </div>

      <Reveal panel>
        {/* `relative` makes the track the cards' offsetParent, so their
            offsetLeft is measured in the same space as scrollLeft.

            From lg up each card is the track's full content width and the
            side padding is what is left of the screen, so the first and last
            cards can centre and the neighbours peek in from the edges. */}
        <div
          ref={trackRef}
          dir="ltr"
          onScroll={onScroll}
          className="relative flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain px-[4%] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:gap-6 lg:px-[max(3.5rem,calc(50%-41.5rem))]"
        >
          {SCENES.map((s, i) => (
            <article
              key={s.id}
              aria-label={tf(s.titleKey)}
              onClickCapture={onCardClick(i)}
              className={`flex w-[92%] max-w-xl shrink-0 snap-center flex-col gap-4 rounded-3xl p-3 lg:grid lg:w-full lg:max-w-none lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-0 lg:rounded-[30px] lg:p-4 lg:[&>div]:transition-opacity lg:[&>div]:duration-300 ${
                SHOP_TONES[i % SHOP_TONES.length]
              } ${i === active ? "" : "lg:cursor-pointer lg:[&>div]:opacity-0"}`}
            >
              <div dir="auto" className="px-2 pt-2 lg:self-center lg:px-10 lg:py-0">
                <h3 className="text-balance text-2xl font-[650] leading-[1.1] tracking-[-0.02em] lg:text-[2.75rem] lg:leading-[1.05] lg:tracking-[-0.03em] rtl:tracking-normal">
                  {tf(s.titleKey)}
                </h3>
                <p className="mt-2 line-clamp-2 text-pretty text-[0.9375rem] leading-snug lg:mt-4 lg:line-clamp-none lg:max-w-[34ch] lg:text-lg lg:leading-normal">
                  {th(`featuresSection.scenes.${s.id}`)}
                </p>
                {/* Desktop only: the phone card is already as tall as the
                    tallest panel, and the tab row carries the navigation. */}
                <Link
                  href={s.href}
                  tabIndex={i === active ? undefined : -1}
                  className="mt-8 hidden items-center gap-1.5 font-medium underline-offset-4 hover:underline lg:inline-flex"
                >
                  {tf("headlines.learnMore")}
                  <span className="rtl:rotate-180">
                    <Chevron />
                  </span>
                </Link>
              </div>
              <div className="scene-panel flex min-w-0 flex-1 items-center rounded-xl bg-white p-3 text-ink lg:min-h-[28rem] lg:rounded-[14px] lg:p-10">
                <SceneFrame>
                  {(isWide ? s.render : (s.compactRender ?? s.render))()}
                </SceneFrame>
              </div>
            </article>
          ))}
        </div>
      </Reveal>

      <div dir="ltr" className="mt-5 flex items-center justify-center gap-3 text-ink lg:mt-8">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={th("featuresSection.prev")}
          className={ARROW}
        >
          <Chevron flip />
        </button>
        <span className="min-w-16 text-center text-[0.9375rem] tabular-nums text-muted">
          {active + 1} / {SEGMENTS}
        </span>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={th("featuresSection.next")}
          className={ARROW}
        >
          <Chevron />
        </button>
      </div>
    </div>
  );
}

// Titles and tab labels reuse copy that already exists (and is already
// translated into all six locales) on the /features page; only the one-line
// description under each title is homepage-specific.
// Exported for the dev-only /preview harness, which maps over this array
// rather than keeping its own copy. A second list drifted: it listed a panel
// the homepage had stopped showing and omitted one it had added.
//
// Ordered as a seller meets the problems: get stock onto both shops and keep
// it in sync and tidy, deal with what is not selling, find buyers, then
// handle offers and ship.
export const SCENES: Scene[] = [
  {
    id: "crosslist",
    icon: "swap",
    titleKey: "chapter.crosslisting.items.bidirectional.label",
    shortKey: "chapter.crosslisting.items.bidirectional.name",
    href: "/docs/inventory/crosslist",
    render: () => <CrosslistPanel />,
  },
  {
    // My Listings with all three shops in it, and eBay edits saved straight
    // to eBay.
    id: "listings",
    icon: "grid",
    titleKey: "chapter.listings.items.dashboard.label",
    shortKey: "chapter.listings.items.dashboard.name",
    href: "/docs/inventory/listings",
    render: () => <ListingsScene />,
  },
  {
    // The My Listings selection toolbar: bulk editor, photo editor, Depop
    // discounts and duplicate, as one scene.
    id: "bulkEdit",
    icon: "pencil",
    titleKey: "chapter.listings.items.bulkEdit.label",
    shortKey: "chapter.listings.items.bulkEdit.name",
    href: "/docs/inventory/listings",
    render: () => <BulkEditScene />,
  },
  {
    id: "restocker",
    // "wave" to match /features. It was "refresh", which now belongs to the
    // refresher scene a few tabs along.
    icon: "wave",
    // Named rather than described: "Restocker" is what the feature is called
    // in the panel and the pricing table, so the scene teaches the word. Its
    // own key rather than the plain `name` because the scene wants the
    // cross-platform framing that the grid tile doesn't have room for.
    titleKey: "chapter.sales.items.restocker.sceneTitle",
    shortKey: "chapter.sales.items.restocker.name",
    href: "/docs/automate/restocker",
    render: () => <RestockerScene />,
  },
  {
    // Before Dead Stock, which is a view inside the Analytics tab: see how
    // the shop is doing, then deal with what is not selling.
    id: "analytics",
    icon: "chart",
    titleKey: "chapter.sales.items.analytics.label",
    shortKey: "chapter.sales.items.analytics.name",
    href: "/features/analytics",
    render: () => <AnalyticsScene />,
  },
  {
    id: "deadStock",
    icon: "search",
    titleKey: "chapter.visibility.items.deadStock.label",
    shortKey: "chapter.visibility.items.deadStock.name",
    href: "/docs/automate/dead-stock",
    render: () => <DeadStockScene />,
  },
  {
    id: "priceDrops",
    icon: "sparkle",
    titleKey: "chapter.visibility.items.autoMarkdown.label",
    shortKey: "chapter.visibility.items.autoMarkdown.name",
    href: "/docs/automate/price-drops",
    render: () => <PriceDropScene />,
  },
  {
    id: "refresher",
    icon: "refresh",
    titleKey: "chapter.visibility.items.refresher.label",
    shortKey: "chapter.visibility.items.refresher.name",
    href: "/docs/inventory/refresh",
    render: () => <RefresherScene />,
  },
  {
    id: "followBot",
    icon: "users",
    titleKey: "chapter.visibility.items.followBot.label",
    shortKey: "chapter.visibility.items.followBot.name",
    href: "/docs/inventory/bots",
    render: () => <FollowBotPanel />,
  },
  {
    id: "inbox",
    icon: "message",
    titleKey: "headlines.items.oneInbox.title",
    shortKey: "chapter.sales.items.offersInbox.name",
    href: "/docs/buyers/offers",
    compactRender: () => <OffersPanel />,
    // items-stretch, not items-start: both panels are flex columns whose footer
    // ("Pending offers" / "Inbox") sits on mt-auto, so stretching them to a
    // shared height lands both footers on the same line. With items-start each
    // panel was its own height and the two footers sat at different levels,
    // which read as one column being unfinished.
    // One column on phones. Two 171px panels side by side inside a 342px
    // screen is unreadable, and each one reflows fine on its own.
    render: () => (
      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
        <OffersPanel />
        <ConversationsPanel />
      </div>
    ),
  },
  {
    // Outgoing offers to likers (Vinted) and watchers (eBay): what the
    // extension's own "Auto-Offers" tab does.
    id: "sendOffers",
    icon: "send",
    titleKey: "chapter.sales.items.sendOffers.label",
    shortKey: "chapter.sales.items.sendOffers.name",
    href: "/docs/automate/send-offers",
    render: () => <SendOffersScene />,
  },
  {
    // Auto-ACCEPT of incoming offers, from the extension's Offers tab. The
    // id predates the rename and is kept so the translation keys stay put.
    id: "autoOffers",
    icon: "zap",
    titleKey: "chapter.sales.items.autoOffers.label",
    shortKey: "chapter.sales.items.autoOffers.name",
    href: "/docs/automate/auto-offers",
    render: () => <AutoOffersScene />,
  },
  {
    id: "labels",
    icon: "box",
    titleKey: "chapter.sales.items.shipping.label",
    shortKey: "chapter.sales.items.shipping.name",
    href: "/docs/buyers/labels",
    render: () => (
      <div className="mx-auto max-w-xl">
        <LabelsPanel />
      </div>
    ),
  },
];

const SEGMENTS = SCENES.length;

export function ScrollWorldDemo() {
  const t = useTranslations("Home");

  return (
    <section
      id="features"
      aria-label={t("previewEyebrow")}
      className="relative scroll-mt-20 pt-14 sm:pt-20"
    >
      <div className={CONTAINER}>
        <SectionHeading title={t("featuresSection.title")} />
      </div>
      {/* Full bleed, outside the max-w container, so the neighbouring cards
          peek in from the screen edges rather than being cut off at an
          invisible column line. */}
      <SceneCarousel />
    </section>
  );
}
