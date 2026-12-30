#!/usr/bin/env bash
# Build the copy of the site that GitHub Pages serves (.github/workflows/pages.yml), when the repository is private
# and Pages is set to deploy from GitHub Actions.
# - Only what the browser needs goes out: no tests, scripts, rules, notes or workflow files.
# - The site's own JavaScript is minified (shorter names, no comments), so the served code is hard to read and reuse.
#   The sources stay in the private repository.
set -euo pipefail
OUT="${1:-_site}"
rm -rf "$OUT" && mkdir -p "$OUT"
# copy the tracked files, minus everything that is not part of the site
git ls-files -z | grep -zvE '^(tests/|scripts/|\.github/|node_modules/|firestore[^/]*\.(rules|json)$|.*\.gs$|firebase\.json$|(.*/)?[^/]*\.md$|LOCAL-BACKUP|package(-lock)?\.json$|\.gitignore$)' \
  | xargs -0 -I{} cp --parents {} "$OUT/"
# the scripts, in their own files and inside the pages (the simulators live there)
node scripts/minify_site.mjs "$OUT"
touch "$OUT/.nojekyll"
