import { LANDING_PAGES_DE } from './pages.de';
import { LANDING_PAGES_FR } from './pages.fr';
import { BASIC_LIMITS } from '@/lib/basic-plan';
import { TIER_PRICES } from '@/lib/pricing';
import type { PreviewImage } from '@/lib/site';

export type LandingPage = {
  slug: string;
  navLabel: string;
  footerLabel?: string;
  metaTitle: string;
  metaDescription: string;
  title: string;
  intro: string;
  steps: string[];
  points: { title: string; body: string }[];
  faq: { q: string; a: string }[];
  doc: { label: string; path: string };
  guides?: string[];
  // English text in the picture, so the French and German pages have none.
  image?: PreviewImage;
};

export const LANDING_PAGES: LandingPage[] = [
  {
    slug: 'crosslist',
    image: {
      src: '/og/crosslist.png',
      alt: 'The SaleLinx Crosslist tab with two Vinted listings picked to copy to Depop and eBay',
    },
    navLabel: 'Depop, Vinted and eBay crosslister',
    footerLabel: 'Crosslister',
    metaTitle: 'Crosslist between Depop, Vinted and eBay in one click',
    metaDescription:
      'Copy listings between Depop, Vinted and eBay in any direction, in bulk. Photos, title, price, size, brand and category carried over. Free plan, no card.',
    title: 'Crosslist between Depop, Vinted and eBay, in any direction',
    intro:
      'Pick listings on Depop, Vinted or eBay and copy them to your other shops in one click. No forms to fill in, and a batch can be any size.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Depop and Vinted. For eBay, connect your account once in Settings and keep a tab open on your eBay site while you copy to it.',
      'Open the Crosslist tab and pick where to copy From and To: Depop, Vinted or eBay, in any direction.',
      'Tick the listings you want. Switch the filter to Unlinked to hide anything you have already crosslisted, so nothing is copied twice.',
      'Check each item in the review step, then click Crosslist. Every copy is saved as a draft, on eBay too, unless you switch on Post straight away. SaleLinx shows you eBay\'s fee before anything goes live there.',
    ],
    points: [
      {
        title: 'Categories, sizes and item specifics mapped for you',
        body: 'Depop, Vinted and eBay use different category trees, size systems and condition labels, and eBay also asks for item specifics. SaleLinx translates each one, fills in the specifics, and converts the price if your shops use different currencies. If eBay would still refuse an item, its row shows a Fill in button for what is missing.',
      },
      {
        title: 'Sold on one, taken down on the others',
        body: 'On Pro and Business, each copy is linked to its original. When the item sells on Depop, Vinted or eBay, SaleLinx takes the other listings down so you do not sell it twice. It checks every few minutes while Chrome is open, so it is not instant.',
      },
      {
        title: 'Bulk-move a whole shop',
        body: 'Moving an existing catalogue across? Switch the filter to Unlinked, select everything and run it in one pass.',
      },
    ],
    faq: [
      {
        q: 'Can I crosslist from Vinted to Depop, or from eBay to Vinted?',
        a: 'Yes. Pick any marketplace as From and any other as To, and the Swap button flips them, so every direction between Depop, Vinted and eBay uses the same tool.',
      },
      {
        q: 'How does crosslisting to eBay work?',
        a: 'Connect your eBay account once in Settings and keep a tab open on your eBay site, signed in. Copies are saved as eBay drafts. If you switch on Post straight away, they go live as fixed-price listings, and SaleLinx first shows eBay\'s fee and a Fill in button for anything eBay would refuse.',
      },
      {
        q: 'Will my photos lose quality?',
        a: 'No. The original photo files are uploaded to the other marketplace, not screenshots.',
      },
      {
        q: 'How much does the crosslister cost?',
        a: 'You can start free: the Basic plan includes a few crosslists a month and needs no card. Paid plans start at £7.99 a month with a 14-day free trial, and the pricing page shows euros and dollars too. Taking listings down when an item sells is on Pro and Business.',
      },
      {
        q: 'Is there a limit on how many items I can crosslist?',
        a: 'Each plan includes a monthly crosslist allowance, shown on the pricing page. Crosslists into or out of eBay count the same as any other. Within that, there is no limit on batch size.',
      },
    ],
    doc: { label: 'Crosslist guide', path: '/docs/inventory/crosslist' },
    guides: [
      'crosslist-vinted-to-ebay',
      'crosslist-vinted-to-depop',
      'best-crosslisting-apps-uk',
      'depop-vs-vinted-uk',
    ],
  },
  {
    slug: 'vinted-to-ebay',
    navLabel: 'Vinted to eBay crosslister',
    footerLabel: 'Vinted to eBay',
    metaTitle: 'Crosslist from Vinted to eBay in bulk',
    metaDescription:
      'Copy your Vinted listings to eBay UK in bulk. Photos, size, brand and condition carried over, eBay category and item specifics filled in, fees shown first.',
    title: 'Crosslist your Vinted listings to eBay',
    intro:
      'Copy your Vinted listings to eBay without retyping them. The eBay category, item specifics and photos are filled in, and you see eBay\'s fee before anything is posted.',
    steps: [
      'Install the SaleLinx Chrome extension, sign in to Vinted and connect your eBay account once in Settings. Keep a tab open on both sites.',
      'Open the Crosslist tab and set From to Vinted and To to eBay.',
      'Tick the listings you want. The Unlinked filter hides anything already on eBay.',
      'Check each item in the review step, then click Crosslist. The copies are saved as eBay drafts. Switch on Post straight away to list them live at a fixed price, once you have seen eBay\'s fee.',
    ],
    points: [
      {
        title: 'Item specifics filled in for you',
        body: 'eBay asks for brand, colour, size, department and more. SaleLinx fills them in from the Vinted listing, and a row eBay would still refuse gets a Fill in button for what is missing.',
      },
      {
        title: 'Postage set once',
        body: 'SaleLinx uses your eBay business policies or the postage your eBay listings share. If there is nothing to go on, it asks once for your postage, returns and item postcode and remembers them.',
      },
      {
        title: 'Works the other way too',
        body: 'Pick eBay as From and Vinted as To to bring eBay stock onto Vinted. Copies to Vinted are saved as drafts for you to check and post.',
      },
    ],
    faq: [
      {
        q: 'Does eBay need a tab open?',
        a: 'Yes, while you copy to it. eBay drafts are saved through your eBay site, so keep a tab open there, signed in, and one on Vinted. If one is missing, the Crosslist tab offers a button to open it.',
      },
      {
        q: 'Will eBay charge me for the listings?',
        a: 'That depends on your eBay account. Private sellers in the UK get free listings and pay no selling fee; business sellers pay eBay\'s fees. SaleLinx shows the fee eBay quotes for each item before you post.',
      },
      {
        q: 'Does SaleLinx see my eBay password?',
        a: 'No. You sign in on eBay\'s own page and can remove SaleLinx\'s access from your eBay account at any time.',
      },
    ],
    doc: { label: 'Crosslist guide', path: '/docs/inventory/crosslist' },
    guides: ['crosslist-vinted-to-ebay', 'ebay-item-specifics', 'ebay-fees-uk'],
  },
  {
    slug: 'depop-to-ebay',
    navLabel: 'Depop to eBay crosslister',
    footerLabel: 'Depop to eBay',
    metaTitle: 'Crosslist from Depop to eBay in bulk',
    metaDescription:
      'Move your Depop shop onto eBay UK without retyping it. SaleLinx maps the category, fills eBay item specifics, uploads the photos and shows eBay fees first.',
    title: 'Crosslist your Depop listings to eBay',
    intro:
      'Put your Depop shop on eBay in one pass. Titles, categories and sizes are turned into what eBay asks for.',
    steps: [
      'Install the SaleLinx Chrome extension, sign in to Depop and connect your eBay account once in Settings. Keep a tab open on both sites.',
      'Open the Crosslist tab and set From to Depop and To to eBay.',
      'Tick the listings you want, or switch the filter to Unlinked and select the whole shop.',
      'Check each item in the review step, then click Crosslist. The copies are saved as eBay drafts. Switch on Post straight away to list them live at a fixed price, once you have seen eBay\'s fee.',
    ],
    points: [
      {
        title: 'Depop categories mapped to eBay\'s',
        body: 'SaleLinx picks the eBay category from the title and the Depop category, and carries the size, brand, condition and colour across as eBay item specifics.',
      },
      {
        title: 'Original photos',
        body: 'The original photo files are uploaded to eBay, not screenshots, so nothing loses quality.',
      },
      {
        title: 'Every copy linked',
        body: 'On Pro and Business, each eBay copy is linked to its Depop original, so the Unlinked filter always shows what is still left to move.',
      },
    ],
    faq: [
      {
        q: 'Can I crosslist from eBay to Depop instead?',
        a: 'Yes. Swap From and To. Copies to Depop are saved as drafts for you to check and post.',
      },
      {
        q: 'What if eBay needs a detail my Depop listing does not have?',
        a: 'The review step flags the item before anything is posted, and its Fill in button lets you add the missing detail, usually a size or department.',
      },
      {
        q: 'How many items can I crosslist?',
        a: 'Each plan includes a monthly crosslist allowance, shown on the pricing page, and there is no limit on batch size within it.',
      },
    ],
    doc: { label: 'Crosslist guide', path: '/docs/inventory/crosslist' },
    guides: ['ebay-item-specifics', 'ebay-fees-uk', 'depop-vs-vinted-uk'],
  },
  {
    slug: 'vinted-to-depop',
    image: {
      src: '/og/crosslist.png',
      alt: 'The SaleLinx Crosslist tab copying Vinted listings to Depop, with eBay connected too',
    },
    navLabel: 'Vinted to Depop crosslister',
    footerLabel: 'Vinted to Depop',
    metaTitle: 'Crosslist from Vinted to Depop in bulk',
    metaDescription:
      'Copy your Vinted listings to Depop in bulk, or Depop to Vinted. Photos, price, size, brand and category carried over, saved as drafts. Free plan, no card.',
    title: 'Crosslist your Vinted listings to Depop, or back',
    intro:
      'To copy Vinted listings to Depop with SaleLinx, tick the ones you want, check them and click Crosslist. SaleLinx maps each one to Depop\'s categories, sizes and conditions, uploads the original photos and saves the copy on Depop as a draft for you to post. The same tool copies Depop listings to Vinted.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Vinted and Depop. Keep a tab open on each while it copies.',
      'Open the Crosslist tab and set From to Vinted and To to Depop.',
      'Tick the listings you want. The Unlinked filter hides anything already linked to a Depop copy.',
      'Check each item in the review step, then click Crosslist. The copies are saved as Depop drafts, unless you switch on Post straight away.',
    ],
    points: [
      {
        title: 'Vinted details translated for Depop',
        body: 'The two sites use different categories, sizes, conditions and colours, so SaleLinx maps each one across. Depop has no title field, so your Vinted title becomes the first line of the Depop description. A brand Depop does not list is set to Other, for you to change on the draft.',
      },
      {
        title: 'Drafts you can finish for Depop buyers',
        body: 'Depop buyers search with style words. Before you post a draft, check the shipping, add measurements and a style, and put up to five hashtags in the description.',
      },
      {
        title: 'Depop to Vinted works the same way',
        body: 'Press the Swap button to copy in the other direction. Those copies are saved as Vinted drafts. Vinted has no hashtag field, so turn the useful ones into plain words.',
      },
    ],
    faq: [
      {
        q: 'Can I list the same item on Vinted and Depop?',
        a: 'Yes, as long as you take it down on one when it sells on the other. Vinted allows one Vinted listing per item, and a Vinted listing must not mention other sites. On Pro and Business, SaleLinx takes the linked copy down for you after a sale.',
      },
      {
        q: 'Does it work with Vinted and Depop in the US?',
        a: 'Yes. SaleLinx works on vinted.com as well as vinted.co.uk and Vinted\'s other country sites, and with Depop shops in the US and UK. If your two shops use different currencies, the price is converted at the day\'s rate.',
      },
      {
        q: 'Can I crosslist from Vinted to Depop for free?',
        a: `Yes. The free Basic plan includes ${BASIC_LIMITS.crosslists_per_month} crosslists a month and needs no card. Paid plans start at ${TIER_PRICES.starter.gbp} a month (${TIER_PRICES.starter.usd} in the US), with a 14-day free trial, and raise the allowance.`,
      },
      {
        q: 'Can I do it from my phone?',
        a: 'Yes. The SaleLinx app for iPhone and Android has the Crosslist tab too, on the same account and plan. On iPhone, keep the app open until the batch finishes.',
      },
      {
        q: 'Does Vinted allow crosslisting apps?',
        a: 'Vinted\'s terms restrict external software tools unless Vinted has authorised them, and that includes SaleLinx. Read the current terms before you use any app on your Vinted account, and keep what you do there to what a person would do by hand. SaleLinx is not affiliated with Vinted or Depop.',
      },
    ],
    doc: { label: 'Crosslist guide', path: '/docs/inventory/crosslist' },
    guides: ['crosslist-vinted-to-depop', 'best-crosslisting-apps-us', 'depop-vs-vinted-uk'],
  },
  {
    slug: 'ebay-bulk-edit',
    navLabel: 'eBay bulk editor',
    metaTitle: 'Bulk edit eBay listings: prices, titles and photos',
    metaDescription:
      'Edit many eBay listings at once. Change prices by an amount or a percent, rewrite titles and descriptions, swap photos, and end or relist in one save.',
    title: 'Bulk edit your eBay listings',
    intro:
      'eBay\'s own editor opens one listing at a time. Here you select a batch, change them together and send every change to eBay in one save.',
    steps: [
      'Install the SaleLinx Chrome extension and connect your eBay account once in Settings.',
      'Open My Listings and filter to eBay. Your active listings, and those sold or ended in the last 60 days, are listed.',
      'Select the listings and click Edit. Change each card by hand, or open Bulk Edit to apply one change to all of them.',
      'Click Save Changes. The edits are sent straight to eBay.',
    ],
    points: [
      {
        title: 'Price changes by amount or percent',
        body: 'Set a new price, or raise or lower prices by a fixed amount or a percentage across the whole selection.',
      },
      {
        title: 'Every field on one card',
        body: 'Each eBay card has the title, description, price, quantity, photos, category, condition, item specifics and offer settings.',
      },
      {
        title: 'End and relist from the same editor',
        body: 'Unlist ends an active listing, and an ended listing can be put back on sale with Relist.',
      },
    ],
    faq: [
      {
        q: 'Can I set a minimum offer on eBay listings?',
        a: 'Yes. Each card has Allow offers with a Minimum offer, and business sellers can also set an auto-accept price.',
      },
      {
        q: 'Does it show what the buyer pays?',
        a: 'For private sellers on eBay UK, each card shows a Buyer will pay figure with eBay\'s Buyer Protection fee added.',
      },
      {
        q: 'How often does SaleLinx check eBay for changes?',
        a: 'At most every 15 minutes. The eBay refresh button fetches your listings straight away.',
      },
    ],
    doc: { label: 'My Listings guide', path: '/docs/inventory/listings' },
    guides: ['ebay-item-specifics', 'ebay-fees-uk'],
  },
  {
    slug: 'create-listing',
    navLabel: 'Create listing on Depop, Vinted and eBay',
    footerLabel: 'Create listing',
    metaTitle: 'Create one listing for Depop, Vinted and eBay',
    metaDescription:
      'Write a listing once and make it on Depop, Vinted and eBay in one go. Add photos and details, pick your shops, and the category and size are matched.',
    title: 'Create one listing for Depop, Vinted and eBay',
    intro:
      'Add photos and details once and pick your shops. The listing is made on each one, with the category and size matched for you.',
    steps: [
      'Open My Listings and click Create listing, then pick your marketplaces under Where to list.',
      'Add photos and fill in the title, description, category, price, condition, brand, colour and size.',
      'Check the category each marketplace matched, then click Create listings. They are made as drafts for you to check.',
    ],
    points: [
      {
        title: 'One form for every shop',
        body: 'Pick the category and size once. They are matched on your other marketplaces, and Edit lets you correct any of them.',
      },
      {
        title: 'Auto-fill from a photo',
        body: 'Auto-fill reads your first photo and fills in the title, description, brand, colours and category. It only fills empty fields.',
      },
      {
        title: 'Backed up and linked',
        body: 'On a plan with cloud sync, the new listings are backed up and linked together, so a sale on one updates the others.',
      },
    ],
    faq: [
      {
        q: 'How many photos can I add?',
        a: 'Depop takes up to 8 photos, Vinted 20 and eBay 24. A marketplace that takes fewer than you added gets the first ones.',
      },
      {
        q: 'Are the listings posted straight away?',
        a: 'Only if you switch Save as drafts off. Then eBay goes live straight away, and Depop and Vinted are posted once they are made.',
      },
      {
        q: 'What if one marketplace fails?',
        a: 'The form shows which one and why, with a Try again button that makes only what is missing.',
      },
      {
        q: 'Does it use my crosslist allowance?',
        a: 'The first marketplace a listing is made on is free. Each further one counts as a crosslist from your monthly allowance.',
      },
      {
        q: 'Which plans include it?',
        a: 'Every plan, including the free Basic plan, and Auto-fill comes with it.',
      },
    ],
    doc: { label: 'My Listings guide', path: '/docs/inventory/listings' },
  },
  {
    slug: 'ai-auto-fill',
    navLabel: 'AI auto-fill for Depop, Vinted and eBay listings',
    footerLabel: 'AI auto-fill',
    metaTitle: 'Fill in Depop, Vinted and eBay listings from a photo',
    metaDescription:
      'Add a photo and Auto-fill writes the title, description, brand, colours and category for your Depop, Vinted and eBay listing. It only fills empty fields.',
    title: 'Fill in Depop, Vinted and eBay listings from a photo',
    intro:
      'Add a photo and click Auto-fill. The title, description, brand, colours and category are filled in for you, ready to check and list on every shop.',
    steps: [
      'Open My Listings and click Create listing, then add your photos.',
      'Click Auto-fill beside the form\'s title. It reads your first photo and fills in the empty fields.',
      'Check what it filled in, add the price, condition and size, then click Create listings.',
    ],
    points: [
      {
        title: 'Five fields from one photo',
        body: 'Auto-fill reads your first photo and fills in the title, description, brand, colours and category.',
      },
      {
        title: 'What you typed stays',
        body: 'It only fills empty fields, so anything you wrote yourself is left as it is.',
      },
      {
        title: 'eBay item specifics too',
        body: 'With eBay picked and a category set, it also fills in the item specifics eBay asks for.',
      },
    ],
    faq: [
      {
        q: 'Which photo does it read?',
        a: 'The first photo you added.',
      },
      {
        q: 'Does it overwrite what I typed?',
        a: 'No. It only fills empty fields.',
      },
      {
        q: 'What does it need to work?',
        a: 'A Depop tab open in the same browser, or eBay picked with a category set.',
      },
      {
        q: 'Which plans include it?',
        a: 'Every plan, including the free Basic plan. It is part of Create listing.',
      },
    ],
    doc: { label: 'My Listings guide', path: '/docs/inventory/listings' },
  },
  {
    slug: 'csv-import',
    navLabel: 'CSV import for Depop and Vinted',
    footerLabel: 'CSV import',
    metaTitle: 'CSV import for Depop and Vinted listings',
    metaDescription:
      'Bring an inventory in from a Shopify, dotb or SaleLinx CSV export and make it into Depop or Vinted listings, without retyping each one.',
    title: 'Import a CSV of your stock to Depop or Vinted',
    intro:
      'Moving from another tool or a Shopify store? Upload the export and each row becomes a Depop or Vinted listing, without retyping.',
    steps: [
      'Open My Listings, click the CSV button and choose Import CSV.',
      'Pick your file and check the preview: the format it found, how many items, and the first five rows.',
      'Pick Vinted or Depop, leave Save as Draft ticked, and click Start Import.',
    ],
    points: [
      {
        title: 'Reads the format for you',
        body: 'Shopify, dotb and SaleLinx exports are recognised from their column headers, so there are no fields to map by hand.',
      },
      {
        title: 'Drafts by default',
        body: 'Save as Draft is on to start with, so you can finish the details on the marketplace before anything goes live.',
      },
      {
        title: 'One bad row never stops the rest',
        body: 'A row the marketplace turns down counts as failed and the import moves on to the next. Stop halts it part-way.',
      },
    ],
    faq: [
      {
        q: 'Which files does it read?',
        a: 'A Shopify product export, a dotb export, or the file made by Export All in SaleLinx, up to 20 MB.',
      },
      {
        q: 'Does it post to eBay?',
        a: 'No. CSV import posts to Depop or Vinted.',
      },
      {
        q: 'Will the listings be complete?',
        a: 'Not always. Most exports leave out details the marketplace needs, such as the category and size, so expect to finish some listings by hand. A dotb file going to Vinted needs the least tidying up.',
      },
      {
        q: 'Which plans include it?',
        a: 'Every plan. Imported listings do not count against your monthly crosslist allowance.',
      },
    ],
    doc: { label: 'CSV import guide', path: '/docs/inventory/csv-import' },
  },
  {
    slug: 'my-listings',
    navLabel: 'Depop, Vinted and eBay inventory manager',
    footerLabel: 'Inventory manager',
    metaTitle: 'Manage Depop, Vinted and eBay listings in one grid',
    metaDescription:
      'See every Depop, Vinted and eBay listing in one grid. Search, filter, sort and select in bulk, or create one new listing on all three shops at once.',
    title: 'Manage your Depop, Vinted and eBay listings in one place',
    intro:
      'Search, filter and sort your whole catalogue in one grid. Select listings to act on them in bulk, or create one new listing on several shops at once.',
    steps: [
      'Install the SaleLinx Chrome extension and open your Depop or Vinted shop in a tab. For eBay, connect your account once in Settings.',
      'Open My Listings. The grid fills in with your listings, and a status above it shows how long ago each marketplace was read.',
      'Search by title or brand, filter by marketplace or status, and click a column header to sort.',
      'Select listings to edit, discount, crosslist, link, export or delete them together, or click Create listing to post one new item to several marketplaces.',
    ],
    points: [
      {
        title: 'One row for one item',
        body: 'Linked listings share a single row, with a line for each marketplace they are on, so the same jacket on Depop, Vinted and eBay is not three rows to keep track of.',
      },
      {
        title: 'Filters you can save',
        body: 'Stack the marketplace, status and linked filters with rules such as age in days or number of likes, then save the view as a preset. Older than 30 days with two likes or fewer finds the listings nobody is interested in.',
      },
      {
        title: 'Always know how fresh it is',
        body: 'Each marketplace shows when it was last read, in green, amber or red. When something needs fixing, the status becomes a one-click fix such as Open tab, Reload or Log in.',
      },
    ],
    faq: [
      {
        q: 'Where do my listings come from?',
        a: 'SaleLinx reads Depop and Vinted through your open marketplace tabs, and eBay straight from eBay once your account is linked. If the grid is empty the first time, browse your shop on Depop or Vinted and it fills in.',
      },
      {
        q: 'Does the search look through Depop, Vinted or eBay?',
        a: 'No. It matches the title and brand of the listings already in SaleLinx, and narrows the grid as you type.',
      },
      {
        q: 'Can I make a new listing from here?',
        a: 'Yes. Create listing makes one new listing on any of Depop, Vinted and eBay in one go. You pick the category and size once and SaleLinx matches them on the other marketplaces. The first marketplace is free, and each further one counts as a crosslist.',
      },
      {
        q: 'Does updating the grid bump my listings?',
        a: 'No. Updating only changes what SaleLinx knows about your listings. To move listings up the search feed, use the Refresh tab.',
      },
    ],
    doc: { label: 'My Listings guide', path: '/docs/inventory/listings' },
  },
  {
    slug: 'bulk-edit',
    navLabel: 'Depop, Vinted and eBay bulk editor',
    footerLabel: 'Bulk editor',
    metaTitle: 'Bulk edit Depop, Vinted and eBay listings at once',
    metaDescription:
      'Change prices, titles, descriptions and photos on a whole batch of Depop, Vinted and eBay listings at once. Raise or lower prices by an amount or a percent.',
    title: 'Bulk edit your Depop, Vinted and eBay listings',
    intro:
      'Select listings and make the same change to all of them: price, title, description or photos. Edits are sent in the background while you keep working.',
    steps: [
      'Open My Listings and select the listings you want to change. Click a row, Shift-click a range, or tick the header to take the whole page.',
      'Click Edit. Each listing opens as a card you can change by hand.',
      'Click Bulk Edit, pick a field such as Price, Description, Brand or Condition, and enter the new value. Apply changes the cards you ticked, and All changes every card.',
      'Check the cards and click Queue edits. SaleLinx sends each change to its marketplace in the background.',
    ],
    points: [
      {
        title: 'Prices by amount or percent',
        body: 'Set a price, or increase or decrease prices by an amount or a percentage. A card whose price would fall to zero or below is left alone.',
      },
      {
        title: 'Changes only land where they fit',
        body: 'Each marketplace takes different fields, so a bulk change skips the cards it does not apply to. Title skips Depop cards, where the first line of the description is the title, and Quantity skips Vinted cards.',
      },
      {
        title: 'Photos in bulk too',
        body: 'Rotate, flip, crop or brighten one photo, or open Bulk Edit Photos to make the same adjustment to every photo on the cards you picked.',
      },
    ],
    faq: [
      {
        q: 'Can I edit eBay listings too?',
        a: 'Yes. An eBay card has the title, description, price, quantity, photos, category, condition and item specifics, and bulk changes to eBay cards cover Price, Title, Description, Quantity and Allow offers. Auctions cannot be edited in SaleLinx.',
      },
      {
        q: 'Which listings cannot be edited?',
        a: 'Sold listings, listings Vinted is still reviewing and reserved Vinted listings. They are left out of the editor, with a note saying why.',
      },
      {
        q: 'Can I put a batch of Depop listings on sale?',
        a: 'Yes. Discount puts every active Depop listing you selected on sale with Depop\'s own discount, from 1 to 95 percent, so buyers see the original price struck through. Vinted has no per-item discount, so Vinted listings are left out.',
      },
      {
        q: 'Do I have to keep the panel open while edits run?',
        a: 'No. Edits run in the background, one listing at a time, with progress shown in the job queue. You can keep working or close the panel.',
      },
    ],
    doc: { label: 'Bulk editor guide', path: '/docs/inventory/bulk-editor' },
  },
  {
    slug: 'shop-designer',
    navLabel: 'Depop shop designer',
    footerLabel: 'Shop designer',
    metaTitle: 'Depop shop designer: rearrange your shop by dragging',
    metaDescription:
      'Drag your Depop listings into the order you want, preview the shop on mobile and desktop, then apply the layout in one go. Put featured pieces first.',
    title: 'Rearrange your Depop shop by dragging',
    intro:
      'Drag your Depop listings into the order you want, then apply it in one click. Put featured pieces first and bring older stock back up.',
    steps: [
      'Install the SaleLinx Chrome extension and keep a Depop tab open.',
      'Open the Shop Designer tab. It loads your active listings from Depop in the order your shop shows them now, as a mobile preview and a desktop preview side by side.',
      'Drag any listing to a new spot, or use Bring to top and Bring to bottom. Reset puts everything back.',
      'Click Apply Layout. A progress bar shows how far it has got, and when it is done the designer reloads your shop so you can check the result.',
    ],
    points: [
      {
        title: 'See it the way a buyer does',
        body: 'Both previews show your profile picture, bio and follower counts above the grid, and a change in one shows in both.',
      },
      {
        title: 'Moving a listing up is quick',
        body: 'Bringing one listing to the top re-saves just that listing, so featuring a new piece stays quick even in a large shop.',
      },
      {
        title: 'Carry on while it works',
        body: 'You can close the panel and keep browsing while a layout is applied, as long as the Depop tab stays open.',
      },
    ],
    faq: [
      {
        q: 'Does it work on Vinted or eBay?',
        a: 'No. Shop Designer is for Depop only, and it arranges active listings in one flat order.',
      },
      {
        q: 'How long does applying a layout take?',
        a: 'Each listing that moves takes several seconds, so a big rearrangement can take a while. Moving a listing down takes longer than moving one up, because every listing that should sit above it has to be re-saved.',
      },
      {
        q: 'Will my layout stay as it is?',
        a: 'Until something else saves a listing. A new listing, an edit or a refresh puts that listing at the top of your shop, and you can apply your layout again after that.',
      },
      {
        q: 'Does applying a layout use my refresh allowance?',
        a: 'No. The listings that move get a fresh last edited time, but applying a layout does not use your daily refresh allowance.',
      },
      {
        q: 'Which plans include it?',
        a: 'Starter, Pro and Business, and the 14-day free trial.',
      },
    ],
    doc: { label: 'Shop Designer guide', path: '/docs/inventory/shop-designer' },
  },
  {
    slug: 'link-listings',
    navLabel: 'Link Depop, Vinted and eBay listings',
    footerLabel: 'Link listings',
    metaTitle: 'Link the same item across Depop, Vinted and eBay',
    metaDescription:
      'Link listings for the same item across Depop, Vinted and eBay. SaleLinx suggests the matches, and when one sells it takes the others down.',
    title: 'Link the same item across Depop, Vinted and eBay',
    intro:
      'Link the listings that are the same item. When it sells on one shop, the others are taken down, so it does not sell twice.',
    steps: [
      'Open the Linking tab with a Depop tab and a Vinted tab open. eBay needs no tab once your account is connected.',
      'Click a listing in any column. The other columns re-sort by match score, with a green badge on the likely matches.',
      'Click the matching listing in another column, check the photos, titles and prices side by side, and click Link.',
      'Or open Recommended links to see every very close match at once, and link them one by one or all together.',
    ],
    points: [
      {
        title: 'Matches found for you',
        body: 'The match score compares the two titles, ignores filler words such as vintage or new, and gets a small boost when the prices are close. Treat a green badge as a strong suggestion to check, not as proof.',
      },
      {
        title: 'One sells, the others come down',
        body: 'When a linked listing sells, SaleLinx sets the Depop copy to sold out, hides the Vinted copy and ends the eBay one.',
      },
      {
        title: 'One row in My Listings',
        body: 'Linked listings show as a single row with a line for each marketplace, and the Linked filter finds them.',
      },
    ],
    faq: [
      {
        q: 'How quickly are the other listings taken down?',
        a: 'SaleLinx notices a sale on its next check, about every 5 minutes for Depop and Vinted and about every 15 for eBay, so another buyer could still buy the item in between. It runs while Chrome is open with SaleLinx running, and checking Depop and Vinted needs one of their tabs open.',
      },
      {
        q: 'Do I need to link listings I crosslisted?',
        a: 'No. A crosslist links the original and the new copy for you unless you switch that off. Use the Linking tab for items you listed on more than one marketplace yourself.',
      },
      {
        q: 'Can one item be linked on all three marketplaces?',
        a: 'Yes. An item can be linked on two of Depop, Vinted and eBay, or on all three.',
      },
      {
        q: 'Which plans include linking?',
        a: 'Pro and Business. The link is stored on your cloud backups, which are part of the same plans.',
      },
    ],
    doc: { label: 'Linking guide', path: '/docs/automate/linking' },
  },
  {
    slug: 'depop-auto-refresh',
    navLabel: 'Depop auto refresh',
    footerLabel: 'Auto refresh',
    metaTitle: 'Depop auto refresh: bump your listings to the top',
    metaDescription:
      'Refresh your Depop listings automatically so they re-enter the newest feed. Same price, photos and words, shop order kept. Runs on a schedule.',
    title: 'Refresh your Depop listings automatically',
    intro:
      'Depop shows newer listings first. A refresh re-saves yours exactly as they are, so each one moves back to the top, by hand or on a schedule.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Depop.',
      'Open the Refresh tab and tick the listings you want to bump, or select all.',
      'Click Refresh, or switch on the scheduler and pick how often it runs.',
    ],
    points: [
      {
        title: 'Nothing changes for the buyer',
        body: 'The listing is saved back with the exact same details. Only its timestamp moves, which is what Depop uses to rank fresh content.',
      },
      {
        title: 'Your shop order is kept',
        body: 'A naive refresh flips your shop upside down. SaleLinx refreshes in reverse, so the order you arranged is the order buyers see.',
      },
      {
        title: 'Paced like a person',
        body: 'Each refresh has a short randomised pause, so the activity looks like you editing through the website.',
      },
    ],
    faq: [
      {
        q: 'How often should I refresh my Depop shop?',
        a: 'Most sellers run a full refresh once or twice a day. The scheduler lets you choose anything from every 4 hours to every 24 hours.',
      },
      {
        q: 'Does refreshing work on Vinted?',
        a: 'Vinted has no equivalent bump, so for Vinted use Relist or Price Drops, which both put an item back in front of buyers.',
      },
    ],
    doc: { label: 'Refresh guide', path: '/docs/inventory/refresh' },
    guides: ['best-time-to-post-on-vinted', 'depop-vs-vinted-uk'],
  },
  {
    slug: 'relist-depop-vinted',
    image: {
      src: '/og/relist.png',
      alt: 'The SaleLinx Relist tab with three Depop and Vinted listings picked to relist',
    },
    navLabel: 'Bulk relist tool',
    metaTitle: 'Bulk relist on Depop and Vinted',
    metaDescription:
      'Relist stale Depop and Vinted items as brand-new listings in bulk. Photos are subtly adjusted to avoid duplicate flags, and the original is removed for you.',
    title: 'Bulk relist your Depop and Vinted listings',
    intro:
      'Give a stale listing a fresh start. SaleLinx posts a new copy with the same details, then deletes the old one, so the item shows as new stock.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Depop or Vinted.',
      'Open the Relist tab and select the listings that have gone quiet.',
      'Click Relist. SaleLinx posts each new copy first and only removes the original once the new one is live.',
    ],
    points: [
      {
        title: 'Avoids duplicate detection',
        body: 'Marketplaces spot reused photos. SaleLinx trims, nudges the colour balance and reorders photos just enough to read as new, without changing how they look.',
      },
      {
        title: 'Safe order of operations',
        body: 'Post first, delete second. If anything fails part way, your original listing is still live.',
      },
      {
        title: 'Works on Depop and Vinted',
        body: 'One tool relists on either marketplace, from the same panel.',
      },
    ],
    faq: [
      {
        q: 'Is relisting better than refreshing?',
        a: 'Refreshing is lighter and suits items that are still getting views. Relisting suits items that have gone completely quiet.',
      },
      {
        q: 'Do I lose my likes when I relist?',
        a: 'Yes. A relist is a new listing, so likes and views on the old one do not carry over.',
      },
    ],
    doc: { label: 'Relist guide', path: '/docs/inventory/relist' },
    guides: ['how-to-relist-on-vinted', 'vinted-bump-cost-and-does-it-work'],
  },
  {
    slug: 'depop-vinted-follow-bot',
    navLabel: 'Follow bot',
    metaTitle: 'Depop and Vinted follow bot',
    metaDescription:
      'Grow your Depop and Vinted audience: follow the followers of shops in your niche, your buyers and reviewers, and bulk unfollow, all from one tab.',
    title: 'A follow bot for Depop and Vinted',
    intro:
      'Every follow sends a notification, and notifications bring people to your shop. Follow the followers of shops in your niche, and bulk unfollow later.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Depop or Vinted.',
      'Browse to the profile of a shop in your niche, then open the Grow tab.',
      'Choose Followers or Following and start the run. Progress shows live in the panel.',
    ],
    points: [
      {
        title: 'Target buyers who already shop your style',
        body: 'Following the audience of a similar shop puts you in front of people who already buy what you sell.',
      },
      {
        title: 'Follow your own buyers and reviewers',
        body: 'On Depop, follow everyone who has bought from you or reviewed you, to stay in their feed for repeat sales.',
      },
      {
        title: 'Bulk unfollow and blacklist',
        body: 'Clear your following list in one go, and keep a blacklist of accounts the bot should never target.',
      },
    ],
    faq: [
      {
        q: 'Does the follow bot work on Vinted?',
        a: 'Yes. Following a target shop\'s followers or following, and bulk unfollow, work on both. Buyer, reviewer and liker targeting are Depop only.',
      },
      {
        q: 'How many accounts can I follow per day?',
        a: 'Each plan has a daily follow allowance, shown on the pricing page.',
      },
    ],
    doc: { label: 'Grow guide', path: '/docs/inventory/bots' },
  },
  {
    slug: 'auto-accept-offers',
    navLabel: 'Auto accept offers',
    metaTitle: 'Auto accept offers on Depop and Vinted',
    metaDescription:
      'Accept Depop and Vinted offers automatically when they clear your minimum percent and price. Scans every 5 to 60 minutes, so no buyer is left waiting.',
    title: 'Auto accept offers on Depop and Vinted',
    intro:
      'A buyer who waits hours for a reply often buys elsewhere. Offers that meet your rules are accepted for you, so you only handle the ones that need a counter.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Depop and Vinted.',
      'Open the Offers tab and switch on Auto-accept.',
      'Set a minimum percent of asking price, an optional minimum price, the marketplaces and how often to check.',
    ],
    points: [
      {
        title: 'Two rules, both must pass',
        body: 'An offer is accepted only if it is at least your minimum percent of the listed price and at or above your price floor.',
      },
      {
        title: 'Checks as often as you like',
        body: 'Pick every 5, 10, 15, 30 or 60 minutes. Switching it on runs a check straight away.',
      },
      {
        title: 'See every decision',
        body: 'The panel shows the last run, the next run and the most recent offers it accepted.',
      },
    ],
    faq: [
      {
        q: 'Will it accept low offers?',
        a: 'No. Anything below your minimum percent or price floor is left for you to answer by hand.',
      },
      {
        q: 'Can I use different rules for Depop and Vinted?',
        a: 'Each marketplace runs independently, and you can save presets for the settings you use most.',
      },
    ],
    doc: { label: 'Auto-accept guide', path: '/docs/automate/auto-offers' },
    guides: ['how-to-send-offers-ebay-vinted-depop', 'how-to-price-second-hand-clothes'],
  },
  {
    slug: 'automatic-price-drops',
    navLabel: 'Automatic price drops',
    metaTitle: 'Automatic price drops for Depop and Vinted',
    metaDescription:
      'Schedule markdowns on slow Depop and Vinted stock. Set a percent per cycle, an interval and a minimum price, and SaleLinx lowers prices for you.',
    title: 'Automatic price drops for Depop and Vinted',
    intro:
      'Lower prices on slow stock on a schedule you set. Each drop puts the listing back in front of buyers, and never goes below your minimum.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Depop and Vinted.',
      'Open the Price Drops tab and add the listings you want to track.',
      'Set the percent per drop, the days between drops and an optional minimum price, then switch it on.',
    ],
    points: [
      {
        title: 'Predictable markdowns',
        body: 'Each drop is a percentage of the original price, so a 30 pound item at 10 percent drops by 3 pounds every cycle.',
      },
      {
        title: 'A hard price floor',
        body: 'Set a minimum price per item and drops stop there.',
      },
      {
        title: 'Skips what has sold',
        body: 'Sold and hidden items are skipped automatically on every run.',
      },
    ],
    faq: [
      {
        q: 'Does a price drop change anything else on the listing?',
        a: 'No. Only the price changes. Title, photos and description stay exactly as they are.',
      },
    ],
    doc: { label: 'Price Drops guide', path: '/docs/automate/price-drops' },
    guides: ['how-to-price-second-hand-clothes', 'vinted-bump-cost-and-does-it-work'],
  },
  {
    slug: 'print-shipping-labels',
    navLabel: 'Bulk print shipping labels',
    metaTitle: 'Bulk print Depop, Vinted and eBay shipping labels',
    metaDescription:
      'Download your Depop, Vinted and eBay shipping labels as one merged PDF. Filter by carrier, crop Evri labels, and print the whole day\'s orders at once.',
    title: 'Bulk print your Depop, Vinted and eBay shipping labels',
    intro:
      'Your sold orders from Depop, Vinted and eBay in one list. Pick the ones to ship and get every label in a single PDF, ready to print or email.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Depop and Vinted. For eBay, connect your account once in Settings.',
      'Open the Labels tab. Your Depop, Vinted and eBay orders to ship appear together.',
      'Select the orders, or tick the header box for all of them, and click Print labels.',
    ],
    points: [
      {
        title: 'One PDF for the whole day',
        body: 'Labels are merged in the order shown, saved to your downloads and opened ready to print.',
      },
      {
        title: 'Filter by carrier',
        body: 'Each carrier shows how many orders are waiting, so you can pull up just the Evri pile before a drop-off run.',
      },
      {
        title: 'No wasted paper',
        body: 'Vinted\'s A4 Evri labels are cropped to the label itself before merging.',
      },
    ],
    faq: [
      {
        q: 'Can I email the labels to myself?',
        a: 'Yes. Select the orders and click Email to receive the merged PDF, handy for printing from another device.',
      },
      {
        q: 'Can I buy eBay labels here?',
        a: 'Yes. Click Get label on an eBay order, pick the parcel size, weight and service, then click Buy label. eBay charges you for the label, not SaleLinx.',
      },
    ],
    doc: { label: 'Labels guide', path: '/docs/buyers/labels' },
    guides: ['vinted-parcel-lost-or-damaged', 'vinted-fees-uk'],
  },
  {
    slug: 'analytics',
    navLabel: 'Vinted, Depop and eBay profit tracker',
    footerLabel: 'Profit tracker',
    metaTitle: 'Profit tracker for Vinted, Depop and eBay sellers',
    metaDescription:
      'See your Vinted, Depop and eBay sales in one place, with net profit after item costs and expenses, a tax year ledger and a CSV export for your accountant.',
    title: 'A profit tracker for your Vinted, Depop and eBay sales',
    intro:
      'Your Depop, Vinted and eBay sales in one tab. See what you sold, what you kept after costs, and which shops and brands earn the most.',
    steps: [
      'Install the SaleLinx Chrome extension and sign in to Depop and Vinted. For eBay, connect your account once in Settings.',
      'Open the Analytics tab. SaleLinx reads your sales from each marketplace, newest first, and a large history fills in over a few visits.',
      'Click Costs to add what you paid for the items you have sold and the items still in stock, then pick a period and a marketplace.',
      'At the end of the year, open Ledger to check your expenses and reporting limits, and click Export CSV for your accountant.',
    ],
    points: [
      {
        title: 'Net profit, not just sales',
        body: 'Overview shows revenue, net profit and margin for the last 7 days, 30 days, 90 days, 12 months or dates you pick, against the period before. Until every sale has a cost, it says how many still need one, so the profit never looks better than it is. Worth knowing adds plain sentences on what stands out, such as a brand selling faster on one marketplace or stock priced under its cost, and a monthly goal shows your pace.',
      },
      {
        title: 'Costs that follow the item',
        body: 'Add a cost while an item is still listed and it goes with the sale, on whichever marketplace it sells. A crosslisted item is one row. Bought a bundle? Tick the items and split the price across them to the penny, and note where you bought it to see which sources pay best.',
      },
      {
        title: 'Depop, Vinted and eBay side by side',
        body: 'Compare puts your marketplaces next to each other: revenue, items listed and sold, views, likes and offers per listing, and where your crosslisted items actually sold.',
      },
      {
        title: 'A ledger for the tax year',
        body: 'Ledger sets out the year month by month, in the UK tax year or the calendar year. It logs expenses, including mileage at HMRC\'s rate, compares claiming your real costs with taking the trading allowance, tracks each marketplace\'s reporting limit of 30 sales or 2,000 euros, and sums the year up the way the Self Assessment self-employment pages ask for it.',
      },
    ],
    faq: [
      {
        q: 'Do I need a paid plan?',
        a: 'No. The Analytics tab comes with every SaleLinx account, including the free Basic plan. Custom Analytics pages, built from your own charts and tables, come with Pro and Business, and the Dead stock view with Starter and up. The pricing page lists what each plan includes.',
      },
      {
        q: 'How far back does it go?',
        a: 'On Depop and Vinted, SaleLinx reads back through your sales history a few pages at a time, so a large shop fills in over a few visits. eBay only shares the last 30 days of orders, so SaleLinx keeps every eBay order from the first time it sees it, and your eBay history builds up from the day you start.',
      },
      {
        q: 'Where is my sales data kept?',
        a: 'Your sales are read into Chrome on your computer and stay there. The costs and expenses you type in are also backed up to your SaleLinx account, so you keep them on another computer.',
      },
      {
        q: 'Does it work out my tax?',
        a: 'No. Ledger helps you get ready: it totals your income, costs and expenses for the year, shows how close each marketplace is to reporting you, and exports a CSV for you or your accountant. It is a guide, not tax advice.',
      },
    ],
    doc: { label: 'Analytics guide', path: '/docs/inventory/analytics' },
    guides: [
      'tax-on-vinted-and-depop-sales',
      'does-vinted-report-to-hmrc',
      'side-hustle-tax-3000-trading-allowance',
    ],
  },
  {
    slug: 'dead-stock',
    navLabel: 'Dead stock finder',
    metaTitle: 'Find dead stock on Depop, Vinted and eBay',
    metaDescription:
      'See which Depop, Vinted and eBay listings are not selling and how much money they tie up, then cut the price 10%, relist or delete from one board.',
    title: 'Find the Depop, Vinted and eBay listings that are not selling',
    intro:
      'Listings that are old and getting little attention are sorted onto one board. See how much money they tie up, then drop the price, relist or delete.',
    steps: [
      'Open Analytics in the panel, then Dead stock in the row of views at the top.',
      'Read the headline: how many listings are not selling, the money they tie up and the age of the oldest.',
      'Work through the Dead, Stale and Slow columns, oldest first. Each card shows the price, age, views and likes.',
      'Press -10%, Relist or Delete on a card, or use the buttons at the top of a column to act on all of it.',
    ],
    points: [
      {
        title: 'Judged for each marketplace',
        body: 'A listing is scored on its age, views and likes, with different limits for Depop, Vinted and eBay. You can change them in Settings.',
      },
      {
        title: 'A price cut clears the card',
        body: 'After a -10%, the listing rests in Price dropped for 7 days. If it still has not sold, it returns to its column.',
      },
      {
        title: 'See the money that is stuck',
        body: 'The headline adds up what the flagged listings are priced at, so you know how much is sitting in stock that is unlikely to sell.',
      },
    ],
    faq: [
      {
        q: 'What counts as dead?',
        a: 'By default, a Depop listing that is 21 days old or more with fewer than 5 likes or fewer than 30 views. Vinted uses 30 days and 40 views, and eBay 60 days with fewer than 2 watchers and fewer than 60 views.',
      },
      {
        q: 'Does -10% change my real listing?',
        a: 'Yes. The new price goes live on the marketplace straight away, and Delete removes the listing for good, so use both deliberately.',
      },
      {
        q: 'Does relisting reset a listing\'s age?',
        a: 'Yes. Age is counted from the date the listing was created, and a relist creates a fresh listing.',
      },
      {
        q: 'Which plans include it?',
        a: 'Starter, Pro and Business, and the free trial.',
      },
    ],
    doc: { label: 'Dead Stock guide', path: '/docs/automate/dead-stock' },
  },
  {
    slug: 'offers',
    navLabel: 'Depop, Vinted and eBay offers',
    footerLabel: 'Offers',
    metaTitle: 'Manage Depop, Vinted and eBay offers in one place',
    metaDescription:
      'See every pending offer from Depop, Vinted and eBay side by side, and accept, decline or counter each one without opening three inboxes.',
    title: 'Answer your Depop, Vinted and eBay offers in one place',
    intro:
      'Every pending offer from Depop, Vinted and eBay, side by side. Accept, decline or counter each one without opening three inboxes.',
    steps: [
      'Open the Offers tab with Depop and Vinted open in a tab. eBay needs no tab.',
      'Each marketplace has its own column. A card shows the item, the offer, your listed price and the discount the buyer is asking for.',
      'Click Accept or Decline, or click Counter, type your price and press Send.',
    ],
    points: [
      {
        title: 'Nothing slips past',
        body: 'The number of pending offers sits next to Offers in the sidebar, and is checked every 5 minutes while you work in other tabs.',
      },
      {
        title: 'See the history first',
        body: 'If a buyer has made offers before, the card lists them with your counters and how each one ended.',
      },
      {
        title: 'Best offers first',
        body: 'Sort each column by newest, oldest or best offer, which puts the smallest discount at the top.',
      },
    ],
    faq: [
      {
        q: 'Does it work with eBay Best Offers?',
        a: 'Yes. eBay Best Offers show in their own column, and you can accept, decline or counter them here.',
      },
      {
        q: 'Can I decline many offers at once?',
        a: 'No. Offers are answered one card at a time, or left to expire.',
      },
      {
        q: 'Can good offers be accepted for me?',
        a: 'Yes. The Auto-Accept button in the toolbar accepts offers above a threshold you set. It is part of Pro and Business.',
      },
      {
        q: 'Which plans include the Offers tab?',
        a: 'Starter, Pro and Business, and the free trial.',
      },
    ],
    doc: { label: 'Offers guide', path: '/docs/buyers/offers' },
    guides: ['how-to-send-offers-ebay-vinted-depop'],
  },
  {
    slug: 'send-offers',
    navLabel: 'Send offers to likers',
    metaTitle: 'Send offers to Vinted likers and eBay watchers',
    metaDescription:
      'Send a discounted offer to everyone who liked your Vinted items or is watching your eBay listings, with a minimum price so no offer goes too low.',
    title: 'Send offers to your Vinted likers and eBay watchers',
    intro:
      'Someone who liked an item already wants it. Send every liker and watcher a discounted offer in one go, never below the minimum price you set.',
    steps: [
      'Open the Send Offers tab and press Scan Likers for Vinted or Scan Watchers for eBay.',
      'Every item starts ticked. Untick the ones you want to leave out.',
      'Choose a Discount from 5 to 50% and a Min price, or type your own offer on any item.',
      'Press Send. The button shows how many offers will go out.',
    ],
    points: [
      {
        title: 'A floor on every offer',
        body: 'The offer is the item\'s price minus your discount, but never below your Min price.',
      },
      {
        title: 'No one is offered twice',
        body: 'Someone who already had an offer on an item is not sent another for 30 days, however many times you scan.',
      },
      {
        title: 'Runs in the background',
        body: 'Offers go out one at a time and carry on if you close the panel. Keep a Vinted tab open while Vinted offers are sent.',
      },
    ],
    faq: [
      {
        q: 'Does it work on Depop?',
        a: 'No. Send Offers works on Vinted and eBay.',
      },
      {
        q: 'How are eBay offers different?',
        a: 'On eBay it is one offer per listing, which reaches everyone watching it. eBay allows one offer per listing every 48 hours, its offers last 2 days and buyers cannot counter them.',
      },
      {
        q: 'Can I add a message?',
        a: 'Yes. Turn on Message and type a note to send with every offer.',
      },
      {
        q: 'Which plans include it?',
        a: 'Pro and Business.',
      },
    ],
    doc: { label: 'Send Offers guide', path: '/docs/automate/send-offers' },
    guides: ['how-to-send-offers-ebay-vinted-depop'],
  },
  {
    slug: 'messages',
    navLabel: 'Depop, Vinted and eBay inbox',
    footerLabel: 'Inbox',
    metaTitle: 'One inbox for Depop, Vinted and eBay messages',
    metaDescription:
      'Read and reply to your Depop, Vinted and eBay buyer messages in one inbox, with the chats waiting on you listed first.',
    title: 'Reply to Depop, Vinted and eBay messages from one inbox',
    intro:
      'Your Depop, Vinted and eBay chats in one inbox. The buyers waiting on you come first, so you can see who still needs a reply.',
    steps: [
      'Open the Messages tab. Your conversations are listed on the left, with the ones waiting on you first.',
      'Click a conversation to read it on the right.',
      'Type your reply and press Enter. On Vinted and eBay you can attach up to 5 photos.',
    ],
    points: [
      {
        title: 'See who is waiting',
        body: 'A Needs reply tag marks the chats where the other person spoke last, and a line above the list counts the buyers waiting on you.',
      },
      {
        title: 'Chats sorted for you',
        body: 'Open holds your everyday chats, Offers holds conversations that are only an offer, and Sold holds chats about listings that have sold.',
      },
      {
        title: 'Replies go first',
        body: 'A reply jumps ahead of any background work SaleLinx is doing on that marketplace.',
      },
    ],
    faq: [
      {
        q: 'How far back does the inbox go?',
        a: 'You choose: 1, 3, 5, 7, 14 or 30 days. It starts at 7 days.',
      },
      {
        q: 'Does eBay need a tab open?',
        a: 'No. eBay messages load without an eBay tab.',
      },
      {
        q: 'Can I block or report someone from here?',
        a: 'Not in the panel. Open in Depop, Vinted or eBay at the top of the conversation takes you to the chat on the marketplace for that.',
      },
      {
        q: 'Which plans include it?',
        a: 'Starter, Pro and Business, and the free trial.',
      },
    ],
    doc: { label: 'Messages guide', path: '/docs/buyers/messages' },
  },
  {
    slug: 'restocker',
    navLabel: 'Depop and Vinted restocker',
    footerLabel: 'Restocker',
    metaTitle: 'Restocker for Depop and Vinted sellers',
    metaDescription:
      'Keep stock right across Depop and Vinted. Sold Vinted listings are reposted while you have units left, and a sell-out takes the linked listing down.',
    title: 'Keep your stock right across Depop and Vinted',
    intro:
      'Have more than one of an item? A sold Vinted listing is reposted while you have units left. When the last one sells, the linked listing comes down.',
    steps: [
      'Save the item to the cloud, then switch Restock on in its My Listings row and set the number of restocks.',
      'Open the Restocker tab and click Open Restocker, then Start Restocker.',
      'Leave it running. It checks for new sales every 60 to 105 seconds, and reposts or takes down listings as they sell.',
    ],
    points: [
      {
        title: 'Reposts while stock lasts',
        body: 'Set 2 restocks for 3 units. As each of the first two sells, a fresh Vinted listing goes up for the next one, and the third sale closes it out.',
      },
      {
        title: 'One stock count for linked items',
        body: 'A linked Depop and Vinted pair share one count. When the last unit sells on either side, the other side comes down.',
      },
      {
        title: 'Only acts on a confirmed sale',
        body: 'A sale is confirmed with Vinted before anything is reposted, and checked once more just before.',
      },
    ],
    faq: [
      {
        q: 'Does it work with eBay?',
        a: 'No. The Restocker works with Depop and Vinted listings.',
      },
      {
        q: 'Does it repost on Depop?',
        a: 'No. Depop has a quantity field, so SaleLinx writes your stock into it and Depop keeps the listing live until it runs out.',
      },
      {
        q: 'What happens to sales made while it is stopped?',
        a: 'They are picked up the next time you press Start Restocker.',
      },
      {
        q: 'Which plans include it?',
        a: 'Business only.',
      },
    ],
    doc: { label: 'Restocker guide', path: '/docs/automate/restocker' },
  },
  {
    slug: 'cloud-backup',
    navLabel: 'Cloud backup for Depop, Vinted and eBay',
    footerLabel: 'Cloud backup',
    metaTitle: 'Back up your Depop, Vinted and eBay listings',
    metaDescription:
      'Save your listings to your SaleLinx account with their photos and full details. See them on every device and relist a sold item from its backup.',
    title: 'Back up your Depop, Vinted and eBay listings',
    intro:
      'Save a listing to your account with its photos and full details. If it is removed from the marketplace, your copy is still there.',
    steps: [
      'Open My Listings and switch on Cloud in a listing\'s row.',
      'For several at once, select the rows, click Cloud in the toolbar and choose Save to Cloud.',
      'Sign in on another browser and your saved listings appear there too.',
    ],
    points: [
      {
        title: 'Photos and full details',
        body: 'A save reads the condition, colour, size, whole description, category and full-size photos from the marketplace.',
      },
      {
        title: 'Relist a sold item',
        body: 'Select a sold or deleted item that was saved and choose Relist. It goes back up with its photos and details intact.',
      },
      {
        title: 'Stays up to date',
        body: 'When a saved listing sells or changes status, the copy is updated. Edits you make through SaleLinx are saved to it as well.',
      },
    ],
    faq: [
      {
        q: 'Does it back up every listing?',
        a: 'No. You choose which listings to save. Listings you link are saved for you, and so are new drafts made by Crosslist or Create listing while Back up to the cloud is on.',
      },
      {
        q: 'What if I edit a listing on the marketplace?',
        a: 'Those edits are not copied over by themselves. Select the listing and choose Cloud, then Update Cloud.',
      },
      {
        q: 'Who can see my backup?',
        a: 'Only you. Copies travel over an encrypted connection, and access rules tie every saved listing and photo to your account.',
      },
      {
        q: 'Which plans include it?',
        a: 'Pro and Business. Each plan has a cloud storage limit, shown on the pricing page.',
      },
    ],
    doc: { label: 'Cloud sync guide', path: '/docs/inventory/cloud-sync' },
  },
];

