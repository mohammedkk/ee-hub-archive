// After signing in the student is sent back only to a page of this portal, never to another site (open redirect).
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "assets", "account.js"), "utf8"), line = src.match(/^const nextUrl = .*$/m)[0];
const run = q => vm.runInNewContext(line + "; nextUrl()", {URL, URLSearchParams, location: {origin: "https://mohammedkk.github.io", search: "?next=" + encodeURIComponent(q)}});
test("the return page after sign-in stays on the portal", () => {
  for (const q of ["/\\evil.com", "//evil.com", "https://evil.com", "/\tevil.com", "javascript:alert(1)", "", "evil.com"]) assert.equal(run(q), "/account.html", q);
  assert.equal(run("/exam/teacher.html?x=1#ad"), "/exam/teacher.html?x=1#ad");
});
