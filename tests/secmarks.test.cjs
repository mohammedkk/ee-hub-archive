const test = require("node:test"), assert = require("node:assert"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const w = {EXAM: {bi: a => a, esc: a => a}, document: {documentElement: {dataset: {}}}}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "exam", "secmarks.js"), "utf8"), w);
const M = w.SECMARKS, t = (k, mark, o = 10) => ({id: "t:x", k, mark, w: o}), j = x => JSON.parse(JSON.stringify(x));
test("the average: equal, by weights, and with the lowest left out", () => {
  const A = [t("quiz", 10), t("quiz", 4), t("final", 30, 60)];
  assert.equal(M.average([], {}, {}), null); assert.equal(M.average(A), 63); assert.equal(M.average(A, {quiz: 40, final: 60}), 58); assert.equal(M.average(A, {quiz: 40, final: 60}, {quiz: 1}), 70);
  assert.equal(M.average(A, {quiz: 20, monthly: 30, final: 50}), 56);            // a kind with no mark yet does not count
  assert.equal(M.average([t("quiz", 5)], {quiz: 100}, {quiz: 3}), 50);           // never drops the only mark
  assert.equal(M.average([{id: "x:1", mark: 8, w: 10}, {id: "r:fund:1", mark: 6, w: 10}], {exam: 50, report: 50}), 70);
});
test("figures of a test", () => { assert.deepEqual(j(M.stats([4, null, 10, 7, 1], 10)), {n: 4, mean: 5.5, med: 5.5, lo: 1, hi: 10, pass: 50}); assert.equal(M.stats([null], 10), null); });
test("headings and pasted tables", () => { assert.deepEqual(j(M.head("كويز 2 /10")), {k: "quiz", w: 10, n: "2"}); const T = j(M.table("ت\tالاسم\tكويز 1 /10\n1\tعلي حسن\t8\n2\tزينب كريم\t\n3\tعمر سعد\t٧٫٥")); assert.equal(T.cols.length, 1); assert.deepEqual(T.cols[0].v.map(x => x.m), [8, null, 7.5]); });
