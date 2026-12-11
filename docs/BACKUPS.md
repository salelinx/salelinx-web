# Backups

What is backed up, where, how to restore, and how to check that a restore
works. Two layers, because each covers what the other cannot:

| | Supabase daily backups | Off-site copy (`.github/workflows/backup.yml`) |
| --- | --- | --- |
| What | The whole database | Database (roles, schema, data) plus the Storage buckets `listing-images`, `announcement-images`, `social-media` |
| When | Daily, by Supabase | Daily at 02:17 UTC, from GitHub Actions |
| Kept | 7 days on Pro (14 on Team) | 30 days for database dumps; Storage mirrored, with removed or replaced files kept 30 days |
| Where | Same Supabase account as the project | A bucket with another provider (Cloudflare R2 recommended) |
| Survives the project or the Supabase account being lost | No | Yes |
| Includes Storage files | **No**, only their metadata rows | Yes |
| Restore | Dashboard, in place (downtime, loses writes since) or to a new project | By hand, see "Restore runbook" |

Point-in-time recovery is a paid add-on and is off, so a Supabase restore goes
back to the last daily backup (taken around 05:50 UTC), not to any minute.
Only the live project is backed up: `salelinx-dev` holds test accounts only
(`docs/ENVIRONMENTS.md`).

Stripe is the record for billing: `subscriptions` can be re-synced from it, so
a lost subscription row is recoverable even past both windows.

The Supabase access token in the watchdog workflow has full management access
to the organisation and can delete projects. That alone is a reason the second
copy lives with a different provider.

## What the off-site copy holds, and why it is encrypted

