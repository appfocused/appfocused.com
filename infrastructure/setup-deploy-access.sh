#!/usr/bin/env bash
# Lets GitHub Actions deploy this site to AWS without any stored keys.
#
# Run it once in AWS CloudShell, signed in to the account that hosts the site.
# Running it again is safe. It:
#   1. finds the CloudFront distribution and S3 bucket behind the live site
#   2. trusts GitHub's sign-in service (OpenID Connect), if not trusted already
#   3. creates a private bucket for copies of the site, each kept for 90 days
#   4. creates a role that only this repository's master branch can use, and
#      that can only change these two buckets and clear this distribution's cache
#   5. makes the site show /404.html for missing pages, if it has no error page
# It then prints five values to save in GitHub. None of them is a secret.
set -euo pipefail

SITE="${SITE:-www.appfocused.com}"
REPO="${REPO:-appfocused/appfocused.com}"
BRANCH="${BRANCH:-master}"
ROLE="${ROLE:-appfocused-site-deploy}"
export AWS_PAGER=""

account=$(aws sts get-caller-identity --query Account --output text)

distribution=$(aws cloudfront list-distributions --output json |
  jq --arg site "$SITE" \
    '[.DistributionList.Items[]? | select(.Aliases.Items // [] | index($site))][0] // empty')
if [[ -z "$distribution" ]]; then
  echo "No CloudFront distribution for $SITE in account $account. Is this the right account?" >&2
  exit 1
fi
distribution_id=$(jq -r .Id <<<"$distribution")
origin_details=$(jq '.DefaultCacheBehavior.TargetOriginId as $id | .Origins.Items[] | select(.Id == $id)' <<<"$distribution")
origin=$(jq -r .DomainName <<<"$origin_details")
origin_path=$(jq -r '.OriginPath // ""' <<<"$origin_details")

# The bucket is behind its website address, <bucket>.s3-website[-.]<region>.amazonaws.com
if [[ ! "$origin" =~ ^(.+)\.s3-website[-.]([a-z0-9-]+)\.amazonaws\.com$ ]]; then
  echo "Expected an S3 website address behind $SITE, but found $origin. Nothing was changed." >&2
  exit 1
fi
bucket="${BASH_REMATCH[1]}"
region="${BASH_REMATCH[2]}"
if [[ -n "$origin_path" ]]; then
  echo "$SITE is served from the folder $origin_path in $bucket, which deployments don't support. Nothing was changed." >&2
  exit 1
fi

# Fails if the name is taken by another account
backup="appfocused-site-backups-$account"
if ! aws s3api head-bucket --bucket "$backup" --expected-bucket-owner "$account" >/dev/null 2>&1; then
  if [[ "$region" == us-east-1 ]]; then
    aws s3api create-bucket --bucket "$backup" --region "$region" >/dev/null
  else
    aws s3api create-bucket --bucket "$backup" --region "$region" \
      --create-bucket-configuration "LocationConstraint=$region" >/dev/null
  fi
fi
aws s3api put-public-access-block --bucket "$backup" --region "$region" \
  --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api put-bucket-lifecycle-configuration --bucket "$backup" --region "$region" \
  --lifecycle-configuration "$(jq -n '{Rules: [("snapshots/", "completed/") | {
    ID: ., Status: "Enabled", Filter: {Prefix: .}, Expiration: {Days: 90}
  }]}')"
# The paths that deployments have published. None yet, unless this is a rerun.
listed=$(aws s3api list-objects-v2 --bucket "$backup" --region "$region" \
  --prefix published-paths.txt --query 'Contents[0].Key' --output text)
if [[ "$listed" == None ]]; then
  aws s3api put-object --bucket "$backup" --region "$region" --key published-paths.txt >/dev/null
fi

provider="arn:aws:iam::$account:oidc-provider/token.actions.githubusercontent.com"
if ! aws iam get-open-id-connect-provider --open-id-connect-provider-arn "$provider" >/dev/null 2>&1; then
  aws iam create-open-id-connect-provider \
    --url https://token.actions.githubusercontent.com \
    --client-id-list sts.amazonaws.com >/dev/null
fi

trust=$(jq -n --arg provider "$provider" --arg sub "repo:$REPO:ref:refs/heads/$BRANCH" '{
  Version: "2012-10-17",
  Statement: [{
    Effect: "Allow",
    Principal: {Federated: $provider},
    Action: "sts:AssumeRoleWithWebIdentity",
    Condition: {StringEquals: {
      "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
      "token.actions.githubusercontent.com:sub": $sub
    }}
  }]
}')
if aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
  aws iam update-assume-role-policy --role-name "$ROLE" --policy-document "$trust"
else
  aws iam create-role --role-name "$ROLE" --assume-role-policy-document "$trust" \
    --description "Deploys $SITE from GitHub Actions" >/dev/null
fi

access=$(jq -n --arg bucket "arn:aws:s3:::$bucket" --arg backup "arn:aws:s3:::$backup" \
  --arg distribution "arn:aws:cloudfront::$account:distribution/$distribution_id" '{
  Version: "2012-10-17",
  Statement: [
    {Effect: "Allow", Action: "s3:ListBucket", Resource: [$bucket, $backup]},
    {
      Effect: "Allow",
      Action: ["s3:GetObject", "s3:PutObject", "s3:PutObjectAcl", "s3:DeleteObject"],
      Resource: ($bucket + "/*")
    },
    {Effect: "Allow", Action: ["s3:GetObject", "s3:PutObject"], Resource: ($backup + "/*")},
    {
      Effect: "Allow",
      Action: ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"],
      Resource: $distribution
    }
  ]
}')
aws iam put-role-policy --role-name "$ROLE" --policy-name deploy-site --policy-document "$access"

website=$(aws s3api get-bucket-website --bucket "$bucket" --region "$region" --output json)
if [[ $(jq 'has("ErrorDocument")' <<<"$website") == false ]]; then
  aws s3api put-bucket-website --bucket "$bucket" --region "$region" \
    --website-configuration "$(jq '. + {ErrorDocument: {Key: "404.html"}}' <<<"$website")"
fi

cat <<RESULT

Done. Add these in GitHub, as repository variables:
https://github.com/$REPO/settings/variables/actions

  AWS_ROLE_ARN                arn:aws:iam::$account:role/$ROLE
  AWS_REGION                  $region
  SITE_BUCKET                 $bucket
  SITE_BACKUP_BUCKET          $backup
  CLOUDFRONT_DISTRIBUTION_ID  $distribution_id
RESULT
