// The three questions after each preparation task (assets/prelab-q.js) and what a record says about readiness.
const test = require("node:test"), assert = require("node:assert"); require("../assets/prelab-q.js"); const P = globalThis.PRELAB;
test("every fundamentals and digital experiment with a simulator has three complete questions", () => { for (const [lab, n] of [["fund", 15], ["dig", 27]]) for (let i = 1; i <= n; i++) { const q = P.of(lab, i); assert.equal(q.length, 3, lab + i);
  q.forEach(x => { assert.equal(x[1].length, 3); [x[0], x[2], ...x[1]].forEach(t => assert.ok(t.length === 2 && t[0] && t[1])); assert.equal(new Set(x[1].map(c => c[0])).size, 3); assert.equal(new Set(x[1].map(c => c[1])).size, 3); }); } });
test("readiness", () => { const s = (d, l = "fund") => P.state(l, 3, d), D = {fund_3: true, net_3: true}; assert.equal(s(null), "none"); assert.equal(s({done: D}), "part"); assert.equal(s({done: D}, "net"), "done");
  assert.equal(s({done: D, quiz: {fund_3: {a: [0, 1, 1], s: 1}}}), "help"); assert.equal(s({done: D, quiz: {fund_3: {a: [0, 0, 1], s: 2}}}), "ready"); assert.equal(P.worst(["ready", "help"]), "help"); assert.equal(P.worst(["ready", "none"]), "none"); });

// the digital answers, worked out here again
test("digital answers agree with the arithmetic", () => { const D = i => P.Q.dig[i], ans = (i, k) => D(i)[k][1][0][0];
  assert.equal(ans(27, 1), (11 ^ (11 >> 1)).toString(2).padStart(4, "0")); assert.equal(ans(21, 2), (7 - 3).toString(2).padStart(4, "0")); const add = (a, b, c = 0) => { return `S = ${(a + b + c) & 1},`; }; assert.ok(ans(16, 0).startsWith(add(1, 1))); assert.ok(ans(17, 0).startsWith(add(1, 1, 1))); assert.ok(ans(17, 2).startsWith(add(1, 0, 1)));
  const sop = (a, b, c) => +(a && !b || b && c), pos = (a, b, c) => +((a || b) && (!a || c)); assert.equal(+ans(13, 1), sop(1, 0, 0)); assert.equal(+ans(13, 2), sop(0, 1, 0)); assert.equal(+ans(14, 1), pos(1, 0, 1)); assert.equal(+ans(25, 0), 1 ^ 0 ^ 1); assert.equal(+ans(25, 1), 1); });