`data.sql` contains `auth.users` (emails and password hashes), `ebay_tokens`,
`shopify_tokens` and everything else in the database. The workflow encrypts it
with [age](https://age-encryption.org) to public keys before it leaves the
runner. The private keys are held by people, never by GitHub or the backup
provider, so neither a leaked repository secret nor a breach at the provider
exposes a readable dump.

Storage files are copied as they are: `listing-images` and
`announcement-images` are public buckets already, and `social-media` holds our
own marketing videos. The backup bucket is private and the provider encrypts it
at rest.

Before upload, the workflow restores the dump into a throwaway database on the
runner and fails if it does not load or comes back empty. A dump that has never
been restored is not a backup.

## One-time setup

Both jobs are skipped until the `BACKUP_BUCKET` variable is set, so do that
last.

1. **Privacy first.** The provider becomes a processor holding personal data.
   Sign its DPA, add it to the processors table in `docs/GDPR.md` and to the
   privacy policy's service providers list
   (`app/[locale]/legal/privacy/page.tsx`, bump `LAST_UPDATED`) in one PR. The
   customer DPA (`/legal/dpa`) does not change: no buyer data is stored in the
   database (migration 001 dropped `buyer_info`).
2. **Bucket.** Create a private bucket, for example `salelinx-backups`. On R2:
   - Bucket lock rule: prefix `db/`, retain 30 days. Nothing, including a
     leaked key, can delete or overwrite a dump inside that window.
   - Lifecycle rules: delete `db/` objects after 31 days; delete
     `storage/removed/` objects after 30 days. No rule on `storage/current/`.
   - An API token with Object Read & Write on that bucket only. Its S3
     endpoint is `https://<account-id>.r2.cloudflarestorage.com`, region `auto`.

   On S3 or B2 the equivalents are Object Lock (governance mode) and lifecycle
   rules on the same prefixes.
3. **Encryption keys.** Two people each run `age-keygen -o salelinx-backup.key`
   and store the file in the password manager, plus one offline copy. The
   `# public key: age1...` line is what goes into GitHub. If every private key
   is lost, every backup is unreadable.
4. **Database connection.** Supabase dashboard > Connect > Session pooler
   string (`postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`).
   Not the direct string: GitHub runners are IPv4-only and the direct host is
   IPv6.
5. **Storage keys.** Supabase dashboard > Storage > Settings > S3 access keys,
   new key pair. These keys bypass RLS and can read and write every bucket;
   they live only in GitHub secrets. The endpoint and region are on the same
   page (`https://<ref>.storage.supabase.co/storage/v1/s3`).
6. **GitHub environment.** Settings > Environments > New environment
   `backup`. Deployment branches: selected branches, only `dev` (the default
   branch, where scheduled runs start). No required reviewers, or every
   nightly run waits for a click. The secrets below go in this environment,
   so a workflow pushed on any other branch cannot read them.
   `BACKUP_DB_URL` carries the database password and can write to
   production, which is why it is not a repository secret.
7. **GitHub secrets and variables.** Secrets in the `backup` environment;
   variables under Settings > Secrets and variables > Actions > Variables, at
   repository level (the workflow reads `BACKUP_BUCKET` before the
   environment loads):

   | Name | Kind | Value |
   | --- | --- | --- |
   | `BACKUP_DB_URL` | Environment secret | Session pooler string from step 4 |
   | `BACKUP_S3_ACCESS_KEY_ID` | Environment secret | Backup bucket token |
   | `BACKUP_S3_SECRET_ACCESS_KEY` | Environment secret | Backup bucket token |
   | `BACKUP_STORAGE_ACCESS_KEY_ID` | Environment secret | Supabase S3 access key |
   | `BACKUP_STORAGE_SECRET_ACCESS_KEY` | Environment secret | Supabase S3 access key |
   | `BACKUP_AGE_RECIPIENTS` | Variable | The `age1...` public keys, one per line |
   | `BACKUP_S3_ENDPOINT` | Variable | Backup bucket's S3 endpoint |
   | `BACKUP_S3_REGION` | Variable | Optional, defaults to `auto` (R2) |
   | `BACKUP_STORAGE_ENDPOINT` | Variable | Supabase Storage S3 endpoint |
   | `BACKUP_STORAGE_REGION` | Variable | Supabase project region, from the same page |
   | `BACKUP_BUCKET` | Variable | Bucket name. Set last: it switches the workflow on |

   The repository is public, and so are its Actions logs: the workflow prints
   nothing about the data (no row counts, sizes or Storage file names), and
   changes to it must keep it that way.
8. **First run.** Actions > Backup > Run workflow, on `dev`. Both jobs should pass and
   `db/salelinx-db-<timestamp>.tar.gz.age` and `storage/current/...` should
   appear in the bucket. Then do a drill (below) with the new keys.

If the database password is reset, update `BACKUP_DB_URL` or the next run
fails.

## Knowing it ran

Scheduled runs use the workflow file on the default branch, `dev`; the copy
that reaches `main` with each release never runs on its own.

GitHub emails a failed scheduled run to whoever last edited the `cron:` line.
A run that never starts sends nothing (scheduled runs are best-effort, see
`supabase-watchdog.yml`), so the drill also checks the newest `db/` object is
under two days old.

## Which backup to restore from

| Situation | Use |
| --- | --- |
| A bad migration or bad data, project otherwise fine | Restore a dump into a scratch database (below), or Supabase's "Restore to a new project", and copy the affected rows back. Avoid an in-place restore: it loses every write since the backup |
| Database broken beyond repair, project still there | Supabase dashboard restore, in place, from the newest daily backup |
| Project deleted, account lost, or the problem is older than Supabase's 7 days | The off-site copy, into a new project |
| Files deleted from Storage | `storage/current/` or `storage/removed/<date>/` in the backup bucket |

## Restore runbook

**Decrypt** (on a trusted machine, never a shared one):

```sh
age --decrypt -i salelinx-backup.key -o db.tar.gz salelinx-db-<timestamp>.tar.gz.age
mkdir dump && tar -xzf db.tar.gz -C dump
```

**Into a scratch database**, to inspect or pull rows out (the same steps the
workflow runs):

```sh
supabase init --workdir restore-check && supabase db start --workdir restore-check
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file dump/roles.sql --file dump/schema.sql \
  --command 'SET session_replication_role = replica' --file dump/data.sql \
  --dbname 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
```

When done: `supabase stop --workdir restore-check --no-backup`, and delete
`dump/`, `db.tar.gz` and the downloaded file.

**Into a new Supabase project**, follow Supabase's
[Backup and restore using the CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore),
which covers the privilege steps a fresh project needs. Copy Storage back with
`rclone copy dest:<bucket>/storage/current/<name> <new-project>:<name>`. A new
project has a new URL, so everything that points at the old one moves too:

- Vercel env vars, and an **extension release**, since `SUPABASE_URL` is baked
  into the build
- Edge Function deploys and every secret (`docs/EDGE-FUNCTIONS.md`)
- The vault secrets `project_url` and `anon_key`, which release-watch's
  schedule reads (migration 073); a new project cannot decrypt the old ones
- GitHub: `DEPLOY_PROJECT_REF` on the `supabase-prod` environment, the
  repository's `SUPABASE_PROJECT_REF`, and this workflow's `BACKUP_DB_URL` and
  Storage endpoint and keys (`docs/ENVIRONMENTS.md`)
- Auth settings: site URL, redirect URLs, the Send Email hook, MFA
- Database Webhooks (`docs/SUPPORT.md`) and the dashboard Cron jobs listed in
  `docs/ENVIRONMENTS.md` "Known differences between dev and prod", which
  are not in the migrations
- External endpoints: the Stripe webhook, eBay's account-deletion endpoint,
  the marketing OAuth redirect address
- Admins re-enroll MFA if factors did not carry over (`docs/ADMIN.md`)

### Erasures made after the backup

Restoring brings back every account deleted since the backup was taken, and
those people asked to be erased. Before restoring in place, export the
`deleted_accounts` rows with `deleted_at` after the backup time from the live
database (the restore will replace them). After the restore, delete those
`user_id`s again through the deletion runbook in `docs/GDPR.md` (look up each
email in the restored `auth.users`). If the project is gone, rebuild the list
from Stripe's `customer.deleted` events (Stripe keeps 30 days) and the deletion
requests in the support inbox.

## Drill

Quarterly, and after any change to the workflow or the keys. Each key holder
should run one at least once, so every key is known to work.

1. Check the newest `db/` object is under two days old.
2. Download it, decrypt, restore into a scratch database (above).
3. Spot-check: user count close to `/admin/users`, `tier_limits` matches live,
   a recent ticket is there.
4. Pick one file under `storage/current/listing-images/` and open it.
5. Clean up, then add a line below.

| Date | Who | Backup restored | Result |
| --- | --- | --- | --- |
| | | | |

## Keys

- **Adding or rotating a key:** add the new public key to
  `BACKUP_AGE_RECIPIENTS`, remove the old one. Dumps already taken stay
  readable only with the old key until they expire after 30 days, so keep it
  until then.
- **A private key leaks:** rotate it as above and rotate the backup bucket's
  access keys too. Reading a dump needs both a private key and bucket access;
  the locked dumps cannot be deleted early, so treat them as exposed until they
  expire and follow the breach process in `docs/GDPR.md`.
