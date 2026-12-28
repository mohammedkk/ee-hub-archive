// The review steps: 1, 3, 7, 14, 30 days, and the list kept on two devices (assets/review.js).
const {test} = require("node:test"), assert = require("node:assert"), R = require("../assets/review.js");
test("a missed question climbs the steps and then leaves the list", () => {
  let e = R.next(undefined, false, 100); assert.deepEqual(e, [0, 101]); const days = [];
  while (e) { days.push(e[1]); e = R.next(e, true, e[1]); } assert.equal(e, 0); assert.deepEqual(days, [101, 104, 111, 125, 155]);
});
test("right first time, or before its day: no change; wrong again: back to the start", () => {
  assert.equal(R.next(undefined, true, 5), undefined); assert.equal(R.next([2, 20], true, 19), undefined); assert.deepEqual(R.next([3, 20], false, 12), [0, 13]);
});
test("changes made offline lie over the server's list, a mastered question stays out", () => {
  assert.deepEqual(R.lay({a: [0, 1], b: [1, 2]}, {a: 0, c: [0, 9]}), {b: [1, 2], c: [0, 9]});
  assert.deepEqual(R.due({a: [0, 5], b: [0, 3], c: [0, 9]}, 5), ["b", "a"]);
  assert.equal(Object.keys(R.cap(Object.fromEntries(Array.from({length: 450}, (_, i) => ["k" + i, [0, i]])))).length, 400);
});
test("every self-test question has a key of its own", () => {
  const Q = Object.entries(require("../scripts/quizzes.json")).filter(([k]) => k[0] !== "_").flatMap(([, v]) => v.map(q => q[0])), by = {}; Q.forEach(t => { const k = R.key(t); assert.ok(!by[k] || by[k] === t, t); by[k] = t; });
});
