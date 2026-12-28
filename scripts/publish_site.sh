#!/usr/bin/env bash
# Put the public copy (scripts/make_site.sh) into the public repository that GitHub Pages serves.
# Usage: bash scripts/publish_site.sh <git address of the public repository> [folder of the public copy]
# It refuses to go back to an older version number: phones and the app update only to a higher one.
set -euo pipefail
TO="$1"; SITE="$(cd "${2:-_site}" && pwd)"; WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
num() { node -e 'try{console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).n||0)}catch(e){console.log(0)}' "$1"; }
[ -f "$SITE/index.html" ] && [ -f "$SITE/sw.js" ] && [ "$(num "$SITE/assets/version.json")" -gt 0 ] || { echo "the public copy is not complete"; exit 1; }
git clone -q --depth 1 "$TO" "$WORK/pub"; cd "$WORK/pub"
new=$(num "$SITE/assets/version.json"); old=$(num assets/version.json)
[ "$new" -ge "$old" ] || { echo "version $new is older than the published $old: nothing published"; exit 1; }
git ls-files -z | xargs -0 -r rm -f; cp -a "$SITE/." .
cat > README.md <<'T'
# بوابة الهندسة الكهربائية — Electrical Engineering Hub
https://mohammedkk.github.io · © Mohammed Hamzah Khudhur. All rights reserved.

This repository holds only the built copy of the site. It is written by a program: a change made here is lost at the next publishing.
T
cp README.md CLAUDE.md; echo "Do not edit or push here. Work in the private source repository; its workflow \"Publish the site\" writes this one." >> CLAUDE.md
git add -A; if git diff --cached --quiet; then echo "nothing new"; exit 0; fi
git -c user.name="mohammedkk" -c user.email="Mohammad.Hamzah@uowasit.edu.iq" commit -qm "Version $new"
git push -q origin HEAD:main; echo "published version $new (was $old)"
