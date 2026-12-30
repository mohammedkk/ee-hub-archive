// Every page hides itself when another site shows it in a frame (clickjacking): the build adds the guard after the CSP.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const ROOT = path.join(__dirname, ".."), skip = /^(scripts|node_modules|tests|library[\\/]books|books)([\\/]|$)/;
const walk = d => fs.readdirSync(path.join(ROOT, d), {withFileTypes: true}).flatMap(e => { const r = path.join(d, e.name); return skip.test(r) || e.name.startsWith(".") ? [] : e.isDirectory() ? walk(r) : r.endsWith(".html") ? [r] : []; });
test("every page with a CSP carries the frame guard", () => {
  const miss = walk("").filter(f => { const t = fs.readFileSync(path.join(ROOT, f), "utf8"); return t.includes("Content-Security-Policy") && !t.includes('id="mhk-fg"'); });
  assert.deepEqual(miss, []);
});
