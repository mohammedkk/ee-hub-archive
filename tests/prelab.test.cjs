// The three questions after each preparation task (assets/prelab-q.js) and what a record says about readiness.
const test = require("node:test"), assert = require("node:assert"); require("../assets/prelab-q.js"); const P = globalThis.PRELAB;
test("every fundamentals experiment with a simulator has three complete questions", () => { for (let i = 1; i <= 15; i++) { const q = P.of("fund", i); assert.equal(q.length, 3, "e" + i);
  q.forEach(x => { assert.equal(x[1].length, 3); [x[0], x[2], ...x[1]].forEach(t => assert.ok(t.length === 2 && t[0] && t[1])); assert.equal(new Set(x[1].map(c => c[0])).size, 3); assert.equal(new Set(x[1].map(c => c[1])).size, 3); }); } });
test("readiness", () => { const s = (d, l = "fund") => P.state(l, 3, d), D = {fund_3: true, dig_3: true}; assert.equal(s(null), "none"); assert.equal(s({done: D}), "part"); assert.equal(s({done: D}, "dig"), "done");
  assert.equal(s({done: D, quiz: {fund_3: {a: [0, 1, 1], s: 1}}}), "help"); assert.equal(s({done: D, quiz: {fund_3: {a: [0, 0, 1], s: 2}}}), "ready"); assert.equal(P.worst(["ready", "help"]), "help"); assert.equal(P.worst(["ready", "none"]), "none"); });
