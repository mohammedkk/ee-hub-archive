const test = require("node:test"), assert = require("node:assert/strict"), M = require("../exam/rollmatch.js");
const N = "احمد أسامة فائق", P = {stage: "الأولى", section: "ج", shift: "صباحي"};
test("rollmatch: short, English and email-only accounts are found", () => {
  for (const a of [{name: "احمد اسامه"}, {name: "أحمد أسامة فائق"}, {name: "Ahmed Osama"}, {name: "ahmad usama faiq"}, {name: "احمد فائق"}, {name: "x", email: "ahmad.faiq@example.test"}, {name: "الملك", email: "ahmedosama2007@example.test"}, {name: "user", handle: "ahmed_osama"}])
    assert.ok(M.score(N, a).s >= M.MIN, JSON.stringify(a) + " " + M.score(N, a).s); });
test("rollmatch: other people are not offered", () => {
  for (const a of [{name: "احمد"}, {name: "احمد قاسم فاضل"}, {name: "محمد اسامة فائق"}, {name: "Ali Osama"}, {name: "x", email: "ahmed2006@example.test"}, {name: "Ahmed Qasim"}, {name: "x", email: "mhmd99@example.test"}])
    assert.ok(M.score(N, a).s < M.MIN, JSON.stringify(a) + " " + M.score(N, a).s); });
test("rollmatch: Hussein is not Hassan, compound names stay whole", () => {
  assert.ok(M.score("حسين علي كامل", {name: "Hussein Ali Kamil"}).s > .8); assert.ok(M.score("حسن علي كامل", {name: "Hassan Ali"}).s > M.score("حسين علي كامل", {name: "Hassan Ali"}).s);
  assert.ok(M.score("حسين عبدالكاظم فاضل", {name: "حسين عبد الكاظم"}).s > .7); assert.ok(M.score("عبدالله نعيم فاضل", {name: "Abdullah Naeem"}).s > .65); });
test("rollmatch: one account goes to its best name, linked accounts are left out", () => {
  const people = [{id: 1, n: N, ...P}, {id: 2, n: "احمد أسامة كريم", ...P}, {id: 3, n: "علي حسن كاظم", e: "z@x.y", ...P}], acc = [{uid: "a", name: "احمد اسامة فائق", email: "q@x.y", ...P}, {uid: "z", name: "علي حسن كاظم", email: "Z@x.y"}], r = M.best(people, acc);
  assert.equal(r[1].acc.uid, "a"); assert.equal(r[1].k, "same"); assert.equal(r[2], undefined); assert.equal(r[3], undefined); });
test("rollmatch: a different family name is a different person; two scripts, joined and reversed names", () => {
  for (const [n, a] of [["سالم نادر مطلوب", "سالم نادر عبود"], ["سالم نادر مطلوب", "رنا سالم نادر"], ["نادر سالم مطلوب", "نادر سالم نادر"]]) assert.ok(M.score(n, {name: a}).s < M.MIN, a + " " + M.score(n, {name: a}).s);
  for (const [n, a] of [["سالم نادر مطلوب", {name: "سالم نادر_ Salim Nadir"}], ["سالم طارق مطلوب", {name: "tariqsalim5", email: "tariqsalim5@example.test"}], ["سالم طارق مطلوب", {name: "Salimtariq04 Alkuti", email: "salimtariqalkuti@example.test"}], ["سالم نادر مطلوب", {name: "سالم نديم مطلوب"}], ["سالم كريم فاضل", {name: "salmkrymfadl"}]])
    assert.ok(M.score(n, a).s >= M.MIN, a.name + " " + M.score(n, a).s); });

test("rollmatch: the lists beside the accounts, for the department, a year and a section", () => {
  const Q = {stage: "الأولى", section: "أ", shift: "مسائي"}, people = [{id: "1", n: "سالم نادر مطلوب", e: "a@x.y", ...P}, {id: "2", n: "رنا طارق فاضل", e: "b@x.y", ...P}, {id: "3", n: N, ...Q}, {id: "4", n: "نعيم كامل جابر", ...Q}, {id: "5", n: "هدى فائق سالم", e: "none@x.y", ...Q}];
  const acc = [{uid: "a", name: "سالم نادر", email: "A@x.y", ...P, section: "C"}, {uid: "b", name: "رنا طارق", email: "b@x.y", ...Q}, {uid: "c", name: "احمد اسامة فائق", email: "c@x.y", ...Q}, {uid: "d", name: "زيد ماجد", email: "d@x.y", ...Q}, {uid: "e", name: "مها وليد", email: "e@x.y", stage: "الثالثة", section: "أ", shift: "صباحي"}, {uid: "f", name: "طالب آخر", email: "f@x.y", other: 1, ...Q}];
  const go = f => Object.fromEntries(M.compare(people, acc, M.best(people, acc), a => !a.other, f).map(x => [x.p ? x.p.id : x.a.uid, x.k]));
  assert.deepEqual(go({}), {1: "link", 2: "diff", 3: "sug", 4: "none", 5: "gone", d: "extra", e: "nolist"});
  assert.deepEqual(go({stage: "الثالثة"}), {e: "nolist"}); assert.deepEqual(go(P), {1: "link", 2: "diff"});
  assert.deepEqual(go(Q), {2: "diff", 3: "sug", 4: "none", 5: "gone", d: "extra"}); });
test("rollmatch: people with no page yet (no uid) are each a person of their own", () => { const people = [{id: "1", n: "سالم نادر مطلوب", ...P}, {id: "2", n: "رنا طارق فاضل", ...P}], acc = [{uid: "", name: "سالم نادر مطلوب", email: "a@x.y"}, {uid: "", name: "Rana Tariq", email: "b@x.y"}, {uid: "", name: "زيد ماجد", email: "c@x.y"}], b = M.best(people, acc);
  assert.equal(b[1].acc.email, "a@x.y"); assert.equal(b[2].acc.email, "b@x.y"); assert.deepEqual(M.compare(people, acc, b, () => true).filter(x => x.k === "extra").map(x => x.a.email), ["c@x.y"]); });
test("«ابوالحسن» written as one word is the same name as «ابو الحسن»", () => { const R = require("../exam/rollmatch.js"), M = R.score ? R : globalThis.ROLLMATCH; assert.ok(M.score("ابو الحسن سالم ناصر", {name: "ابوالحسن سالم ناصر", handle: "", email: ""}).s > .95); });
test("a full name with another father is another person, even when the email begins the same", () => { const R = require("../exam/rollmatch.js"), M = R.score ? R : globalThis.ROLLMATCH, e = "zainalabidensalim@x.y";
  assert.ok(M.score("زين العابدين نادر ماهر", {name: "Zainalabiden salim tariq زين العابدين سالم طارق", handle: "", email: e}).s < .5); assert.ok(M.score("زين العابدين سالم طارق", {name: "Zainalabiden", handle: "", email: e}).s > .6); });
