#!/usr/bin/env bash
# Puts a folder of built pages live, then checks that visitors get them.
# Usage: publish.sh <folder>
# Needs SITE_URL, SITE_BUCKET, CLOUDFRONT_DISTRIBUTION_ID and AWS credentials.
set -euo pipefail

folder="${1:?Usage: publish.sh <folder>}"
bucket="s3://${SITE_BUCKET:?}"
: "${CLOUDFRONT_DISTRIBUTION_ID:?}" "${SITE_URL:?}"

if [[ ! -s "$folder/index.html" ]]; then
  echo "$folder has no index.html, so nothing was published." >&2
  exit 1
fi

upload() {
  aws s3 cp "$folder" "$bucket" --recursive --acl public-read --only-show-errors "$@"
}

# The site is never empty: files that pages need go first, then the pages, and
# only then are files from the previous release removed.
# Names in _astro/ change with their content, so browsers can keep those files.
if [[ -d "$folder/_astro" ]]; then
  aws s3 cp "$folder/_astro" "$bucket/_astro" --recursive --acl public-read \
    --only-show-errors --cache-control "public, max-age=31536000, immutable"
fi
upload --exclude "_astro/*" --exclude "*.html" --cache-control "public, max-age=300"
upload --exclude "*" --include "*.html" --cache-control "public, max-age=300"
# _astro/ is left alone, because a page someone has open may still need it.
aws s3 sync "$folder" "$bucket" --delete --size-only --acl public-read --no-progress \
  --exclude "_astro/*" --cache-control "public, max-age=300"

invalidation=$(aws cloudfront create-invalidation \
  --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" --paths "/*" \
  --query Invalidation.Id --output text)
aws cloudfront wait invalidation-completed \
  --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" --id "$invalidation"

failed=0
while IFS= read -r page; do
  address="$SITE_URL/${page%index.html}"
  if ! curl --fail --silent --show-error --location --retry 3 "$address" | cmp --silent - "$folder/$page"; then
    echo "::error::$address does not show the page that was published" >&2
    failed=1
  fi
done < <(cd "$folder" && find . -name '*.html' -printf '%P\n')
if ((failed)); then exit 1; fi
echo "Live at $SITE_URL"
