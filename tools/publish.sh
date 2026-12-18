#!/usr/bin/env bash
# Publish the site with Wrangler. The workflow runs this script; it needs CLOUDFLARE_API_TOKEN.
# The token is never printed. The checks below only name what is wrong with it.
set -euo pipefail

token="${CLOUDFLARE_API_TOKEN:-}"
# A pasted secret can carry spaces, a line break, quotes, the word "Bearer" or the variable name.
token="$(printf '%s' "$token" | tr -d '[:space:]')"
token="${token#CLOUDFLARE_API_TOKEN=}"
token="${token#Bearer}"
token="${token#\"}"; token="${token%\"}"
token="${token#\'}"; token="${token%\'}"

fail() {
  echo "::error title=Cloudflare token::$1 Make a new API token in the Cloudflare dashboard (My Profile, API Tokens) with the permissions at the top of .github/workflows/publish.yml, and paste it as the repository secret CLOUDFLARE_API_TOKEN."
  exit 1
}

if [ -z "$token" ]; then
  fail "The secret CLOUDFLARE_API_TOKEN is empty after cleaning."
elif [[ "$token" =~ ^[0-9a-f]{37}$ ]]; then
  fail "The secret CLOUDFLARE_API_TOKEN holds a Global API Key. Wrangler needs an API token, not the Global API Key."
elif [[ "$token" =~ ^[0-9a-f]{32}$ ]]; then
  fail "The secret CLOUDFLARE_API_TOKEN holds a 32-character hex ID. That is an account ID or a zone ID, not an API token."
elif [[ ! "$token" =~ ^[A-Za-z0-9_-]+$ ]]; then
  fail "The secret CLOUDFLARE_API_TOKEN has characters that an API token never has (length ${#token})."
fi

# Wrangler asks the API for the account when this variable is set but empty.
[ -n "${CLOUDFLARE_ACCOUNT_ID:-}" ] || unset CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_API_TOKEN="$token" exec pnpm exec wrangler deploy
