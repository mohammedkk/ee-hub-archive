#!/usr/bin/env bash
# Build the public copy of the site, the only thing the public repository holds (.github/workflows/publish.yml).
# - Only what the browser needs goes out: no tests, scripts, rules, notes or workflow files.
# - The site's own code is minified (short names, no comments): hard to read and reuse. The sources stay in the private repository.
# Usage: bash scripts/make_site.sh [folder]      (needs terser: npm i --no-save terser@5)
set -euo pipefail
OUT="${1:-_site}"
rm -rf "$OUT" && mkdir -p "$OUT"
# copy the tracked files, minus everything that is not part of the site
git ls-files -z | grep -zvE '^(tests/|scripts/|\.github/|node_modules/|firestore[^/]*\.rules$|.*\.(gs|md)$|firebase\.json$|LOCAL-BACKUP|package(-lock)?\.json$|\.gitignore$)' \
  | xargs -0 cp --parents -t "$OUT/"
node scripts/make_site.mjs "$OUT"
touch "$OUT/.nojekyll"
# the last look: nothing private went out
if find "$OUT" \( -name '*.rules' -o -name '*.gs' -o -name '*.md' -o -name '*.py' -o -name '*.test.*' -o -name '.env*' -o -name '*.pem' -o -path '*/tests/*' -o -path '*/scripts/*' \) | grep .; then echo "a private file is in the public copy"; exit 1; fi
