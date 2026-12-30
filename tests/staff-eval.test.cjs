// The teachers' list, what the portal recorded about each, and the evaluation's sum (exam/staff-eval.js). Names are invented.
const {test} = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const w = {}, box = {window: w, Date, String, Number, Object, Set, Map, Math, Intl}; for (const f of ["exam/crd-core.js", "exam/staff-eval.js"]) vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), box);
const E = w.STAFFEVAL, eq = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b)), L = (t, o = {}) => ({rid: "r1", stage: "الأولى", section: "أ", shift: "صباحي", d: 1, f: "08:30", e: "10:30", c: "دوائر", t, te: "", h: "", k: "نظري", ...o});
test("one line for each person, however the name is written", () => {
  const P = E.people([{em: "s@x", title: "م.م", name: "سالم ناصر كريم"}, {em: "z@x", title: "د.", name: "بلا محاضرات هنا"}], [L("م.م سالم ناصر"), L("أ.د حازم فهد", {c: "هوائيات"}), L("أ.د حازم فهد خزعل", {d: 2}), L("م.م سالم ناصر + م.م هدى علي", {k: "عملي", c: "مختبر"}), L("م.م هدى"), L("x", {te: "s@x", rid: "r2"}), L("")]);
  const by = n => P.find(p => p.n.includes(n)); assert.equal(P.length, 5);   // سالم, بلا محاضرات, حازم (two forms), هدى علي, هدى (one word joins nobody)
  assert.equal(by("سالم").hrs, 6); assert.equal(by("سالم").pr, 2); assert.equal(by("سالم").sec.length, 2); assert.equal(by("حازم").n, "أ.د حازم فهد خزعل"); assert.equal(by("حازم").hrs, 4); eq(by("هدى علي").lec[0].with, ["م.م سالم ناصر"]); assert.equal(by("بلا").hrs, 0);
});
test("two longer names: the short one is not given to either", () => { const P = E.people([], [L("نور علي"), L("نور علي جاسم"), L("نور علي حسن")]); assert.equal(P.length, 3); });
test("the weights make 100 and the sum follows them", () => {
  assert.equal(E.AXES.reduce((a, x) => a + x.w, 0), 100); for (const a of E.AXES) assert.equal(a.L.reduce((s, i) => s + i[1], 0), 100);
  const all = {}; E.AXES.forEach(a => a.L.forEach(i => { all[i[0]] = i[1]; })); eq([E.sum(all).tot, E.sum(all).left, E.band(100)[1]], [100, 0, "امتياز"]);
  const {t1, ...rest} = all; eq([E.sum(rest).tot, E.sum(rest).left], [90, 1]); assert.equal(E.sum({...all, t1: 0}).left, 0); eq([89.9, 80, 79.9, 70, 69].map(n => E.band(n)[1]), ["جيد جداً", "جيد جداً", "جيد", "جيد", "ضعيف"]);
});
test("activity counts only this person's records, and leaves out what could not be read", () => {
  const p = E.people([{em: "s@x", name: "سالم ناصر كريم"}], [L("سالم ناصر")])[0], n = (A, a) => (A.find(r => r.a.includes(a)) || {}).n;
  const A = E.activity(p, {exams: {a: {pub: true, rows: [{date: "2027-01-02", inv: [{n: "سالم ناصر"}, {n: "هدى علي"}]}, {date: "2027-01-03", inv: [{n: "x", e: "s@x"}]}]}, b: {pub: false, rows: [{inv: [{n: "", e: "s@x"}]}]}}, chg: {r1: {L: [{k: "off", te: "s@x", t: "", d: "2026-12-01"}, {k: "hall", te: "s@x", t: ""}]}}, abs: {c: {te: "s@x", n: 7}, d: {te: "o@x", n: 9}}, sent: {r: {to: ["s@x"]}}, marks: null, saai: [{te: "s@x"}], reqs: [], cls: [], page: null, works: null});
  eq([n(A, "مراقبات"), n(A, "أُلغيت"), n(A, "حضور"), n(A, "قوائم"), n(A, "السعي"), n(A, "الدرجات النهائية")], [2, 1, 7, 1, 1, undefined]);
  assert.equal(E.find([{ay: "y", te: "", n: "م.م سالم ناصر كريم", id: "k"}], p, "y").id, "k"); assert.equal(E.find([{ay: "z", te: "s@x"}], p, "y"), null);
});
test("the marks are kept as one text the security rules can check", () => {
  const all = {}; E.AXES.forEach(a => a.L.forEach(i => { all[i[0]] = i[1]; })); const t = E.pack(all); eq(E.unpack(t), all); assert.equal(E.sum(E.unpack(E.pack({t1: 0, e5: 7}))).left, 11); eq(E.unpack(t.replace("60", "61")).s1, undefined); eq(E.unpack("x"), {});
  const r = fs.readFileSync(path.join(__dirname, "..", "firestore.exam.rules"), "utf8"), [d, f] = [...r.slice(r.indexOf("match /evals/")).matchAll(/'(\^\(20[^']+\$)'/g)].map(m => new RegExp(m[1]));
  assert.ok(f.test(t) && d.test(t) && d.test(E.pack({})) && !f.test(E.pack({t1: 5}))); E.AXES.flatMap(a => a.L).forEach(([k, top]) => { for (let v = 0; v <= top; v++) assert.ok(f.test(E.pack({...all, [k]: v})), k + v); assert.ok(!f.test(E.pack({...all, [k]: top + 1})), k); });
});
