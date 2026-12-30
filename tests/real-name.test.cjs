const test = require("node:test"), assert = require("node:assert"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const w = {document: {documentElement: {dataset: {}}, addEventListener() {}, querySelector() { return null; }}, addEventListener() {}, localStorage: {getItem() { return null; }, setItem() {}}, TextEncoder, TextDecoder, crypto: globalThis.crypto, URL, URLSearchParams, setTimeout, clearTimeout, console, navigator: {}, location: {href: "", search: "", hash: ""}};
w.window = w; vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "exam", "exam-core.js"), "utf8"), w);
test("a name of marks is not a name; a full name in letters is", () => {
  const ok = n => w.EXAM.realName(n);
  for (const n of ["٭٭", "٭٭ ٭٭ ٭٭", "... ... ...", "علي حسن", "a b c", ""]) assert.equal(ok(n), false, n);
  for (const n of ["محمد حمزة خضر", "زيد علي عمر", "Ali B. Hassan"]) assert.equal(ok(n), true, n);
});
