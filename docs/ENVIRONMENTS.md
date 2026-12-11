# Environments

Two environments, dev and prod. There is no staging.

| | Dev | Prod |
|---|---|---|
| Git branch | `dev` | `main` |
| Supabase | `salelinx-dev`, a separate project with test accounts only | the live project, shared with the extension (one user pool) |
| Website | dev.salelinx.com (Vercel branch domain of `dev`), every Preview deployment, and local `npm run dev` | salelinx.com |
| Stripe | Sandbox "SaleLinx Dev" (test cards) | live account |
| Extension | SaleLinx DEV, built with `npm run build:dev` in salelinx-app and loaded in its own Chrome profile | the Chrome Web Store build |
| Backups | none (test accounts only) | Supabase's daily backups, plus a nightly encrypted off-site copy (`docs/BACKUPS.md`) |

## Who can see dev

- dev.salelinx.com and every Preview deployment sit behind Vercel's login (Deployment Protection, Standard Protection). Only members of the Vercel team get in. salelinx.com stays public.
- Sign-ups are off on `salelinx-dev`, so the only accounts are the ones created on purpose. Turn sign-ups on only while testing the sign-up flow, then off again.
- Dev never holds a live credential (no `sk_live_` key, no live Resend key, nothing from the live project), with one exception: eBay, below. Vercel's Preview and Development environments carry dev values; the analytics, ads and Google service account variables are Production only.

## How a change reaches prod

The deploy workflow (`.github/workflows/deploy-supabase.yml`, logic in `scripts/supabase-deploy.sh`) applies migrations and deploys Edge Functions. Vercel builds the website.

1. Feature branch, then a PR into `dev`. Vercel makes a Preview build.
2. Merge. The workflow applies the new migrations to `salelinx-dev` and deploys the Edge Functions that changed (all of them when `_shared/` or `config.toml` changed, plus any function that imports from a changed one). Vercel rebuilds dev.salelinx.com.
3. Test on dev, including the extension version that is in the store today.
4. Release PR from `dev` into `main`. The workflow comments on it with the migrations and functions the release will deploy to the live project, and the PRs whose "Manual steps for prod" need doing first.
5. Merge with a merge commit (squash is turned off for `main`). The live deploy waits for an Approve in the workflow run (GitHub environment `supabase-prod`). After the Approve it checks that every dev secret name exists on the live project, applies the migrations, deploys the functions, then publishes salelinx.com through a Vercel deploy hook and waits until `/api/version` names the release's commit. Vercel does not publish `main` by itself (`vercel.json`), so the site never runs ahead of its database. It also means every merge into `main`, a blog post included, reaches salelinx.com only after an Approve.
6. Extension releases go last: the backend reaches prod first and must keep working for the extension version already in the store, because Chrome updates people over days. Expand first; remove old columns or code paths in a later release, once almost nobody runs the old version.

**The safety rule:** every migration a project lists as pending must be a file added since that branch's last successful deploy. Anything older means the history table is out of step with the repo, so the run stops before changing anything. A failed or rejected deploy is picked up by the next one.

**Older runs never deploy.** Each deploy first checks that its commit is still the newest on its branch, and stops without changing anything if not: re-running an old run would otherwise put older functions back. When two merges land close together, the first run stops this way and the newest deploys both.

**Checks on every PR.** `.github/workflows/ci.yml` runs lint and the tests on each PR into `dev` or `main`, and the branch rules require its "Lint and test" check.

**Changes merged straight into `main` reach `dev` by themselves.** A small fix can go into `main` without `dev` (it still waits for the Approve). `.github/workflows/sync-dev.yml` then opens a "Sync dev with main" PR, merges it once lint and the tests pass, and starts the dev deploy, so a migration merged that way runs on `salelinx-dev` too. A release brings nothing new to `main`, so it does nothing then. If `main` and `dev` change the same lines, the run fails and leaves the PR open: resolve it there and merge it. The workflow starts the dev deploy itself because GitHub runs no workflows for a merge made with a workflow's own token; that hand start (`workflow_dispatch`) only ever deploys dev. It needs the repo setting **Settings, Actions, General, Allow GitHub Actions to create and approve pull requests**. Database and function changes still belong on `dev` first.

