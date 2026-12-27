import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  LegalSections,
  type LegalSection,
} from "@/components/legal/LegalSections";
import { pageMetadata } from "@/lib/site";
import {
  AFFILIATE_DEFAULT_PERCENT,
  AFFILIATE_DISCOUNT_PERCENT,
  AFFILIATE_HOLD_DAYS,
} from "@/lib/affiliates";

// Like the other legal pages, the body is hardcoded English on purpose: it
// states the material conditions of a commercial arrangement, and a
// mistranslated condition is a liability. Only the page title comes from the
// Legal namespace. Keep these terms in step with the actual program rules in
// migration 074, stripe-webhook and docs/AFFILIATES.md.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Legal.affiliateTerms" });
  return pageMetadata({
    locale,
    path: "/legal/affiliate-terms",
    title: t("title"),
    description: t("metaDescription"),
    // English-only body (see above): canonicalize all locale URLs to the
    // default-locale page rather than claiming hreflang for duplicates.
    contentLocales: ["en"],
  });
}

const LAST_UPDATED = "27 December 2026";

const SECTIONS: LegalSection[] = [
  {
    heading: "About the affiliate program",
    paragraphs: [
      "These terms govern the SaleLinx affiliate program, operated by SaleLinx Ltd, a company registered in England and Wales with company number 17351832 and registered office at 34 Sussex Place, London, W2 2TH (\"SaleLinx\", \"we\", \"us\"). You can apply to join, or we may invite you. Either way, you take part once we have agreed with you that you will, and given you a code. You must be 18 or over to take part. These terms apply together with anything else we agree with you in writing; where the two differ, what we agreed in writing wins.",
      "As an affiliate (\"you\") you share your code, or a link that carries it, with people who might use SaleLinx. Customers who subscribe with it get a discount on their first month, and you earn a share of what they pay for as long as they keep paying. The specific conditions below apply.",
    ],
  },
  {
    heading: "The customer discount",
    bullets: [
      `A customer who subscribes to a paid plan with your code gets ${AFFILIATE_DISCOUNT_PERCENT}% off their first paid month. It does not apply to later months, and cannot be combined with another promotion code or a referral discount.`,
      "Customers can type your code at checkout, or follow your link. The link remembers your code in their browser for 30 days and applies it at checkout for them once they are signed in.",
      "If a customer follows someone else's referral or affiliate link after yours, the later link is the one that applies.",
    ],
  },
  {
    heading: "What you earn",
    bullets: [
      `You earn ${AFFILIATE_DEFAULT_PERCENT}% (or the rate we agreed with you in writing) of what SaleLinx actually receives from each payment made by a customer you brought in, for as long as that customer keeps paying.`,
      "What we receive means the payment after our payment processor's fees (Stripe's fee) and after any VAT or other tax included in it. Payments in other currencies count at the amount in pounds sterling that Stripe pays us.",
      "You earn only on money we have actually received. A free trial, a payment covered by account credit, and a payment that fails earn nothing.",
      "A customer counts as yours if they subscribe with your code (typed or applied by your link) and have never paid SaleLinx before. Each customer belongs to one affiliate only: the first code they subscribed with. Customers who had already paid SaleLinx before do not count, even if they use your code.",
    ],
  },
  {
    heading: "Hold, payouts and statements",
    bullets: [
      `Commission on each payment is held for ${AFFILIATE_HOLD_DAYS} days after the customer pays. After that it is owed to you.`,
      "We aim to pay what is owed once a month, in pounds sterling, by bank transfer or through Stripe. To be paid through Stripe, you enter your bank details on a form Stripe emails you, and Stripe holds them; for a bank transfer, you give them to us directly. You are responsible for giving correct details.",
      "We pay in pounds sterling. Any fees your bank charges to receive the payment or convert it to another currency are yours.",
      "On request we will send you a statement listing each payment you earned on, the amount we received, your commission and anything taken back. Statements number your customers rather than naming them: we do not share who your customers are.",
      "Which customers count as yours, and what you have earned, are decided by our records and Stripe's. If you think something is wrong, tell us within 60 days of the statement or payout it appears in. After that, those figures are final.",
    ],
  },
  {
    heading: "Refunds and chargebacks",
    bullets: [
      "If a payment is refunded, the commission on it is cancelled, in proportion for a partial refund. If a payment is disputed by the customer's bank (a chargeback), the commission on it is cancelled; if we win the dispute, it is owed again.",
      "If commission on a payment was already paid to you when it is cancelled, we take that amount off your next payouts.",
    ],
  },
  {
    heading: "How you promote SaleLinx",
    bullets: [
      "You cannot use your own code, or get anyone to subscribe with it on your behalf. Accounts created to generate commission are not permitted.",
      "Make clear that you earn from your code or link wherever you share it, as UK advertising rules (the CAP Code) require: for example by labelling a post as an ad.",
      "Describe SaleLinx accurately. Do not say or suggest that SaleLinx is made, approved or endorsed by Vinted, Depop, eBay or any other marketplace, or that using it cannot break a marketplace's rules.",
      "Do not send spam, bid on the SaleLinx name in search ads, or present yourself as SaleLinx.",
      "You may use the SaleLinx name and logo only to promote SaleLinx under these terms. Do not register domain names, social media accounts or app names that contain \"SaleLinx\", and remove anything you have published about SaleLinx if we ask you to.",
      "We may withhold or cancel commission, and end your participation, where we reasonably believe these terms have been broken or the program is being abused.",
    ],
  },
  {
    heading: "Tax and your status",
    paragraphs: [
      "You take part as an independent business or individual, not as our employee, agent or partner. You are responsible for any tax due on what you earn, and for registering for VAT if you need to. Commission is a fixed share of what we receive and is paid without any amount added for VAT unless we agree otherwise in writing.",
    ],
  },
  {
    heading: "Changes and ending the program",
    paragraphs: [
      "We may change these terms, the discount, or the commission rate for payments made after the change. We will give you at least 14 days' notice of a material change, by email and on this page, unless we need to make it sooner to stop abuse of the program or to comply with the law. We may also pause or end the program, and will give you 14 days' notice where we can. You can stop taking part at any time by telling us.",
      "If the program or your participation ends for any reason other than a breach of these terms, we will still pay commission on payments received before the end date, after the usual hold. No commission is earned on payments received after it.",
    ],
  },
  {
    heading: "Liability",
    paragraphs: [
      "Nothing in these terms limits liability that cannot be limited by law, such as liability for fraud. Subject to that, our total liability to you under these terms is limited to the commission owed to you and not yet paid, and we are not liable for commission or other earnings you expected to make, including where we change, pause or end the program.",
    ],
  },
  {
    heading: "Data and privacy",
    paragraphs: [
      "To run the program we keep your name, contact email and a record of the commission you earn and the payouts we make (with each payout's date and reference), for as long as accounting law requires. We do not store your bank details in our own systems: Stripe holds them if we pay you through Stripe, and only our bank holds them if we pay you by bank transfer. We record which customers subscribed with your code, but never share their identities with you. See our privacy policy for how we handle personal data.",
    ],
  },
  {
    heading: "Governing law",
    paragraphs: [
      "These terms are governed by the law of England and Wales, and disputes are subject to the courts of England and Wales.",
    ],
  },
  {
    heading: "Contact",
    paragraphs: [
      "Questions about the affiliate program: support@salelinx.com.",
    ],
  },
];

export default async function AffiliateTermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Legal.affiliateTerms" });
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