// Languages a feature page can be in. A page exists in English always and in
// French or German when lib/landing/pages.<locale>.ts has it; any other
// locale, or an untranslated page, serves the English copy.
export type LandingLocale = 'en' | 'fr' | 'de';

const TRANSLATED: Record<Exclude<LandingLocale, 'en'>, LandingPage[]> = {
  fr: LANDING_PAGES_FR,
  de: LANDING_PAGES_DE,
};

// The language a page is read in under a site locale.
export function landingLocaleFor(slug: string, siteLocale: string): LandingLocale {
  if (siteLocale !== 'fr' && siteLocale !== 'de') return 'en';
  return TRANSLATED[siteLocale].some((p) => p.slug === slug) ? siteLocale : 'en';
}

export function getLandingPage(slug: string, siteLocale: string = 'en'): LandingPage | undefined {
  const locale = landingLocaleFor(slug, siteLocale);
  const pages = locale === 'en' ? LANDING_PAGES : TRANSLATED[locale];
  return pages.find((p) => p.slug === slug);
}

// For pageMetadata's contentLocales and the sitemap's alternates.
export function landingContentLocales(slug: string): LandingLocale[] {
  return [
    'en',
    ...(['fr', 'de'] as const).filter((l) => TRANSLATED[l].some((p) => p.slug === slug)),
  ];
}

// The page's own labels, in the language its content is in.
export const LANDING_COPY: Record<
  LandingLocale,
  {
    features: string;
    howItWorks: string;
    why: string;
    questions: string;
    walkthrough: string;
    more: string;
  }
> = {
  en: {
    features: 'Features',
    howItWorks: 'How it works',
    why: 'Why sellers use it',
    questions: 'Questions',
    walkthrough: 'Full walkthrough:',
    more: 'More tools',
  },
  fr: {
    features: 'Fonctionnalités',
    howItWorks: 'Comment ça marche',
    why: "Pourquoi les vendeurs l'utilisent",
    questions: 'Questions',
    walkthrough: 'Guide complet :',
    more: 'Autres outils',
  },
  de: {
    features: 'Funktionen',
    howItWorks: "So funktioniert's",
    why: 'Warum Verkäufer es nutzen',
    questions: 'Fragen',
    walkthrough: 'Vollständige Anleitung:',
    more: 'Weitere Tools',
  },
};
