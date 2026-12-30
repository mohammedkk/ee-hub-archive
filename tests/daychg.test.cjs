// Changes to the weekly timetable on one date (exam/daychg.js), and what they do to the evening pay form. Names are invented.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const w = {EXAM: {bi: a => a, esc: x => x}}, box = {window: w, document: {documentElement: {dataset: {}}, getElementById: () => null}, Date, String, Number, Object, Set, Map, Math, JSON, Array, console, setTimeout};
vm.createContext(box); for (const f of ["exam/crd-core.js", "assets/calendar.js", "exam/daychg.js", "exam/evepay.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), box);
const P = w.DAYCHG, plain = x => JSON.parse(JSON.stringify(x));
const T = (sh, cells, sec = "أ") => ({id: `الثانية_${sec}_${sh}`, stage: "الثانية", section: sec, shift: sh, pub: true, cells});
// Thursday 14 Jan 2027 is day 5; Sunday 17 Jan is day 1
const dept = {days: [1, 2, 3, 4, 5], halls: [{n: "1", cap: 40}, {n: "2", cap: 30}], chg: {}}, am = T("صباحي", [{d: 5, s: 0, c: "الدوائر", t: "د. سالم كاظم", te: "s@x.iq", h: "1"}, {d: 1, s: 0, c: "الرياضيات", t: "م. هدى علي", te: "h@x.iq", h: "1"}]);
const cx = {tts: [am], chg: {}, dept, exams: []}, day = (s, chg) => plain(P.day(s, [am], chg || {}, dept)), v = P.day("2027-01-14", [am], {}, dept)[0], chg = x => ({[am.id]: {L: [x]}});
test("a usual day follows the weekly timetable", () => { const d = day("2027-01-14"); assert.equal(d.length, 1); assert.deepEqual([d[0].f, d[0].e, d[0].h, d[0].st], ["08:30", "10:30", "1", ""]); assert.equal(day("2027-01-16").length, 0); });
test("cancelled, postponed, another hall, another teacher", () => {
  assert.equal(day("2027-01-14", chg(P.entry("off", v)))[0].st, "off");
  const m = chg(P.entry("move", v, {d: "2027-01-17", f: "10:30", e: "12:30", h: "2"})); assert.equal(day("2027-01-14", m)[0].st, "move"); const n = day("2027-01-17", m); assert.deepEqual(n.map(x => [x.c, x.f, x.h, x.st]), [["الرياضيات", "08:30", "1", ""], ["الدوائر", "10:30", "2", "in"]]); assert.equal(day("2027-01-21", m)[0].st, "");
  const h = day("2027-01-14", chg(P.entry("hall", v, {h: "2"})))[0]; assert.deepEqual([h.h, h.oh], ["2", "1"]); const s = day("2027-01-14", chg(P.entry("sub", v, {nt: "م. هدى علي", ne: "h@x.iq"})))[0]; assert.deepEqual([s.te, s.ote], ["h@x.iq", "s@x.iq"]); });
test("a second change replaces the first, old ones are dropped", () => { const a = P.entry("off", v), b = P.entry("hall", v, {h: "2"}), L = P.put([{...a, d: "2026-01-01"}, a], b, "2027-01-10"); assert.equal(L.length, 1); assert.equal(L[0].k, "hall"); });
test("free halls: lectures, changes and exams take a hall; a cancelled lecture frees it", () => { const q = {d: "2027-01-14", f: "09:00", e: "10:00"}, F = c => plain(P.free(q, c)).map(h => h.n); assert.deepEqual(F(cx), ["2"]); assert.deepEqual(F({...cx, chg: chg(P.entry("off", v))}), ["1", "2"]);
  assert.deepEqual(F({...cx, exams: [{pub: true, rows: [{date: q.d, from: "09:00", to: "12:00", halls: ["2"], c: "x"}]}]}), []); });
test("suggested times: section, teacher and a hall are free", () => { const G = plain(P.suggest(v, cx, 3, "2027-01-10")); assert.equal(G.length, 3); G.forEach(g => { const k = P.taken({...g, rid: v.rid, t: v.t, te: v.te, skip: v}, cx); assert.ok(!k.sec && !k.tch && !k.halls[g.h]); assert.ok(dept.days.includes(P.wd(g.d))); }); assert.ok(!G.some(g => g.d === "2027-01-17" && g.f === "08:30")); });
test("the pay form: a cancelled lecture is unticked, a postponed one is claimed on its new date, a substitute claims theirs", () => {
  const ev = T("مسائي", [{d: 5, s: 0, c: "الدوائر", t: "د. سالم كاظم", te: "s@x.iq", h: "1"}]), b = P.day("2027-01-14", [ev], {}, dept)[0], me = {em: "s@x.iq", name: "سالم كاظم"}, E = (x, who = me) => plain(w.EVEPAY.build("2027-01", [{...ev, ay: "2026-2027"}], {...dept, chg: x ? {[ev.id]: {L: [x]}} : {}}, who, "2027-01-31"));
  const n = E().filter(r => r.on).length, at = (L, d) => L.find(r => r.d === d); assert.ok(at(E(), "2027-01-14").on); assert.equal(at(E(P.entry("off", b)), "2027-01-14").on, false);
  const m = E(P.entry("move", b, {d: "2027-01-18", f: "14:30", e: "16:30", h: "2"})); assert.equal(m.filter(r => r.on).length, n); assert.ok(at(m, "2027-01-18").on && !at(m, "2027-01-14").on);
  const s = P.entry("sub", b, {nt: "م. هدى علي", ne: "h@x.iq"}); assert.equal(at(E(s), "2027-01-14").on, false); assert.deepEqual(E(s, {em: "h@x.iq", name: "هدى علي"}).map(r => [r.d, r.on]), [["2027-01-14", true]]); });
test("a whole day off also cancels a changed lecture and a postponed one due that day", () => { const D = P.day("2027-01-17", [am], {[am.id]: {L: [P.entry("move", v, {d: "2027-01-17", f: "10:30", e: "12:30", h: "2"})]}}, dept), R = P.allOff(D, "عطلة طارئة"); let L = []; R.forEach(r => { L = P.put(L, r.x, "2027-01-10"); });
  assert.equal(L.length, 2); assert.equal(day("2027-01-17", {[am.id]: {L}}).filter(x => P.live(x)).length, 0); assert.equal(day("2027-01-14", {[am.id]: {L}})[0].st, "off"); });
