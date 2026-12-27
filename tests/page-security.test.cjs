// Every page the site serves restricts where scripts may come from (a Content-Security-Policy meta), and every page that starts
// Firebase loads App Check right after firebase-app-compat.js (assets/appcheck.js), so enforcement can be switched on safely.
const {test} = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), {execSync} = require("node:child_process");
const root = require("node:path").join(__dirname, "..");
const pages = execSync("git ls-files '*.html'", {cwd: root, encoding: "utf8"}).split("\n").filter(f => f && !/^(tests|scripts)\//.test(f));
test("every page has the script policy", () => {
  for (const f of pages) { const s = fs.readFileSync(root + "/" + f, "utf8");
    if (!/<meta charset/i.test(s)) continue;
    assert.match(s, /http-equiv="Content-Security-Policy" content="script-src 'self'[^"]*object-src 'none'/, f + " has no script policy"); }
});
test("every Firebase page loads App Check right after the app library", () => {
  for (const f of pages) { const s = fs.readFileSync(root + "/" + f, "utf8"), i = s.indexOf("firebase-app-compat.js\"></script>");
    if (i < 0) continue;
    const next = s.slice(i, i + 260);
    assert.ok(/firebase-app-check-compat\.js"><\/script>\s*<script src="\/assets\/appcheck\.js"><\/script>/.test(next), f + " starts Firebase without App Check"); }
});
