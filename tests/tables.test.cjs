// The fixed rules for tables (assets/tables.js): serial numbers and filters on every table of records, on every dashboard page.
const {test} = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path"), R = path.join(__dirname, "..");
const src = f => fs.readFileSync(path.join(R, f), "utf8");
test("the dashboards load the table rules", () => { const m = src("assets/sitenav.js").match(/if \(typeof document !== "undefined" && (\/\^.*?\/)\.test\(location\.pathname\)\) \{ const s[^\n]*tables\.js/); assert.ok(m); const re = eval(m[1]);
  for (const p of ["/admin.html", "/account.html", "/team/", "/teachers/", "/exam/teacher.html", "/exam/coordinator.html", "/exam/committee.html", "/exam/section.html", "/exam/attendance.html", "/exam/dept.html", "/exam/invigilator.html"]) assert.ok(re.test(p), p); for (const p of ["/exam/", "/exam/index.html", "/exam/sim.html", "/vlab/"]) assert.ok(!re.test(p), p); });
test("only a table with its own filters may leave the shared ones out", () => { const own = [];
  for (const d of ["exam", "assets", "team"]) for (const f of fs.readdirSync(path.join(R, d))) if (/\.(js|html)$/.test(f) && f !== "tables.js") for (const m of src(d + "/" + f).matchAll(/<table class="[^"]*\bown-f\b/g)) own.push(d + "/" + f);
  assert.deepEqual(own.sort(), ["assets/english-type.js", "assets/english-type.js", "assets/english-vocab.js", "exam/coordinator.js", "exam/dept.js", "exam/match-admin.js", "exam/places.js", "exam/places.js", "exam/teacher.html", "exam/teacher.js"]); });

test("lab pages without the main menu load the table rules themselves", () => { for (const f of ["attendance", "devices", "booking"]) assert.match(src(`exam/${f}.html`), /assets\/tables\.js\?v=/); });
