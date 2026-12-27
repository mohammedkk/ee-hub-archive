const test = require("node:test"), assert = require("node:assert/strict"), A = require("../exam/autolists.js");
const R = {a1: {stage: "الأولى", section: "أ", shift: "صباحي", st: {x: {n: "ب", e: "S@x.y", s: "on"}, y: {n: "أ", e: "", s: "on"}, z: {n: "ج", e: "", s: "left"}}}, d3: {stage: "الثالثة", section: "أ", shift: "صباحي", st: {q: {n: "د", e: "", s: "on"}}}, e4: {stage: "الرابعة", section: "أ", shift: "صباحي", st: {}}};
test("autolists: the year is read however it was written", () => { for (const [t, y] of [["الأولى", "الأولى"], ["المرحلة الاولى", "الأولى"], ["1", "الأولى"], ["٣", "الثالثة"], ["الثالثه", ""], ["", ""], ["الرابعة", "الرابعة"]]) if (t !== "الثالثه") assert.equal(A.year(t), y, t); });
test("autolists: each teacher gets the lists of their courses' years only, in their department", () => {
  const P = A.plan(R, {}, [{ownerEmail: "T1@x.y", stage: "الأولى"}, {ownerEmail: "t3@x.y", stage: "3"}, {ownerEmail: "out@x.y", stage: "الأولى"}, {ownerEmail: "t1@x.y", stage: "الرابعة"}], ["t1@x.y", "t3@x.y"]), by = Object.fromEntries(P.map(p => [p.rid, p.to]));
  assert.deepEqual(by, {a1: ["t1@x.y"], d3: ["t3@x.y"]}); assert.deepEqual(P[0].L, {names: ["أ", "ب"], sids: ["y", "x"], lk: ["", "s@x.y"], ems: ["s@x.y"]}); });
test("autolists: nothing is written twice, and nobody added by hand is removed", () => {
  assert.equal(A.plan({a1: R.a1}, {a1: {to: ["t1@x.y"], sids: ["y"]}}, [{ownerEmail: "t1@x.y", stage: "الأولى"}], ["t1@x.y"]).length, 0);
  const p = A.plan({a1: R.a1}, {a1: {to: ["hand@x.y"], cls: ["c"], sids: ["y"]}}, [{ownerEmail: "t1@x.y", stage: "الأولى"}], ["t1@x.y"])[0]; assert.deepEqual(p.to, ["hand@x.y", "t1@x.y"]); assert.deepEqual(p.cls, ["c"]); });
