#!/usr/bin/env bash
# Lets GitHub Actions deploy this site to AWS without any stored keys.
#
# Run it once in AWS CloudShell, signed in to the account that hosts the site.
# Running it again is safe. It:
#   1. finds the CloudFront distribution and S3 bucket behind the live site
#   2. trusts GitHub's sign-in service (OpenID Connect), if not trusted already
#   3. creates a role that only this repository's master branch can use, and
#      that can only change this bucket and clear this distribution's cache
#   4. makes the bucket show /404.html for missing pages, if it has no error page
# It then prints four values to save in GitHub. None of them is a secret.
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
origin=$(jq -r '.DefaultCacheBehavior.TargetOriginId as $id | .Origins.Items[] | select(.Id == $id) | .DomainName' <<<"$distribution")

# The bucket is behind its website address, <bucket>.s3-website[-.]<region>.amazonaws.com
if [[ ! "$origin" =~ ^(.+)\.s3-website[-.]([a-z0-9-]+)\.amazonaws\.com$ ]]; then
  echo "Expected an S3 website address behind $SITE, but found $origin. Nothing was changed." >&2
  exit 1
fi
bucket="${BASH_REMATCH[1]}"
region="${BASH_REMATCH[2]}"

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

access=$(jq -n --arg bucket "arn:aws:s3:::$bucket" \
  --arg distribution "arn:aws:cloudfront::$account:distribution/$distribution_id" '{
  Version: "2012-10-17",
  Statement: [
    {Effect: "Allow", Action: "s3:ListBucket", Resource: $bucket},
    {
      Effect: "Allow",
      Action: ["s3:GetObject", "s3:PutObject", "s3:PutObjectAcl", "s3:DeleteObject"],
      Resource: ($bucket + "/*")
    },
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
  CLOUDFRONT_DISTRIBUTION_ID  $distribution_id
RESULT
