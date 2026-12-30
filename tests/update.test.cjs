// the required update (assets/update.js): what a device is told, and when the page closes for it
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), {plan} = require("../assets/update.js"), R = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const M = 60e3, T = 1e12, L = (...a) => ({n: a.at(-1)[0], log: a.map(([n, m]) => ({n, t: T + m * M}))});
test("nothing for a device on the last version", () => { assert.equal(plan(L([5, 0]), 5, T), null); assert.equal(plan(L([5, 0]), 0, T), null); assert.equal(plan(null, 5, T), null); });
test("a notice each half hour, required after three hours from the first version missed", () => {
  const v = L([4, -900], [5, 0], [6, 100]); assert.deepEqual([0, 29, 30, 61, 121, 179].map(m => { const p = plan(v, 4, T + m * M); return [p.slot, p.level, p.must]; }), [[0, 1, false], [0, 1, false], [1, 1, false], [2, 2, false], [4, 3, false], [5, 3, false]]);
  assert.equal(plan(v, 4, T + 180 * M).must, true); assert.equal(plan(v, 5, T + 180 * M).must, false, "the time counts from the version this device missed"); });
test("more than two published versions missed: required at once", () => { const v = L([5, 0], [6, 60], [7, 120]); assert.equal(plan(v, 4, T + 119 * M).missed, 3); assert.equal(plan(v, 4, T + 121 * M).must, true); assert.equal(plan(v, 5, T + 121 * M).must, false);
  const w = L([5, 0], [6, 5], [7, 10], [8, 40]); assert.equal(plan(w, 4, T + 50 * M).missed, 1, "versions within one hour are one"); assert.equal(plan(w, 4, T + 50 * M).must, false); });
test("a version file without the log still works", () => { const p = plan({n: 6, date: "2026-12-30 22:00"}, 5, Date.parse("2026-12-30T22:40:00+03:00")); assert.equal(p.slot, 1); assert.equal(p.missed, 1); });
test("the published file carries the log, and the exam pages do not load the updater", () => { const v = JSON.parse(R("assets/version.json")); assert.equal(v.log.at(-1).n, v.n); assert.ok(v.log.every((x, i, a) => !i || (x.n > a[i - 1].n && x.t >= a[i - 1].t)));
  for (const f of ["exam/index.html", "exam/sim.html"]) assert.ok(!/sitenav\.js|update\.js|assets\/app\.js/.test(R(f)), f); assert.match(R("assets/update.js"), /window\.top !== window\.self/); });
