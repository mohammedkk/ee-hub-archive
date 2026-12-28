const test = require("node:test"), assert = require("node:assert"), S = require("../exam/secdist.js");
const C = [{id: "am", stage: "الأولى", section: "أ", shift: "صباحي", members: {u1: "approved", u9: "rejected"}}, {id: "cp", stage: "الأولى", section: "ج", shift: "مسائي", members: {}}], P = (id, x) => ({id, role: "stu", univ: "جامعة واسط", dept: "الكهرباء", stage: "الأولى", section: "أ", shift: "صباحي", ...x});
const k = p => (S.audit([p], C)[0] || {}).k;
test("sections written by hand are read as a person reads them", () => {
  assert.deepEqual(["C", "\u200eB", "شعبة ج", "ا", "بدون شعبة", "مسائي", ""].map(S.section), ["ج", "ب", "ج", "أ", "", "", ""]);
  assert.equal(S.stage("المرحلى الاولى"), "الأولى"); assert.equal(S.stage("خريج إعدادية"), ""); assert.equal(S.shift("بلا"), "");
});
test("each student gets one state, and nothing is guessed", () => {
  assert.equal(k(P("u1")), "in"); assert.equal(k(P("u2")), "ready"); assert.equal(k(P("u3", {section: "C", shift: "مسائي"})), "ready");
  assert.equal(k(P("u1", {section: "ب"})), "wrong"); assert.equal(k(P("u9")), "rej"); assert.equal(k(P("u4", {shift: "بلا"})), "miss"); assert.equal(k(P("u5", {section: "د"})), "none");
  assert.equal(k(P("u6", {stage: "الثانية"})), undefined); assert.equal(k(P("u7", {dept: "الحاسبات"})), undefined); assert.equal(k(P("u8", {role: "tch"})), undefined); assert.equal(k(P("ua", {stage: "خريج إعدادية"})), "miss");
});
