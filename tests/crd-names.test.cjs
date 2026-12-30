// A teacher finds their own lectures and invigilation turns by name (exam/crd-core.js C.isTch) when no account is linked yet. Invented names.
const test = require("node:test"), assert = require("node:assert"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const w = {document: {documentElement: {dataset: {}}}, console}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "exam/crd-core.js"), "utf8"), w);
const C = w.CRD, is = (t, name, te = "", em = "x@y.z") => C.isTch({t, te}, em, name);
test("the linked email is enough", () => assert.ok(is("أي اسم", "", "x@y.z")));
test("a compound name written with or without its space, or without the article", () => {
  for (const t of ["م.م سامر عبد الكريم", "م.م سامر عبدالكريم", "سامر عبد كريم", "د. سامر عبد الكريم جاسم"]) assert.ok(is(t, "سامر عبد الكريم جاسم"), t);
  assert.ok(is("م.م سامر عبد الكريم", "سامر عبدالكريم جاسم")); });
test("a title in the person's own name does not hide them", () => { assert.ok(is("سامر عبد الكريم", "م.م. سامر عبد الكريم جاسم")); assert.ok(is("سامر عبد الكريم", "أ.د. سامر عبد الكريم")); });
test("a short own name inside a longer one in the timetable", () => assert.ok(is("سامر عبد الكريم جاسم", "سامر عبدالكريم")));
test("another person stays another person", () => { assert.ok(!is("سامر حسن", "سامر عبد الكريم جاسم")); assert.ok(!is("علي عبد الكريم", "سامر عبد الكريم")); assert.ok(!is("سامر", "سامر عبد الكريم")); assert.ok(!is("سامر عبد الكريم", "")); });
test("a cell of two teachers finds each", () => { assert.ok(is("م.م سامر عبد الكريم + م.م هدى ناصر", "هدى ناصر علي")); assert.ok(is("م.م سامر عبد الكريم + م.م هدى ناصر", "سامر عبد الكريم")); });
