// What an exam timetable lacks and clashes with (exam/exam-check.js). Invented names only.
const test = require("node:test"), assert = require("node:assert"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const w = {document: {documentElement: {dataset: {}}}}; w.window = w; vm.createContext(w); for (const f of ["crd-core.js", "exam-check.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "exam", f), "utf8"), w);
const E = w.EXCHECK, ST = n => Object.fromEntries([...Array(n)].map((_, i) => ["s" + i, {n: "ط" + i}])), row = o => ({date: "2027-01-03", from: "09:00", to: "12:00", stage: "الثانية", shift: "", c: "دوائر", halls: ["2"], inv: [{n: "سالم ناصر جابر (قاعة 2)", e: ""}], ...o});
const run = (rows, o = {}) => E.run({x: {id: "x", rows}, dept: {halls: [{n: "1", cap: 40}, {n: "2", cap: 40}], ...o.dept}, tt: o.tt, rolls: o.rolls, others: o.others, today: "2027-01-01"}).map(q => q.k);
test("nothing to say of a complete exam, nor of one that is over", () => { assert.deepEqual([...run([row({})])], []); assert.deepEqual([...run([row({date: "2026-12-30", halls: [], inv: []})])], []); });
test("missing halls and invigilators", () => { assert.deepEqual([...run([row({halls: [], inv: []})])], ["nohall", "noinv"]); assert.deepEqual([...run([row({halls: ["1", "2"]})])], ["noinv"]); });
test("one person in two halls", () => {
  assert.deepEqual([...run([row({halls: ["1", "2"], inv: [{n: "سالم ناصر (قاعة 1)"}, {n: "م.م سالم ناصر (قاعة 2)"}]})])], ["twohalls"]);
  assert.deepEqual([...run([row({}), row({stage: "الثالثة", halls: ["1"], inv: [{n: "سالم ناصر جابر"}]})])], ["twohalls"]);
  assert.deepEqual([...run([row({}), row({stage: "الثالثة"})])], []);   // two years in one hall under one invigilator is one sitting
});
test("seats: only where the halls and the lists are known", () => { const R = {a: {stage: "الثانية", shift: "صباحي", st: ST(41)}};
  assert.deepEqual([...run([row({})], {rolls: R})], ["cap"]); assert.deepEqual([...run([row({}), row({stage: "الثالثة"})], {rolls: R})], []); assert.deepEqual([...run([row({shift: "مسائي"})], {rolls: R})], []); });
test("a lecture in the hall or of the invigilator, in a year whose classes go on", () => { const d = new Date("2027-01-03T12:00:00Z").getUTCDay() + 1; assert.equal(d, 1);   // Sunday
  const t = (stage, o) => ({stage, section: "أ", shift: "صباحي", pub: true, cells: [{d: 1, s: 0, c: "رياضيات", t: "هدى كريم", h: "قاعة 2", ...o}]}), dept = {terms: {c1: {"الأولى": ["2026-11-15", ""], "الثانية": ["2026-10-01", "2027-01-20"]}}};
  assert.deepEqual([...run([row({})], {dept, tt: {a: t("الأولى")}})], ["lecture"]); assert.deepEqual([...run([row({})], {dept, tt: {a: t("الأولى", {h: "1", t: "سالم ناصر"})}})], ["lecture"]);
  assert.deepEqual([...run([row({})], {dept, tt: {a: t("الثانية")}})], []); assert.deepEqual([...run([row({date: "2027-01-04"})], {dept, tt: {a: t("الأولى")}})], []); assert.deepEqual([...run([row({})], {dept: {}, tt: {a: t("الأولى")}})], []); });
test("a hall taken by another timetable, the duties, and the front page", () => {
  assert.deepEqual([...run([row({})], {others: [{id: "y", pub: true, title: "أخرى", rows: [row({stage: "الرابعة"})]}]})], ["hallex"]);
  const L = E.load({rows: [row({}), row({stage: "الثالثة"}), row({date: "2027-01-05", inv: [{n: "سالم ناصر جابر", e: "a@b.c"}]})]}); assert.equal(L.length, 1); assert.equal(L[0].c, 2); assert.equal(L[0].e, "a@b.c");
  const b = E.brief({all: [{id: "x", pub: true, rows: [row({}), row({date: "2027-01-05", halls: [], inv: []})]}], dept: {halls: []}, tt: {}, rolls: {}, today: "2027-01-01"}); assert.equal(b.days, 1); assert.equal(b.first, "2027-01-05"); });
test("a missing hall comes with the halls free at that time", () => { const t = {stage: "الأولى", section: "أ", shift: "صباحي", pub: true, cells: [{d: 1, s: 0, c: "رياضيات", t: "هدى كريم", h: "1"}]};
  const L = E.run({x: {id: "x", rows: [row({halls: [], inv: [{n: "ليلى حسن"}]})]}, dept: {halls: [{n: "1", cap: 40}, {n: "2", cap: 40}], terms: {c1: {"الأولى": ["2026-11-15", ""]}}}, tt: {t}, today: "2027-01-01"}); assert.equal(L.length, 1); assert.match(L[0].ar, /في هذا الوقت: 2$/); });
test("a short name and the full one are one person, unless their accounts differ", () => { const L = (a, b) => E.load({rows: [row({inv: [a]}), row({date: "2027-01-05", inv: [b]})]}).length;
  assert.equal(L({n: "سالم ناصر"}, {n: "سالم ناصر جابر", e: "a@b.c"}), 1); assert.equal(L({n: "سالم ناصر", e: "x@b.c"}, {n: "سالم ناصر جابر", e: "a@b.c"}), 2); assert.equal(L({n: "سالم ناصر"}, {n: "سالم كريم"}), 2); });
test("the coordinator's page loads it before its own script", () => { const h = fs.readFileSync(path.join(__dirname, "..", "exam", "coordinator.html"), "utf8"), i = h.indexOf("/exam/exam-check.js"); assert.ok(i > h.indexOf("/exam/crd-core.js") && i < h.indexOf("/exam/coordinator.js") && i > 0); });
