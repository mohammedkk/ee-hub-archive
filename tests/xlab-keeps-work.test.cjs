// The advanced labs ask to save several times a second while they run. The write must not be pushed back each time (28 Dec 2026: readings were lost
// on reopening the page). No lab manual is published as a plain PDF, and no manual key is in the repository.
const {test} = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path"), R = path.join(__dirname, "..");
test("a waiting save is not postponed", () => { const s = fs.readFileSync(path.join(R, "assets/xlab-core.js"), "utf8"); assert.match(s, /function save\(\) \{ if \(!saveT\) saveT = setTimeout\(keep/); assert.match(s, /pagehide/); });
test("lab manuals are encrypted and linked to the reader", () => { for (const d of fs.readdirSync(path.join(R, "vlab"), {withFileTypes: true})) if (d.isDirectory()) assert.ok(!fs.readdirSync(path.join(R, "vlab", d.name)).some(f => /\.pdf$/i.test(f)), d.name);
  for (const m of JSON.parse(fs.readFileSync(path.join(R, "manuals/index.json")))) { const j = fs.readFileSync(path.join(R, "manuals", m.id, "meta.json"), "utf8"); assert.ok(!/"k"\s*:/.test(j), m.id); } });
