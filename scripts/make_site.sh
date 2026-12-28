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
git ls-files -z | grep -zvE '^(tests/|scripts/|\.github/|node_modules/|firestore[^/]*\.rules$|.*\.gs$|firebase\.json$|[^/]*\.md$|LOCAL-BACKUP|package(-lock)?\.json$|\.gitignore$)' \
  | xargs -0 -I{} cp --parents {} "$OUT/"
# minify the site's scripts; a file that does not minify cleanly is kept as it is
n=0; kept=0
while IFS= read -r -d '' f; do
  case "$f" in */lib/*|*.min.js) continue;; esac
  if npx --no-install terser "$f" --compress --mangle --comments false -o "$f.tmp" 2>/dev/null; then mv "$f.tmp" "$f"; n=$((n+1)); else rm -f "$f.tmp"; kept=$((kept+1)); fi
done < <(find "$OUT/assets" "$OUT/exam" "$OUT/hub" -name '*.js' -print0 2>/dev/null)
echo "minified $n scripts, kept $kept as they were"
touch "$OUT/.nojekyll"
