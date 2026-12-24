import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  LegalSections,
  type LegalSection,
} from "@/components/legal/LegalSections";
import { pageMetadata } from "@/lib/site";

// Like the privacy policy, the terms body is hardcoded English on purpose.
// Only the page title is translated. See components/legal/LegalSections.tsx.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Legal.terms" });
  return pageMetadata({
    locale,
    path: "/legal/terms",
    title: t("title"),
    description: t("metaDescription"),
    // English-only body (see above): canonicalize all locale URLs to the
    // default-locale page rather than claiming hreflang for duplicates.
    contentLocales: ["en"],
  });
}

const LAST_UPDATED = "24 December 2026";

const SECTIONS: LegalSection[] = [
  {
    heading: "Agreement",
    paragraphs: [
      "These terms are a contract between you and SaleLinx Ltd, a company registered in England and Wales with company number 17351832 and registered office at 34 Sussex Place, London, W2 2TH (\"SaleLinx\", \"we\", \"us\"), covering your use of the SaleLinx browser extension, the SaleLinx apps for iPhone and Android, and the salelinx.com website (together, the \"service\"). By creating an account or using the service you agree to these terms. If you do not agree, do not use the service.",
      "Our privacy policy explains how we handle personal data and forms part of these terms.",
    ],
  },
  {
    heading: "The service",
    paragraphs: [
      "SaleLinx helps resellers manage, cross-list, and automate tasks for their own listings on Depop, Vinted and eBay. On Depop and Vinted the extension and the apps work through the marketplace sessions signed in on your device; on eBay it works through the eBay account you connect.",
      "SaleLinx is an independent tool. We are not affiliated with, endorsed by, or sponsored by Depop, Vinted, eBay, or any marketplace. Their names are used only to describe compatibility.",
      "Crosslisting to eBay publishes a live listing on your eBay account straight away, not a draft, and eBay may charge you fees for it under your agreement with eBay. SaleLinx shows the fees eBay quotes before anything is posted, but those fees are between you and eBay, and we do not pay or refund them.",
    ],
  },
  {
    heading: "Your account",
    bullets: [
      "You must provide a valid email address and keep your login credentials secure, whether that is your password or the third-party account you sign in with (such as Google). You are responsible for activity under your account.",
      "You must meet the minimum age required by the marketplaces you use with SaleLinx, and in any case be at least 16.",
      "One account is for one person. Do not share or resell access to your account.",
    ],
  },
  {
    heading: "Subscriptions, trials, and billing",
    bullets: [
      "Paid plans are billed in advance on a recurring basis: through Stripe if you subscribe on our website, through the Apple App Store if you subscribe in the iPhone app, or through Google Play if you subscribe in the Android app. Your plan renews automatically until you cancel.",
      "If you subscribe in an app, the store takes the payment under its own terms. The price and currency are the ones the store shows you before you confirm, and can differ from the prices on our website.",
      "On our website, prices are set per currency: GBP by default, with EUR prices for euro-area countries and USD prices for the United States. The currency you are charged in is determined by your location, is always shown at checkout before you subscribe, and stays the same for later renewals of that subscription. If none of those currencies is local to you, you are charged in GBP and your card issuer may apply its own exchange rate and fees.",
      "Free trials require a payment method and convert to a paid subscription at the end of the trial unless you cancel before it ends. During a free trial you are not charged, so you can cancel at any point before it ends and pay nothing.",
      "You can cancel at any time, in the place you subscribed: on our website, from the billing portal in your account; in the iPhone app, in your iPhone's Settings under your name > Subscriptions; in the Android app, in the Google Play app under Payments & subscriptions > Subscriptions. Removing the app or the extension does not cancel your plan. Cancellation takes effect at the end of the current billing period; you keep access until then.",
      "If we change the price of your plan we will give you at least 30 days notice by email, and the new price applies from your next renewal after the notice period.",
    ],
  },
  {
    heading: "Your right to cancel and refunds",
    paragraphs: [
      "If you subscribed in the iPhone or Android app, Apple or Google took your payment and handles refunds under its own refund policy. Ask Apple at reportaproblem.apple.com, or Google in the Google Play app or at play.google.com. We cannot refund a payment made to a store ourselves. The rest of this section covers subscriptions bought on our website, and nothing in it limits your statutory rights wherever you subscribed.",
      "If you are a consumer, you have a legal right to cancel within 14 days of starting your subscription, without giving a reason. This is your cooling-off period under the Consumer Contracts Regulations 2013. It starts on the day you sign up: the day you start your free trial, or the day you subscribe if you do not have one.",
      "If you start with a free trial, the trial is your cooling-off period. You are not charged during it, so you can cancel at any point before it ends and pay nothing. When the trial ends and your first payment is taken, the cooling-off period is over, so that payment and every later one are non-refundable.",
      "If you pay before your 14 days are up, because you subscribed without a free trial or ended your trial early, we ask you at that point to agree that your plan starts straight away and that you lose your right to cancel once it does. Your plan only starts if you agree, so that payment is non-refundable.",
      "All payments are non-refundable and we do not give partial refunds for unused time. You can cancel at any time to stop future renewals, and you keep access until the end of the period you have paid for. Nothing in these terms limits your statutory rights as a consumer, including your rights if the service is not provided as described.",
      "If you started your free trial or subscription before 29 October 2026, the terms you signed up under still apply to it: your 14-day cooling-off period runs from your first payment, and cancelling within it gets that payment refunded.",
      "If you subscribed without a free trial, or ended your trial early, before 16 November 2026, cancelling within 14 days of signing up still gets that payment refunded.",
    ],
  },
  {
    heading: "Plan limits",
    paragraphs: [
      "Each plan includes usage limits (for example, cross-lists per month). Limits are shown on the pricing page and enforced automatically. We may adjust limits for future billing periods; if we materially reduce a limit on a paid plan we will give you advance notice.",
    ],
  },
  {
    heading: "Acceptable use",
    bullets: [
      "Use SaleLinx only with marketplace accounts you own and listings you have the right to manage.",
      "You are responsible for complying with the terms of service of each marketplace you use. Automating actions on a marketplace may be restricted by that marketplace's terms, and you use automation features at your own risk.",
      "Do not use the service for unlawful activity, including selling counterfeit or prohibited items.",
      "Do not abuse, probe, overload, or attempt to gain unauthorised access to the service or its infrastructure, and do not resell or white-label the service.",
    ],
    trailing: [
      "Marketplaces may change their sites, throttle activity, or take action against accounts at their sole discretion. SaleLinx is not responsible for actions a marketplace takes against your account.",
    ],
  },
  {
    heading: "Your content",
    paragraphs: [
      "You keep all rights to your listing content (titles, descriptions, photos, prices). If you enable cloud sync or backup, you grant us permission to store and process that content solely to provide those features to you. If you connect eBay, you also let us send your listing content to eBay whenever you ask SaleLinx to create, change, end or relist an eBay listing. We claim no other rights to it.",
    ],
  },
  {
    heading: "Buyer data",
    paragraphs: [
      "Order features such as shipping labels involve personal data about your buyers (for example names and delivery details printed on labels). For that data, you are the data controller and SaleLinx acts as your processor: we process buyer data only on your instructions, only to provide the feature you invoked (for example delivering a label email to the address you chose), and we do not store it after delivery. If you connect eBay, eBay also includes buyer details with the sales SaleLinx loads from your eBay account; we discard them in memory without passing them on, logging or storing them. If you use Messages with eBay, your conversations with eBay members pass through our servers between eBay and your device, and are not logged or stored.",
      "You are responsible for having a lawful basis to use your buyers' data and for sending labels only to recipients who legitimately need them. Details are in our privacy policy, and the terms on which we process buyer data as your processor are set out in our Data Processing Addendum.",
    ],
  },
  {
    heading: "Availability and changes to the service",
    paragraphs: [
      "We work to keep the service reliable, but it is provided \"as is\" and \"as available\". Because the extension and the apps depend on third-party marketplaces we do not control, features can break when marketplaces change their sites, and we may modify or discontinue features to keep the service working. eBay also limits how many requests SaleLinx can make each day across all users, so eBay features can occasionally be unavailable until that limit resets. If we discontinue a material paid feature, we will give you reasonable notice.",
    ],
  },
  {
    heading: "Guides and calculators",
    paragraphs: [
      "Our guides and calculators give general information, not tax, legal or financial advice. Their figures are estimates based on published rates on the dates shown, and fees and tax rules change. Check with HMRC or an accountant before relying on them.",
    ],
  },
  {
    heading: "Intellectual property",
    paragraphs: [
      "The service, including the extension and app code, website, and branding, is owned by SaleLinx and protected by intellectual property law. We grant you a personal, non-exclusive, non-transferable licence to use the service while you have an account. You may not copy, modify, distribute, or reverse engineer the service except where the law permits it despite this restriction.",
    ],
  },
  {
    heading: "Liability",
    paragraphs: [
      "Nothing in these terms excludes or limits liability for death or personal injury caused by negligence, for fraud, or for anything else that cannot lawfully be excluded.",
      "Subject to that, we are not liable for indirect or consequential losses, lost profits, lost sales, or losses caused by a marketplace's actions against your account, and our total liability arising out of the service in any 12-month period is limited to the amount you paid us in that period (or 50 GBP if you paid nothing).",
    ],
  },
  {
    heading: "Termination",
    paragraphs: [
      "You can stop using the service and delete your account at any time (see the privacy policy for how deletion works). Deleting your account cancels a plan bought on our website or through Google Play. We cannot cancel a plan bought through Apple, so cancel it in your iPhone's Settings, or Apple will keep charging you.",
      "We may suspend or terminate your account if you materially breach these terms, if we are required to by law, or if we discontinue the service. If we terminate a paid account without cause, we will refund the unused part of your current billing period.",
    ],
  },
  {
    heading: "Changes to these terms",
    paragraphs: [
      "We may update these terms from time to time. If a change is material we will notify you by email or in the product at least 14 days before it takes effect. Continuing to use the service after a change takes effect means you accept the updated terms.",
    ],
  },
  {
    heading: "Governing law",
    paragraphs: [
      "These terms are governed by the law of England and Wales, and disputes are subject to the courts of England and Wales. If you are a consumer living elsewhere, you also keep the protection of any mandatory consumer rules of the country you live in, and you may bring proceedings there.",
    ],
  },
  {
    heading: "Contact",
    paragraphs: [
      "Questions about these terms: support@salelinx.com, or write to SaleLinx Ltd, 34 Sussex Place, London, W2 2TH, United Kingdom.",
    ],
  },
];

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Legal.terms" });
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        Last updated: {LAST_UPDATED}
      </p>
      <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
        These terms are provided in English.
      </p>
      <LegalSections sections={SECTIONS} />
    </main>
  );
}
