#!/usr/bin/env bash
# Changes what is live, then checks that visitors get it.
# Usage: publish.sh <folder>       put a folder of built pages live
#        publish.sh --undo <run>   put back the site as it was before that run
# Needs SITE_URL, SITE_BUCKET, SITE_BACKUP_BUCKET, CLOUDFRONT_DISTRIBUTION_ID,
# GITHUB_RUN_ID and AWS credentials.
#
# It only ever changes or removes paths that it has published itself. They are
# listed in published-paths.txt in the private backup bucket. Anything else in
# the site's bucket stays as it is.
set -euo pipefail
export LC_ALL=C AWS_PAGER=""

bucket="s3://${SITE_BUCKET:?}"
backup="s3://${SITE_BACKUP_BUCKET:?}"
: "${CLOUDFRONT_DISTRIBUTION_ID:?}" "${SITE_URL:?}" "${GITHUB_RUN_ID:?}"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Is there a complete copy of the site from before this run?
is_saved() {
  local found
  found=$(aws s3api list-objects-v2 --bucket "$SITE_BACKUP_BUCKET" --prefix "completed/$1" \
    --query 'Contents[].[Key]' --output text) || exit 1
  grep -qxF "completed/$1" <<<"$found"
}

aws s3 cp "$backup/published-paths.txt" "$work/published" --only-show-errors
sort -u -o "$work/published" "$work/published"

if [[ "${1:-}" == --undo ]]; then
  run="${2:?Usage: publish.sh --undo <run>}"
  if [[ ! "$run" =~ ^[0-9]+$ ]] || ! is_saved "$run"; then
    echo "There is no saved site for run $run, so nothing was changed." >&2
    exit 1
  fi
  folder="$work/site"
  aws s3 sync "$backup/snapshots/$run" "$folder" --only-show-errors
  # Leave out everything that no deployment has touched.
  (cd "$folder" && find . -type f -printf '%P\n' | sort | comm -23 - "$work/published" |
    xargs -r -d '\n' rm --)
else
  folder="${1:?Usage: publish.sh <folder>}"
fi

if [[ ! -s "$folder/index.html" ]]; then
  echo "$folder has no index.html, so nothing was published." >&2
  exit 1
fi

find "$folder" -type f -printf '%P\n' | sort >"$work/new"
aws s3api list-objects-v2 --bucket "$SITE_BUCKET" --query 'Contents[].[Key]' --output text |
  sort >"$work/live"
sort -u "$work/published" "$work/new" >"$work/known"

# A redirect set on a file in S3 would be lost without a trace, so stop instead.
while IFS= read -r path; do
  redirect=$(aws s3api head-object --bucket "$SITE_BUCKET" --key "$path" \
    --query WebsiteRedirectLocation --output text)
  if [[ "$redirect" != None ]]; then
    echo "/$path is a redirect set up in S3. Remove it there first. Nothing was changed." >&2
    exit 1
  fi
done < <(comm -12 "$work/live" "$work/new" | comm -23 - "$work/published")

# Save the live bucket privately. A rerun keeps the copy from the first attempt.
if ! is_saved "$GITHUB_RUN_ID"; then
  aws s3 sync "$bucket" "$backup/snapshots/$GITHUB_RUN_ID" \
    --copy-props metadata-directive --only-show-errors
  aws s3 cp - "$backup/completed/$GITHUB_RUN_ID" --only-show-errors <<<"saved"
fi

# The log is public, so it gives the number of other files but not their names.
comm -23 "$work/live" "$work/known" >"$work/other"
aws s3 cp "$work/other" "$backup/other-files.txt" --only-show-errors
echo "$(wc -l <"$work/other") files in the bucket are not from a deployment and were left alone." \
  "They are listed in other-files.txt in the backup bucket."

aws s3 cp "$work/known" "$backup/published-paths.txt" --only-show-errors

upload() {
  aws s3 cp "$folder" "$bucket" --recursive --acl public-read --only-show-errors "$@"
}

# The site is never empty: files that pages need go first, then the pages, and
# only then are files from earlier releases removed.
# Names in _astro/ change with their content, so browsers can keep those files.
if [[ -d "$folder/_astro" ]]; then
  aws s3 cp "$folder/_astro" "$bucket/_astro" --recursive --acl public-read \
    --only-show-errors --cache-control "public, max-age=31536000, immutable"
fi
upload --exclude "_astro/*" --exclude "*.html" --cache-control "public, max-age=300"
upload --exclude "*" --include "*.html" --cache-control "public, max-age=300"
# _astro/ is left alone, because a page someone has open may still need it.
comm -12 "$work/live" "$work/published" | comm -23 - "$work/new" | sed '/^_astro\//d' |
  xargs -r -d '\n' -P 8 -I '{}' aws s3 rm "$bucket/{}" --only-show-errors

invalidation=$(aws cloudfront create-invalidation \
  --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" --paths "/*" \
  --query Invalidation.Id --output text)
cache_cleared() {
  aws cloudfront wait invalidation-completed \
    --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" --id "$invalidation"
}
# Each wait gives up after 10 minutes, and clearing the cache has taken 8.
cache_cleared || cache_cleared

failed=0
while IFS= read -r page; do
  address="$SITE_URL/${page%index.html}"
  if ! curl --fail --silent --show-error --location --retry 3 "$address" | cmp --silent - "$folder/$page"; then
    echo "::error::$address does not show the page that was published" >&2
    failed=1
  fi
done < <(sed -n '/\.html$/p' "$work/new")
if ((failed)); then exit 1; fi
echo "Live at $SITE_URL"
