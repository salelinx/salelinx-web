# Environments

Two environments, dev and prod. There is no staging.

| | Dev | Prod |
|---|---|---|
| Git branch | `dev` | `main` |
| Supabase | `salelinx-dev`, a separate project with test accounts only | the live project, shared with the extension (one user pool) |
| Website | dev.salelinx.com (Vercel branch domain of `dev`), every Preview deployment, and local `npm run dev` | salelinx.com |
| Stripe | Sandbox "SaleLinx Dev" (test cards) | live account |
| Extension | a dev build pointed at `salelinx-dev` (not set up yet) | the Chrome Web Store build |

## Who can see dev

- dev.salelinx.com and every Preview deployment sit behind Vercel's login (Deployment Protection, Standard Protection). Only members of the Vercel team get in. salelinx.com stays public.
- Sign-ups are off on `salelinx-dev`, so the only accounts are the ones created on purpose. Turn sign-ups on only while testing the sign-up flow, then off again.
- Dev never holds a live credential: no `sk_live_` key, no live Resend key, nothing from the live project. Vercel's Preview and Development environments carry dev values; the analytics, ads and Google service account variables are Production only.

## How a change reaches prod

1. Feature branch, then a PR into `dev`.
2. Merge. Vercel rebuilds dev.salelinx.com. Migrations and Edge Functions go to `salelinx-dev`:
   `supabase db push --remote=<dev ref>` and `supabase functions deploy --use-api --remote=<dev ref>`.
3. Test on dev, including the extension version that is in the store today.
4. Release PR from `dev` into `main`, merged with a merge commit (not squash). Then the same two commands against the live project, from `main`. Vercel publishes salelinx.com on the merge.
5. Extension releases go last: the backend reaches prod first and must keep working for the extension version already in the store, because Chrome updates people over days. Expand first; remove old columns or code paths in a later release, once almost nobody runs the old version.

Steps 2 and 4 are run by hand until the deploy workflow exists; the workflow will run the same commands.

## Rules

- **Nothing reaches prod by hand.** No dashboard SQL editor, `supabase db query` or MCP `apply_migration` for schema changes, and no Edge Function deployed from a branch that is not merged into `main`. Each project's migration history table (`supabase_migrations.schema_migrations`) lists exactly the files in `supabase/migrations/` that have run on it (both rebuilt on 2 Dec 2026). A change applied by hand is missing from that list, so the next `db push` tries to run it again. If it happened anyway, record it: `supabase migration repair --status applied <version> --remote=<ref>`.
- **Run `--dry-run` before every `db push`** and check that the list is what you expect.
- **Dashboard settings are per project and are not deployed:** Cron jobs created in the dashboard, Database Webhooks, Auth settings and hooks, Edge Function secrets, vault secrets, Stripe webhook endpoints, products and prices. A PR that needs one lists it under "Manual steps for prod" so the release does not miss it.
- **Edge Function secrets have the same names on both projects** and different values.

## Known differences between dev and prod

- Prod has objects from branches that are not merged yet: Etsy (`etsy_tokens`, the `etsy` function, PR #286), the mobile backend (`start_trial()`, the phone device slot in `claim_device_session`, `subscriptions.apple_original_transaction_id`, the `apple-subscription` function, PR #328) and `linked_accounts.listing_count`. Before such a branch merges, renumber its migrations after the highest number in `main` and, at release, mark them applied on prod with `migration repair` instead of running them.
- Dashboard-only items that exist on prod but not on dev: the Cron jobs `marketing-publish`, `marketing-sync`, `Referral Job`, `shopify-billing-sync` and `trial-nudge`, and the two support-email Database Webhooks on `support_tickets` and `support_ticket_replies`.
- `release-watch` is scheduled by migration 073, which skips it until the project's vault has `project_url` and `anon_key`. Dev's vault has neither yet.
