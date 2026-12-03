// Supabase Edge Function: ebay-web
// ------------------------------------------------------------------------
// The ebay function's code under a name of its own, for the website's eBay page
// (components/EbayConnect.tsx) and the Shopify app's page. The extension calls `ebay`.
// Because this file imports ../ebay/, the deploy workflow deploys both whenever ebay's
// code changes, so the pages never run older code than the extension does. Same actions,
// same secrets, plus EBAY_RUNAME_WEB for client 'web'. See docs/EDGE-FUNCTIONS.md "eBay".

import '../ebay/index.ts';
