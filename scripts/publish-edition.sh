#!/usr/bin/env bash
# Runs the daily pipeline and pushes the new edition; the push redeploys the site.
# Needs COINGECKO_API_KEY (or .env) and a funded devnet keypair (data/devnet-keypair.json or SOLANA_SECRET_KEY).
set -euo pipefail
cd "$(dirname "$0")/.."
export NODE_NO_WARNINGS=1
npm run -s daily
git add data/cohort.json public/data
if git diff --cached --quiet; then
  echo "No changes to publish."
  exit 0
fi
git commit -q -m "Daily edition $(date -u +%Y-%m-%d)" -m "${COMMIT_TRAILERS:-}"
git pull -q --rebase origin main
git push -q origin HEAD:main
echo "Published edition $(date -u +%Y-%m-%d)."
