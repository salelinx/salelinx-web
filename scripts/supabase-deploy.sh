#!/usr/bin/env bash
# Deploys migrations and Edge Functions to one Supabase project. The deploy
# workflow (.github/workflows/deploy-supabase.yml) runs it; it also runs locally
# to see what a deploy would do (docs/ENVIRONMENTS.md).
#
#   scripts/supabase-deploy.sh files   <base-sha> <head-sha>
#       What changed between the two commits: new migration files and the
#       Edge Functions to deploy. Needs no Supabase access.
#   scripts/supabase-deploy.sh check   <project-ref> <base-sha> <head-sha>
#       Dry run: what db push would run on the project, checked against the
#       migration files added between the two commits.
#   scripts/supabase-deploy.sh apply   <project-ref> <base-sha> <head-sha>
#       The same check, then db push and the function deploy.
#   scripts/supabase-deploy.sh secrets <dev-ref> <prod-ref>
#       Fails when prod lacks a secret name that dev has.
#   scripts/supabase-deploy.sh newest  <branch> <sha>
#       Fails unless <sha> is still the newest commit of <branch> on origin,
#       so re-running an old deploy cannot put older code back.
#
# The safety rule: every migration the project still lists as pending must be
# a file added between the two commits (the last successful deploy and this
# one). A pending file older than that means the history table is out of step
# with the repo (a migration applied by hand, a list rebuilt wrongly) and would
# be replayed, so the run stops before it changes anything. Added files that
# are already applied are fine: that is a re-run after a partial deploy. Uses SUPABASE_ACCESS_TOKEN from the environment, or the CLI login.
set -euo pipefail

# Secrets that exist only on dev, on purpose: the [DEV] email subject marker
# and eBay's sandbox switch.
DEV_ONLY_SECRETS="SALELINX_ENV EBAY_ENV"

die() { echo "::error::$*" >&2; exit 1; }

# Migration files added between two commits, one basename per line, sorted.
added_migrations() {
  git diff --name-only --diff-filter=A "$1" "$2" -- 'supabase/migrations/*.sql' | sed 's#.*/##' | sort
}

# Edge Functions to deploy for the changes between two commits: "ALL" when
# shared code or config changed, else the changed functions plus every function
# that imports from them (ebay-web, shopify-public and resolve-category import
# ebay's files, for example). Functions that no longer exist are dropped.
functions_to_deploy() {
  local changed names prev dir dep
  changed=$(git diff --name-only "$1" "$2" -- supabase/functions supabase/config.toml)
  [ -z "$changed" ] && return 0
  if grep -q -E '^supabase/config\.toml$|^supabase/functions/_shared/|^supabase/functions/[^/]+$' <<<"$changed"; then
    echo ALL; return 0
  fi
  names=$(sed -n 's#^supabase/functions/\([^/]*\)/.*#\1#p' <<<"$changed" | sort -u)
  prev=""
  while [ "$names" != "$prev" ]; do
    prev=$names
    for dir in $prev; do
      for dep in $(grep -rl -F "../$dir/" supabase/functions --include='*.ts' 2>/dev/null | sed -n 's#^supabase/functions/\([^/]*\)/.*#\1#p'); do
        [ "$dep" != "$dir" ] && [ "$dep" != "_shared" ] && names=$(printf '%s\n%s\n' "$names" "$dep")
      done
    done
    names=$(sort -u <<<"$names" | sed '/^$/d')
  done
  for dir in $names; do [ -f "supabase/functions/$dir/index.ts" ] && echo "$dir"; done
  return 0
}

pending_migrations() {
  local out
  out=$(supabase db push --dry-run --include-all --remote="$1" --workdir . --output-format json --agent no) \
    || die "db push --dry-run failed for $1"
  jq -e 'has("migrations")' <<<"$out" >/dev/null || die "could not read the dry run for $1"
  jq -r '.migrations[]' <<<"$out" | sort
}

