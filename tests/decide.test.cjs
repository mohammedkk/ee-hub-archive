// The judge behind «مركز القرارات» (exam/decide.js): made-up people, the shapes seen in real use.
const test = require("node:test"), assert = require("node:assert/strict");
globalThis.ROLLMATCH = require("../exam/rollmatch.js"); const J = require("../exam/decide.js");
const li = (n, r = "الأولى · ب · صباحي") => ({n, r, stage: "الأولى", section: "ب", shift: "صباحي"}), nm = (now, was, e, l, x) => { const v = J.name({now, was, e, li: l ? li(l) : null, ...x}); return [v.lv, v.b, v.rec].join(" "); };
test("a name the official list carries, and the former one agrees: no question", () => {
  assert.equal(nm("سارة كريم", "سارة كريم حسن", "x1@x.iq", "سارة كريم"), "sure list approve"); assert.equal(nm("مرتضى علاء حسن", "Murtadha Alaa", "zz9@x.iq", "مرتضى علاء حسن"), "sure list approve");
  assert.equal(nm("ليث الباقر امجد", "ليث باقر امجد عبد الرضا", "zz9@x.iq", "ليث الباقر امجد"), "sure list approve"); assert.equal(nm("مصطفى كريم فليح", "mstfykrymflyh", "mstfykrymflyh@x.iq", "مصطفى كريم فليح"), "sure list approve");
  assert.equal(nm("أسماء صالح عزيز", "Asmaasalh04 Alamary", "asmaasalhalamary@x.iq", "أسماء صالح عزيز"), "sure list approve"); });
test("a list that names another person is never settled by itself", () => {
  assert.match(nm("احمد محمد عبدالعباس", "حمزه محمد حسن", "hamza.mohamed0hassan@x.iq", "احمد محمد عبدالعباس"), /^risk link/); assert.match(nm("حسين منتظر عبدالنبي", "Muntadher Hassan", "muntadherhassan3@x.iq", "حسين منتظر عبدالنبي"), /^risk link/);
  assert.match(nm("حسين هاشم عاتي", "حسين علاء هاشم", "husseinalaahasm@x.iq", "حسين هاشم عاتي"), /^risk link/);
  assert.equal(nm("يوسف طارق جميل", "حيدر عباس كاظم", "zz@x.iq", "يوسف طارق جميل", {spare: li("حيدر عباس كاظم")}), "risk link restore"); });
test("not a name: the former one is suggested; no list: a person looks", () => {
  assert.equal(nm("karar19815", "كرار مرتضى محمد", "karar19815@x.iq", ""), "risk bad restore"); assert.equal(nm("هدى صالح مهدي", "هدى صالح", "zz@x.iq", ""), "check free approve"); assert.equal(nm("هدى صالح مهدي", "هدى صالح", "zz@x.iq", "", {dup: {e: "h2@x.iq", li: true}}), "check free "); });
test("the official name is preferred when the page says it differently", () => assert.equal(nm("علي حسن كاظم جواد", "علي حسن", "zz@x.iq", "علي حسن كاظم"), "check diff list"));
test("verified without a request", () => { const f = x => { const v = J.src({n: "هدى صالح مهدي", e: "zz@x.iq", use: 30, stage: "الأولى", section: "ب", shift: "صباحي", dept: true, ...x}); return [v.lv, v.b, v.rec].join(" "); };
  assert.equal(f({li: li("هدى صالح مهدي")}), "sure list keep"); assert.equal(f({li: li("زينب كاظم جواد")}), "risk link "); assert.equal(f({dup: {e: "h2@x.iq", li: true}}), "check dup cancel"); assert.equal(f({dup: {e: "h2@x.iq", li: true}, spare: li("هدى صالح مهدي")}), "check dup ");
  assert.equal(f({spare: li("هدى صالح مهدي")}), "check near keep"); assert.equal(f({}), "check free "); assert.equal(f({n: "qwe12", use: 0}), "check weak cancel"); });
test("study details against the list", () => { const f = (was, now, l = li("x")) => { const v = J.fix({li: l, ch: [{k: "section", t: ["الشعبة", "Section"], was, now}]}); return [v.lv, v.rec].join(" "); };
  assert.equal(f("أ", "ب"), "sure approve"); assert.equal(f("ب", "أ"), "risk restore"); assert.equal(f("ج", "أ"), "risk "); assert.equal(f("ب", "أ", null), "sure approve"); });
test("every verdict carries its evidence in both languages", () => { for (const v of [J.name({now: "x1", was: "علي حسن", e: "a@x.iq"}), J.src({n: "علي", e: "a@x.iq", use: 0}), J.lack({L: [{t: ["الكلية", "College"], v: "x"}]})]) { assert.ok(v.E.length); v.E.forEach(x => assert.ok(x.ar && x.en && [-1, 0, 1].includes(x.v))); } });
