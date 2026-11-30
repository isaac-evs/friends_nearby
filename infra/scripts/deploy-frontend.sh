#!/usr/bin/env bash
# Builds ../frontend and publishes it to the website bucket, then invalidates CloudFront.
# Run after `terraform apply`. Requires npm and the AWS CLI.
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
tf() { terraform -chdir="$root/infra" output -raw "$1"; }
bucket="$(tf website_bucket)"
dist="$(tf website_distribution_id)"

cd "$root/frontend"
[ -d node_modules ] || npm ci
# API URLs are baked in at build time (no secrets: VITE_* ends up in the browser)
VITE_API_URL="$(tf http_api_url)" VITE_WS_URL="$(tf websocket_url)" npm run build

aws s3 sync dist/ "s3://$bucket/" --delete
aws cloudfront create-invalidation --distribution-id "$dist" --paths '/*' >/dev/null
echo "Deployed: $(tf website_url)"