check() {
  local ref=$1 base=$2 head=$3 pending expected extra
  pending=$(pending_migrations "$ref") || exit 1
  expected=$(added_migrations "$base" "$head")
  echo "Migrations added in $base..$head:"; echo "${expected:-  (none)}"
  echo "Migrations pending on $ref:"; echo "${pending:-  (none)}"
  extra=$(comm -23 <(printf '%s\n' "$pending" | sed '/^$/d') <(printf '%s\n' "$expected" | sed '/^$/d'))
  if [ -n "$extra" ]; then
    die "Pending on $ref but not added by this change: $(tr '\n' ' ' <<<"$extra"). Nothing was applied. The history table is out of step with the repo, or a migration was applied by hand (docs/ENVIRONMENTS.md)."
  fi
  echo "OK: every pending migration is new in this change."
}

apply() {
  local ref=$1 base=$2 head=$3 fns left
  check "$ref" "$base" "$head"
  left=$(pending_migrations "$ref") || exit 1
  if [ -n "$left" ]; then
    supabase db push --include-all --remote="$ref" --workdir . --yes --agent no
    left=$(pending_migrations "$ref") || exit 1
    [ -z "$left" ] || die "Migrations still pending on $ref after db push: $left"
    echo "Migrations applied; $ref is up to date."
  else
    echo "No migrations to apply."
  fi
  fns=$(functions_to_deploy "$base" "$head")
  if [ -z "$fns" ]; then
    echo "No Edge Function changes."
  elif [ "$fns" = ALL ]; then
    echo "Shared function code or config changed: deploying every function."
    supabase functions deploy --use-api --jobs 4 --remote="$ref" --workdir . --yes --agent no
  else
    echo "Deploying: $(tr '\n' ' ' <<<"$fns")"
    # shellcheck disable=SC2086
    supabase functions deploy $fns --use-api --jobs 4 --remote="$ref" --workdir . --yes --agent no
  fi
}

secret_names() {
  local out names
  out=$(supabase secrets list --remote="$1" --workdir . --output-format json --agent no) \
    || die "secrets list failed for $1"
  names=$(jq -r '.secrets[].name' <<<"$out" | sort -u) || die "could not read the secret list of $1"
  # Every project has the SUPABASE_URL default; an empty or odd list means the read failed.
  grep -q -x SUPABASE_URL <<<"$names" || die "secret list of $1 looks wrong; refusing to compare"
  echo "$names"
}

secrets() {
  local dev prod missing
  dev=$(secret_names "$1") || exit 1
  prod=$(secret_names "$2") || exit 1
  missing=$(comm -23 <(echo "$dev") <(echo "$prod") | grep -v -x -F -f <(tr ' ' '\n' <<<"$DEV_ONLY_SECRETS") || true)
  if [ -n "$missing" ]; then
    die "Prod is missing Edge Function secrets that dev has: $(tr '\n' ' ' <<<"$missing"). Add them on the live project (supabase secrets set), then re-run this job."
  fi
  echo "Every dev secret name exists on prod."
}

newest() {
  local tip
  tip=$(git ls-remote --exit-code origin "refs/heads/$1" | cut -f1) || die "could not read $1 from origin"
  [ "$tip" = "$2" ] || die "$1 has moved on to ${tip:0:7}. This run is for the older ${2:0:7}; deploying it would put older code back, so it stopped without changing anything. The run for the newest commit deploys everything since the last successful deploy."
  echo "${2:0:7} is still the newest commit on $1."
}

case "${1:-}" in
  files)
    [ $# -eq 3 ] || die "usage: $0 files <base> <head>"
    m=$(added_migrations "$2" "$3"); f=$(functions_to_deploy "$2" "$3")
    echo "New migrations:"; sed 's/^/  /' <<<"${m:-(none)}"
    echo "Edge Functions to deploy:"; sed 's/^/  /' <<<"${f:-(none)}" ;;
  check)   [ $# -eq 4 ] || die "usage: $0 check <ref> <base> <head>"; check "$2" "$3" "$4" ;;
  apply)   [ $# -eq 4 ] || die "usage: $0 apply <ref> <base> <head>"; apply "$2" "$3" "$4" ;;
  secrets) [ $# -eq 3 ] || die "usage: $0 secrets <dev-ref> <prod-ref>"; secrets "$2" "$3" ;;
  newest)  [ $# -eq 3 ] || die "usage: $0 newest <branch> <sha>"; newest "$2" "$3" ;;
  *) die "usage: $0 files|check|apply|secrets|newest ..." ;;
esac
