#!/usr/bin/env bash
# Runs the k6 load tests against the deployed stack.
#   loadtest/run.sh [smoke|ramp|stress] [http|ws|all] [-y] [--keep]
# Env: USERS=50 (test users to create). Needs: k6, node, terraform + AWS credentials.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(dirname "$here")"
profile="ramp"; target="all"; yes=0; keep=0
for a in "$@"; do
  case "$a" in
    smoke|ramp|stress) profile="$a" ;;
    http|ws|all) target="$a" ;;
    -y) yes=1 ;;
    --keep) keep=1 ;;
    *) echo "unknown argument: $a"; exit 1 ;;
  esac
done

command -v k6 >/dev/null || { echo "k6 not found. Install it: brew install k6"; exit 1; }
command -v node >/dev/null || { echo "node not found"; exit 1; }

tf() { terraform -chdir="$root/infra" output -raw "$1"; }
export API_URL="$(tf http_api_url)"
export WS_URL="$(tf websocket_url)"

echo "Target:  $API_URL"
echo "         $WS_URL"
echo "Profile: $profile ($target)   Users: ${USERS:-50}"
case "$profile" in
  ramp)   echo "Peaks around 80 req/s and 100 WebSocket clients, ~8 minutes." ;;
  stress) echo "Pushes past the API throttle (100 req/s); expect 429s. ~6 minutes." ;;
  smoke)  echo "Tiny check, ~1 minute." ;;
esac
echo "This sends real traffic to your AWS deployment (small cost)."
if [ "$yes" -ne 1 ]; then read -r -p "Continue? [y/N] " ans; [[ "$ans" =~ ^[Yy]$ ]] || exit 0; fi

cd "$here"
mkdir -p results
[ -f tokens.json ] || node seed.mjs

stamp="$(date +%Y%m%d-%H%M%S)"
status=0
if [ "$target" = "http" ] || [ "$target" = "all" ]; then
  k6 run -e PROFILE="$profile" --summary-export "results/http-$profile-$stamp.json" http.js || status=$?
fi
if [ "$target" = "ws" ] || [ "$target" = "all" ]; then
  k6 run -e PROFILE="$profile" --summary-export "results/ws-$profile-$stamp.json" ws.js || status=$?
fi

if [ "$keep" -ne 1 ]; then node cleanup.mjs; else echo "Kept test users (tokens.json). Remove later: node loadtest/cleanup.mjs"; fi
echo "Summaries in loadtest/results/"
exit "$status"
