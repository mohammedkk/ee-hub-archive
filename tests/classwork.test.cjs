// Assignments and the course survey, the parts that need no database (exam/work-core.js).
const {test} = require("node:test"), assert = require("node:assert"), W = require("../exam/work-core.js");
test("rubrics: every ready one is whole, and a grade is refused when a criterion is missing or too high", () => {
  for (const [k, v] of Object.entries(W.TPL)) { const R = v[2].map(c => ({t: c[0], m: c[2]})); assert.equal(W.total(R), 10, k); }
  const R = [{t: "a", m: 6}, {t: "b", m: 4}]; assert.deepEqual(W.grade(R, ["5.5", "4"]), [[5.5, 4], 9.5]); assert.equal(W.grade(R, ["5", ""]), null); assert.equal(W.grade(R, ["7", "1"]), null); assert.equal(W.grade(R, ["-1", "1"]), null); assert.deepEqual(W.grade(R, [0, 0]), [[0, 0], 0]);
});
test("where a student stands", () => { const t = {due: 100, open: true, late: false}, s = (x, sub, mark, now) => W.state({...t, ...x}, sub, mark, now);
  assert.equal(s({}, null, null, 50), "todo"); assert.equal(s({}, null, null, 150), "missed"); assert.equal(s({late: true}, null, null, 150), "lateok"); assert.equal(s({}, {at: 90}, null, 150), "sent"); assert.equal(s({}, {at: 110}, null, 150), "late"); assert.equal(s({}, {at: 90}, {m: 1}, 150), "graded"); assert.equal(s({open: false}, null, null, 50), "closed"); });
test("survey figures", () => { assert.deepEqual(W.quest([5, 5, 4, 3, 1]), {n: 5, avg: 3.6, agree: 60, d: [2, 1, 1, 0, 1]}); assert.equal(W.quest([]).avg, null); });
test("only a safe link and a real picture reach the teacher's screen", () => {
  assert.equal(W.link("javascript:alert(1)"), null); assert.equal(W.link("http://a.b"), null); assert.equal(W.link(""), ""); assert.equal(W.link(" https://drive.google.com/a "), "https://drive.google.com/a");
  assert.equal(W.pic('data:image/jpeg;base64,AA" onerror="x'), ""); assert.equal(W.pic("data:image/svg+xml;base64,AA"), ""); assert.equal(W.pic("data:image/jpeg;base64,AAA="), "data:image/jpeg;base64,AAA=");
});
test("a due date falls on its own day in Iraq", () => { assert.deepEqual(W.dueRow("و", Date.parse("2027-01-04T21:30:00Z")), {date: "2027-01-05", s: "00:30", c: "و"}); });
