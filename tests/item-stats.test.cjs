// Question quality in the teacher's results: facility and discrimination as documented for large exam systems (exam/teacher.js itemStats)
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../exam/teacher.js"), "utf8"), a = src.indexOf("const ITEM_MIN"), b = src.indexOf("const ITEM_V");
const itemStats = new Function(src.slice(a, b) + ";return itemStats;")();
const q = (xy, pt) => ({n: xy.length, ok: xy.filter(p => p[0]).length, q: {x: 1, ...(pt ? {pt} : {})}, xy});
test("facility and discrimination", () => {
  const rest = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const R = itemStats({good: q(rest.map(r => [r > 5 ? 1 : 0, r])), wrongKey: q(rest.map(r => [r > 5 ? 0 : 1, r])), easy: q(rest.map(r => [1, r])), none: q(rest.map(r => [0, r])), few: q([[1, 5], [0, 2]]), heavy: q(rest.map(r => [r > 5 ? 2 : 1, r]), 2)});
  const g = id => R.find(x => x.id === id);
  assert.equal(g("good").f, 50); assert.ok(g("good").d > 80); assert.equal(g("good").v, "good");
  assert.ok(g("wrongKey").d < 0); assert.equal(g("wrongKey").v, "bad");
  assert.equal(g("easy").d, null); assert.equal(g("easy").v, "easy");
  assert.equal(g("none").v, "bad"); assert.equal(g("few").d, null); assert.equal(g("few").v, "few");
  assert.equal(g("heavy").f, 75);   // 1.5 of 2 marks on average
  assert.equal(R[0].v, "bad");      // what needs attention comes first
});