To see locally what a deploy would do (needs a Supabase CLI login):

```sh
scripts/supabase-deploy.sh files origin/main origin/dev                # no Supabase access needed
scripts/supabase-deploy.sh check <live ref> origin/main origin/dev     # dry run against the project
scripts/supabase-deploy.sh secrets <dev ref> <live ref>
```

## Publishing salelinx.com

- **One-time setup:** in Vercel, the project's Settings, Git, Deploy Hooks: a hook for `main`. Its URL goes in the GitHub environment `supabase-prod` as the secret `VERCEL_DEPLOY_HOOK`. Anyone with the URL can start a build, so treat it as a password. Without the secret the live deploy stops before changing anything.
- **If "Confirm salelinx.com updated" fails,** the database and functions are live but the site is not. Open the project's Deployments in Vercel: a failed build shows its error there, and if no build of that commit started, deploy `main` from there.
- **Rolling the site back** is Vercel's Instant Rollback, as before. It does not undo database changes.

## Rules

- **Nothing reaches prod by hand.** No dashboard SQL editor, `supabase db query` or MCP `apply_migration` for schema changes, and no Edge Function deployed from a branch that is not merged into `main`. Each project's migration history table (`supabase_migrations.schema_migrations`) lists exactly the files in `supabase/migrations/` that have run on it (both rebuilt on 2 Dec 2026). A change applied by hand is missing from that list, so the next `db push` tries to run it again. If it happened anyway, record it: `supabase migration repair --status applied <version> --remote=<ref>`.
- **Never run `db push` or `functions deploy` against the live project yourself**; the workflow does it after the Approve. Against dev, prefer merging; if you must, dry-run first.
- **Dashboard settings are per project and are not deployed:** Cron jobs created in the dashboard, Database Webhooks, Auth settings and hooks, Edge Function secrets, vault secrets, Stripe webhook endpoints, products and prices. A PR that needs one lists it under "Manual steps for prod" so the release does not miss it.
- **Edge Function secrets have the same names on both projects** and different values.

## Known differences between dev and prod

- Prod has objects from branches that are not merged yet: Etsy (`etsy_tokens`, the `etsy` function, PR #286), the mobile backend (`start_trial()`, the phone device slot in `claim_device_session`, `subscriptions.apple_original_transaction_id`, the `apple-subscription` function, PR #328) and `linked_accounts.listing_count`. Before such a branch merges, renumber its migrations after the highest number in `main` and, at release, mark them applied on prod with `migration repair` instead of running them.
- Dashboard-only items that exist on prod but not on dev: the Cron jobs `marketing-publish`, `marketing-sync`, `Referral Job` and `trial-nudge` (and `shopify-billing-sync` until it is deleted: `EDGE-FUNCTIONS.md` "Shopify app removed"), and the two support-email Database Webhooks on `support_tickets` and `support_ticket_replies`.
- `release-watch` is scheduled by migration 073, which skips it until the project's vault has `project_url` and `anon_key`. Dev's vault has neither yet.
- **eBay on dev is real eBay** (chosen 3 Dec 2026). eBay's sandbox cannot be used to test crosslisting, because the extension's Crosslist page checks the seller's session on the real ebay.co.uk website. So dev's `EBAY_CLIENT_ID` and `EBAY_CLIENT_SECRET` are SaleLinx's production keyset, and `EBAY_ENV` is unset. Everything done on dev happens on the real eBay account that is linked, so end test listings afterwards.
  - SaleLinx DEV links through its own RuName, `SaleLinx_Ltd-SaleLinx-SaleLi-vngpfno` (dev's `EBAY_RUNAME`), whose OAuth accept URL is the DEV extension's `https://<extension id>.chromiumapp.org/ebay`. The live project's RuNames are separate: never change them.
  - In eBay's developer portal, a RuName's OAuth accept URL can only be set while that row holds the single "OAuth Enabled" tick, and the form autosaves. Move the tick to the row, set the URL under "OAuth (new security)", then move the tick back to the row that had it. Rows keep their settings when the tick moves.
