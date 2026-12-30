import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  LegalSections,
  type LegalSection,
} from "@/components/legal/LegalSections";
import { pageMetadata } from "@/lib/site";

// The policy body is intentionally English-only and hardcoded rather than
// translated through next-intl: it is a legal document, and a mistranslated
// clause is a liability. Only the page title comes from the Legal namespace.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Legal.privacy" });
  return pageMetadata({
    locale,
    path: "/legal/privacy",
    title: t("title"),
    description: t("metaDescription"),
    // The body is English-only (see above), so every locale URL canonicalizes
    // to the default-locale page instead of claiming hreflang for duplicates.
    contentLocales: ["en"],
  });
}

const LAST_UPDATED = "30 December 2026";

const SECTIONS: LegalSection[] = [
  {
    heading: "Who we are",
    paragraphs: [
      "SaleLinx Ltd (\"SaleLinx\", \"we\", \"us\") is a company registered in England and Wales, company number 17351832, with registered office at 34 Sussex Place, London, W2 2TH. We provide a browser extension, apps for iPhone and Android, and the website salelinx.com that help resellers manage, cross-list, and automate tasks for their own listings on Depop, Vinted and eBay, and in their own Shopify store. The apps do not work with Shopify. Unless we say otherwise, what this policy says about the extension also applies to the apps, with your phone in place of your browser.",
      "For the personal data we hold about you as an account holder, SaleLinx Ltd is the data controller. For any privacy question or request, contact us at support@salelinx.com.",
    ],
  },
  {
    heading: "Summary",
    bullets: [
      "Your Depop, Vinted and Shopify session credentials never leave your device. The extension acts through the marketplace sessions, and the Shopify admin, already signed in on your device.",
      "eBay works differently. If you connect eBay, you sign in on eBay's own page and eBay gives us a token to act on your listings. We store that token on our servers and your eBay requests pass through them. We never see your eBay password.",
      "Shopify works like Depop and Vinted: if you link your Shopify store, the extension works with it in your Shopify admin, signed in in your browser, so no Shopify password, cookie or token reaches us. It works with your store's products and stock, and never reads your store's customers or orders.",
      "We only store listing content on our servers when you turn on cloud sync or backup features.",
      "Payments are handled by Stripe on our website, by Apple in the iPhone app, and by Google in the Android app. We never see or store your card details.",
      "We do not sell your data, we do not share it with data brokers, and we do not collect your browsing history. The one advertising company that receives data for its own use is Meta, only from salelinx.com and only if you accept Meta ads cookies (see the Cookies section). Nothing from the extension or the apps is included.",
      "Details about your buyers (names, delivery details on shipping labels) are processed on your device. They reach our systems in only three cases: if you use the email shipping labels feature, they are passed through to deliver your email; if you connect eBay, eBay includes buyer details with the sales it sends when SaleLinx loads your eBay listings, and our servers discard them straight away; and if you use Messages with eBay, your conversations with eBay members pass through our servers between eBay and your device. They are never stored.",
    ],
  },
  {
    heading: "Information we collect",
    paragraphs: [
      "Account information. When you create a SaleLinx account we collect your email address and a password, or, if you choose Sign in with Google, the email address and basic profile of your Google account instead of a password. In the iPhone app you can also choose Sign in with Apple, which shares either your email address or a private relay address Apple makes for you. Passwords are hashed by our authentication provider (Supabase); we cannot read them.",
      "Subscription and billing information. Checkout and card processing are handled by Stripe on our website, by the Apple App Store in the iPhone app, and by Google Play in the Android app. We store your subscription tier, billing status, and renewal date. If you subscribe in an app, we give the store your SaleLinx account ID (a random identifier, not your name or email) so the purchase can be matched to your account, and we store the identifier the store gives that purchase so we can check with the store whether it is still active. We do not receive or store card numbers.",
      "Listing content (optional). If you enable cloud sync or image backup, the listings you select (titles, descriptions, prices, attributes, and photos) are stored in our database and storage so you can restore and relist them. If you never enable these features, your listing data stays on your device.",
      "Linked marketplace accounts and stores. When you link a Depop or Vinted account or a Shopify store to SaleLinx, we store its user ID (for a store, the store's ID) and its username (for a store, the store's name) and when you linked it, so the extension can show which of your shops are linked and so each marketplace account or store is linked to only one SaleLinx account. Linking eBay is described next.",
      "eBay connection (optional). If you connect an eBay account, eBay gives us your eBay user ID, username and registration site, and access and refresh tokens that let SaleLinx act on your eBay listings. The keys SaleLinx uses to talk to eBay are held on our servers, so the eBay actions you take in the extension (loading your listings and sales, editing, ending, relisting or creating listings, uploading photos, reading view counts, reading and sending your eBay messages, and reading your eBay business policies and whether you sell as a business or private seller) pass through our servers to eBay. We do not keep the listing content of these requests unless you turn on cloud sync, and we never keep your eBay messages. If you save postage settings for crosslisting to eBay, including the postcode your items are sent from, we store them with your account. We keep the tokens until you unlink eBay, eBay tells us you have closed your eBay account, or you delete your SaleLinx account. eBay's own privacy notice covers what eBay does with your data.",
      "Shopify store (optional). If you link a Shopify store, the extension works with it the way it works with Depop and Vinted: in your Shopify admin, open and signed in in your browser, it makes the same requests the admin's own pages make. As you ask it to, it reads and changes your store's products and stock levels, uploads your listing photos to your store, and reads the store's name, currency, locations, sales channels and product category details: loading your products, editing them, crosslisting into or out of your store, and taking one off a product's stock when it sells elsewhere. These requests go from your browser to Shopify and do not pass through our servers. The extension never reads your store's customers or orders. We keep only the store's ID and name when you link it (described above), and your store's products only if you turn on cloud sync or backup, as with any listing. Shopify's own privacy policy covers what Shopify does with your data.",
      "Usage counters. We record counts of feature actions (for example crosslists per month or refreshes per day) so we can enforce the limits of your plan, understand which features are used, and investigate problems when you contact support. These are numbers only, not the content of the actions.",
      "Support messages. If you open a support ticket or email us, we keep the message and your email address so we can reply. Tickets submitted through the site also record your browser version (the user agent string) so we can reproduce technical problems.",
      "Extension settings. Preferences you set in the extension, such as bot pacing, your marketplace choice and any settings presets you name and save, are stored with your account so they follow you to other devices. They contain no listing, buyer or message content and are deleted with your account.",
      "Device sessions. To enforce the per-plan limit on how many devices use your account at the same time, the extension records a random identifier it generates for each install, your browser version (user agent string), and when that install was last active. This lets you (and us) see and manage your active devices; it does not identify you personally beyond linking to your account and is deleted when the account is deleted.",
      "On your phone. In the apps, you sign in to Depop and Vinted on their own pages, opened inside the app, and the cookies they set stay on your phone. Your SaleLinx sign-in is kept in your phone's secure storage (the iPhone Keychain or the Android Keystore). If you allow notifications, the app creates them on your phone itself.",
      "Referrals. If you take part in our referral program, we record the link between you and the people you refer, the status of each referral, and any reward amounts. If you refer others and the app offers a referral leaderboard, a display name and your number of successful referrals may be shown on it to other participants. The display name used is any name you have chosen for the leaderboard, otherwise your linked shop username, or failing that a neutral placeholder (never any part of your email address). A name you choose is visible to other participants, must be unique, and can be removed by us if it is offensive or misleading. The referral program and its conditions are described in our Referral Program Terms.",
      "Partner codes. If you subscribe with an affiliate partner's code, or after following their link (salelinx.com/p/...), we record that your account and Stripe customer came through that partner, and for each payment you make, the amount we received after Stripe's fee, so we can pay the partner their share. Partners never learn who you are: they only see numbers of customers, dates, plans and amounts. The link between your account and the partner is deleted with your account; the payment amounts are kept as accounting records without it. If you are a partner yourself, we keep your name, contact email, the commission we record for you and the payouts we make, with each payout's date and reference, as described in our Affiliate Program Terms. We do not store your bank details in our own systems: when we pay you through Stripe, you enter them on Stripe's own form and Stripe holds them; when we pay you by bank transfer, they are held only by our bank.",
      "Diagnostics from the extension. The extension reports anonymous technical counters to us: whether calls to marketplace endpoints succeeded or failed, how many times each feature's actions worked, failed or found nothing, and, when something in the extension crashes, where it happened and the class of error (for example the error type name, never the error message, your listings, or anything you typed). These reports contain no account identifier and cannot be linked to you; we use them to detect marketplace changes and fix bugs.",
      "Uninstall feedback. If you remove the extension, the page that opens invites you to tell us why. The survey is anonymous: it records only the reason you pick, an optional comment, the extension version, and its language. It is not linked to your account, email address, or IP address, so please do not put personal details in the comment box.",
      "Ratings. We sometimes ask some users, inside the extension, to rate SaleLinx out of five. Answering is optional, and you can close the question without answering. If you answer, we keep the stars you pick, any comment you write, the extension version and its language, and when you answered, with your account, so the SaleLinx team can see what is working and what to improve. Only the SaleLinx team reads them: we do not publish them or share them with anyone else.",
      "Approximate location. When you visit salelinx.com, our hosting provider (Vercel) derives a two-letter country code from your network address, and we use it to show prices in your likely currency and to suggest a language. If you are signed in, we also store the most recent country code with your account so we know which countries our customers are in. We do not store your network address for this or use the country for tracking or advertising.",
    ],
  },
  {
    heading: "Information the extension handles but does not send to us",
    paragraphs: [
      "To do its job, the extension reads and uses data from Depop and Vinted inside your browser, or inside the app on your phone: your session cookies and tokens, your listings, offers, orders, and conversations. If you link a Shopify store, it also reads your store's products and stock in your Shopify admin, using the security token on the admin's own page. This data is processed locally on your device.",
      "Except for the optional cloud features and the linked marketplace accounts described above, the category matching described next, and the label emails described under Order and buyer information, none of it is transmitted to SaleLinx servers. In particular, we never receive your Depop, Vinted or Shopify passwords, session cookies, or authentication tokens. eBay is the exception, described under eBay connection above.",
      "Category matching for crosslisting. When you crosslist a listing, the extension sends its title, description (each cut to 2,000 characters) and marketplace category to our servers, which work out the matching category on the other marketplace and send it back. When you crosslist to eBay, our servers also send up to the first 100 characters of the listing's title and category name to eBay's category suggestion service, so eBay can say which of its categories fits. That request uses SaleLinx's own eBay app credentials, not your eBay account, and carries no account identifier; eBay's privacy notice covers what eBay does with it. We process the text in memory to make the match and never store or log it; the only lasting record is a count of the crosslist against your plan's allowance.",
    ],
  },
  {
    heading: "Order and buyer information",
    paragraphs: [
      "When you use order features such as shipping labels, the extension reads details about your sales from the marketplace, including your buyer's name, username, and the delivery details printed on the shipping label. This information belongs to your buyers, and it is processed on your device: it is held in memory while you use the feature, is not saved to our servers, and is not included in cloud sync.",
      "If you connect eBay, eBay includes buyer details with each sale it returns when SaleLinx loads your eBay listings and sales, which can include the buyer's username and delivery details. Our servers discard those details in memory as soon as eBay's response arrives: they are not passed to the extension, logged or stored. SaleLinx uses only the item details of each sale, such as its title, price and photo.",
      "If you use Messages with eBay, your conversations with eBay members, including what they write, links to any photos they attach, their usernames and the replies and photos you send, pass through our servers between eBay and your device. Our servers hold them in memory only for as long as it takes to pass them on: they are not logged or stored, and they are not included in cloud sync. eBay also includes the member's email address, which our servers discard straight away without passing it on.",
      "If you use the email shipping labels feature, the label PDF (which contains the buyer details the carrier prints on the label) is sent through our servers and our email provider (Resend) solely to deliver it to the email address you choose. We do not store the PDF or the buyer details it contains after the email is sent.",
      "For your buyers' personal data, you are the data controller: you decide to fetch it from the marketplace and where to send it. SaleLinx acts only on your instructions, to deliver the email, to load your eBay sales, or to show and send your eBay messages. You are responsible for handling your buyers' details lawfully, for example not forwarding labels to people who have no business receiving them. The terms on which we process buyer data as your processor, including the subprocessors involved, are set out in our Data Processing Addendum at /legal/dpa.",
    ],
  },
  {
    heading: "What we do not collect",
    bullets: [
      "Your browsing history or activity on any site other than the Depop, Vinted and eBay pages and the Shopify admin where the extension works.",
      "Your marketplace or Shopify passwords, or your Depop, Vinted and Shopify session credentials.",
      "Your Shopify store's customers and orders.",
      "Advertising identifiers or analytics profiles for ad targeting.",
      "What you type into our calculators, including income. They run in your browser and send nothing to us. The copy link button on the fee calculator puts only that item's figures, never income, into the link it makes.",
    ],
  },
  {
    heading: "How we use your information",
    bullets: [
      "To provide and operate the service, including authentication, cloud sync, and restoring your data across devices.",
      "To enforce the usage limits of your subscription plan.",
      "To process subscription payments and manage your plan (via Stripe, Apple or Google, depending on where you subscribed).",
      "To send service emails such as email verification, password resets, payment issues, and replies to your support tickets (via Resend).",
      "To send occasional emails about SaleLinx itself, such as a reminder to start your free trial or an offer to come back after your plan ends. We ask whether you want these when you create your account, or the first time you sign in if you were never asked, and we only send them if you said yes. You can change your answer at any time under Email preferences on your account page, and every one of these emails has an unsubscribe link that takes effect immediately. We never send marketing about anyone else's products.",
      "To make sure each Depop, Vinted or eBay account, or Shopify store, is linked to only one SaleLinx account and gets only one free trial.",
      "To run our referral and affiliate programs: applying the discount from a referral or partner link or code, crediting the person or partner who brought you to SaleLinx, and paying partners their share of what we receive.",
      "To fix bugs and improve the product.",
    ],
    trailing: [
      "We do not sell personal data, and we never use it to advertise anyone else's products. If you accept Meta ads cookies on our website, Meta can use what it receives to choose the ads it shows you, as described in the Cookies section.",
    ],
  },
  {
    heading: "Chrome Web Store Limited Use disclosure",
    paragraphs: [
      "SaleLinx's use and transfer of information received from Google APIs and of data collected through the extension adheres to the Chrome Web Store User Data Policy, including its Limited Use requirements. Data collected by the extension is used only to provide and improve the features you can see in the extension, and is never sold, used for advertising, or used to determine creditworthiness.",
    ],
  },
  {
    heading: "Service providers",
    paragraphs: [
      "We use a small number of processors to run SaleLinx. Each receives only what it needs to perform its function:",
    ],
    bullets: [
      "Supabase: authentication, database, and file storage (account data, subscription status, usage counters, and cloud-synced listings and images).",
      "Stripe: subscription payments and invoicing, and paying our affiliate partners (Stripe collects and holds a partner's bank details when we pay them through Stripe).",
      "Apple (App Store and Sign in with Apple): payments for subscriptions bought in the iPhone app, and your sign-in if you choose Sign in with Apple. Apple handles your payment details under its own privacy policy.",
      "Google (Google Play): payments for subscriptions bought in the Android app. Google handles your payment details under its own privacy policy.",
      "Resend: transactional email delivery (account and support emails, and shipping label emails you choose to send, which can include label PDFs containing buyer delivery details).",
      "Vercel: hosting for the salelinx.com website, and Vercel Web Analytics, which counts page views without cookies (see the Cookies section).",
      "Google (Sign in with Google): if you choose to sign in with Google, Google processes your sign-in to authenticate you and shares your Google account email and basic profile with us. This happens only when you use the Google sign-in option, is necessary to provide that sign-in method, and is separate from analytics cookies and cookie consent.",
      "Google (Google Analytics): aggregated statistics about how the website is used, only if you consent to analytics cookies in the cookie banner.",
      "Google (Google Ads conversion measurement): confirmation that a visit or signup came from one of our own ads on Google, only if you consent to ad-measurement cookies in the cookie banner. We advertise SaleLinx on Google; we never show ads on salelinx.com. See the Cookies section for details.",
      "Meta (Meta Pixel): which pages of salelinx.com you visit, and that you signed up or started a subscription, only if you consent to Meta ads cookies in the cookie banner. Unlike the other companies in this list, Meta also uses this data for its own purposes. We and Meta are jointly responsible for collecting it and sending it to Meta; Meta alone is responsible for what it does with it afterwards, under its own privacy policy. See the Cookies section for details.",
    ],
    trailing: [
      "Depending on the provider, data may be processed in the United Kingdom, the European Union, or the United States, with appropriate safeguards in place for international transfers.",
    ],
  },
  {
    heading: "Data retention and deletion",
    paragraphs: [
      "We keep your account data for as long as your account exists. Cloud-synced listings and images can be removed at any time from within the extension, which deletes them from our storage.",
      "Support tickets and their replies are deleted 24 months after the ticket is closed.",
      "Ratings you give in the extension are deleted 24 months after you give them, or sooner if your account is deleted.",
      "If you subscribed through an affiliate partner, the link between your account and the partner is deleted with your account. Records of the commission and payouts on each payment are kept for 6 years after the end of the financial year they fall in, as accounting records, without that link. A partner's name and contact email are kept while they take part in the program, and can be removed on request after that.",
      "To delete your account and all associated data, use the Delete account section on your account page; deletion takes effect immediately. You can also email support@salelinx.com from your account email address and we will complete the deletion within 30 days. Either way, records we are legally required to keep (for example invoices) are retained.",
      "Deleting your account cancels a subscription bought on our website or through Google Play. We cannot cancel one bought through Apple: cancel it in your iPhone's Settings under your name > Subscriptions, or Apple will keep charging you. Apple and Google keep their own records of purchases made through them.",
      "When an account is deleted we keep, for 24 months, a one-way scrambled code made from its email address (never the address itself), with when the account was created and deleted, its plan, country and how you found us. This lets us keep a record of closed accounts and recognise an account that is deleted and created again to get around our trial rules. We cannot turn the code back into an email address.",
      "We also keep a one-way scrambled code made from each Depop, Vinted or eBay account or Shopify store that has been linked to SaleLinx (never its username or name), with no time limit and even after the SaleLinx account is deleted. It lets us recognise the same marketplace account or store if it is linked again, so that each one gets only one free trial.",
    ],
  },
  {
    heading: "Legal bases",
    paragraphs: [
      "Where UK GDPR or EU GDPR applies, we process your data on the following bases: performance of our contract with you (providing the service you signed up for, including authenticating you when you sign in with your email and password, with Google or with Apple), our legitimate interests (securing and improving the service, making sure each marketplace account gets only one free trial, crediting the person or affiliate partner who brought you to SaleLinx, and emailing you about SaleLinx, which you can object to at any time by unsubscribing or by switching it off on your account page), legal obligations (tax and accounting records), our contract with each affiliate partner (for the partner's own details and payouts), and your consent (optional analytics, ad-measurement and Meta ads cookies, which you can withdraw at any time via the Cookie settings link in the footer).",
    ],
  },
  {
    heading: "Your rights",
    paragraphs: [
      "You can ask us to access, correct, export, or delete the personal data we hold about you, or object to or restrict certain processing. Contact support@salelinx.com to exercise any of these rights. We respond within one month.",
      "If you believe we have mishandled your personal data, you can lodge a data protection complaint with us directly: email support@salelinx.com with the subject line 'Data protection complaint'. We will acknowledge your complaint within 30 days and tell you the outcome of our review.",
      "If you are in the UK or EU you also have the right to lodge a complaint with your supervisory authority (in the UK, the Information Commissioner's Office), whether or not you complain to us first.",
    ],
  },
  {
    heading: "Cookies",
    id: "cookies",
    paragraphs: [
      "salelinx.com sets a small number of first-party cookies. None of them track you across other sites, except the Meta ads cookies if you accept them:",
    ],
    bullets: [
      "Sign-in cookies (names starting sb-): keep you logged in to your account. Set by our authentication provider, Supabase, and refreshed while you stay signed in. Essential.",
      "slx_consent: records your cookie consent choice so we do not ask again. Kept for 6 months. Essential.",
      "NEXT_LOCALE: remembers the language you picked with the language switcher. Kept for 12 months. Preference.",
      "slx_ref: set only if you arrive through a referral share link (salelinx.com/r/...), and kept for up to 30 days so we can credit the person who referred you if you sign up. It contains only the referral code, is deleted on your first signed-in visit whether or not a referral is credited, and is not used for advertising or cross-site tracking.",
      "slx_aff: set only if you arrive through an affiliate partner's link (salelinx.com/p/...), and kept for up to 30 days so the partner's discount can be applied at checkout and the partner credited if you subscribe. It contains only the partner's code, is deleted on your first signed-in visit, and is not used for advertising or cross-site tracking. Following a referral link deletes it, and following a partner link deletes slx_ref, so only the last link you followed counts.",
      "Google Analytics cookies (_ga and _ga_..., optional, only with your consent): if you accept analytics cookies in our banner, Google Analytics sets these for up to 2 years to help us understand how visitors use the website, such as which pages are viewed and roughly where visitors come from. They are set only after you accept, and you can change your mind at any time via the Cookie settings link in the footer, which also removes them. Google processes this data on our behalf and it may be transferred to the United States with appropriate safeguards in place.",
      "Google Ads conversion cookies (names starting _gcl, optional, only with your consent): we advertise SaleLinx on Google, and if you accept ad-measurement cookies in our banner, Google sets these for up to 90 days so we can tell that a visit came from one of our own ads and measure whether our advertising works (for example, that an ad click led to a signup). We never show ads on salelinx.com, and we have configured these cookies for conversion measurement only, not for building advertising profiles of you or showing you personalised ads elsewhere. You can change your mind at any time via the Cookie settings link in the footer, which also removes them. Google processes this data on our behalf and it may be transferred to the United States with appropriate safeguards in place.",
      "Meta ads cookies (_fbp and _fbc, optional, only with your consent): we advertise SaleLinx on Facebook and Instagram, and if you accept Meta ads cookies in our banner, the Meta Pixel sets these for up to 90 days, and may keep the same ad-click identifier in your browser's local storage. It tells Meta the address of each page you visit on salelinx.com, that you signed up or started a subscription, and technical details such as your network address and browser, so we can measure whether our ads work. Meta can match this to your Facebook or Instagram account and use it to choose the ads you see on its services. We do not send Meta your name, email address, listings or anything you type, and we never send it the address of a page opened from an account confirmation or deletion link. You can change your mind at any time via the Cookie settings link in the footer, which also removes them from your browser. Meta may transfer this data to the United States with appropriate safeguards in place.",
      "How you found us: when you sign up on the website, we save with your account how you reached salelinx.com on that visit (for example the website or campaign that linked to us, or that you clicked one of our ads), the page you landed on, and whether you were on a phone, tablet or computer, so we can see which channels bring us customers. If you are in the UK, the EEA or Switzerland we only do this if you accept analytics or ad-measurement cookies. Elsewhere we do it without asking, store nothing on your device for it, and you can object by switching off Site stats in Cookie settings in the footer. It is deleted when you delete your account.",
      "slx_src (browser local storage, optional, only with your consent): if you accept analytics or ad-measurement cookies, we also keep the above in your browser between visits, so a signup days later is still credited to the visit that first brought you here. It is removed from your browser if you withdraw consent.",
    ],
    trailing: [
      "Site statistics without cookies: we count page views with Vercel Web Analytics so we can see which pages are useful and improve the website. It sets no cookies and stores nothing on your device. Vercel recognises a visit only from the request itself, discards that after 24 hours, and gives us aggregate counts (pages viewed, the website that linked to us, country, device type and browser), never anything that identifies you. We do not report sign-in, password reset or admin pages, and we drop query strings except campaign (utm_) tags. Because this is only used to improve the website, it does not need your consent, but you can object at any time: switch off Site stats in Cookie settings in the footer. We then store slx_stats_optout in your browser's local storage to remember that, and send nothing.",
      "We never show ads on salelinx.com, and we set no advertising or cross-site tracking cookies beyond the optional, consent-gated ad-measurement and Meta ads cookies described above.",
    ],
  },
  {
    heading: "Children",
    paragraphs: [
      "SaleLinx is not directed at children and requires you to meet the minimum age of the marketplaces it works with. We do not knowingly collect data from anyone under 16.",
    ],
  },
  {
    heading: "Changes to this policy",
    paragraphs: [
      "If we make material changes to this policy we will update this page and, where the change is significant, notify you by email or in the product. The date at the top shows when the policy was last revised.",
    ],
  },
];

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Legal.privacy" });
  return (
    <main className="home-page mx-auto w-full max-w-3xl px-6 py-16 text-ink">
      <h1 className="text-3xl font-[650] tracking-[-0.025em] rtl:tracking-normal sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-2 text-sm text-muted">
        Last updated: {LAST_UPDATED}
      </p>
      <p className="mt-6 text-sm text-muted">
        This policy is provided in English.
      </p>

      <LegalSections sections={SECTIONS} />
    </main>
  );
}
