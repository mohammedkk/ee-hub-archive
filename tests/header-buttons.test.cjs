// The language button on the home page: its short label must stay visible on phones. A plain ".lshort{display:none}" placed after the
// phone rules hid both labels, and the button looked empty.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const css = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
test("the phone rule for the short language label is not overridden later", () => {
  const phone = css.indexOf(".lshort{display:inline}"); assert.ok(phone > 0);
  assert.ok(!/(^|[^(])\.lshort\{display:none\}/.test(css.slice(phone)));
});
