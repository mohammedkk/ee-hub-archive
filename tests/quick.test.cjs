// the quick jump (exam/quick.js) names each section exactly as its own page does, and shows a person only the pages of his posts
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), R = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const load = ls => { const w = {addEventListener() {}, location: {search: "", pathname: "/account.html"}, document: {documentElement: {dataset: {lang: "ar"}}, addEventListener() {}, getElementById: () => 1}, localStorage: {getItem: k => ls[k] ?? null}, console, URL}; w.window = w; w.parent = w; w.location.origin = "https://x"; vm.createContext(w);
  const core = R("exam/exam-core.js"), a = core.indexOf("X.ADMINS ="), z = core.indexOf("X.BASE ="); vm.runInContext('var X = window.EXAM = {bi: (a, e) => a, esc: s => s};' + core.slice(a, z) + R("exam/quick.js"), w); return w; };
const bare = s => s.replace(/^[^\p{L}]+/u, "");
test("the names are the pages' own", () => {
  const N = load({}).MHKQuick.NAMES, ui = R("exam/teacher-ui.js"), rows = [...ui.matchAll(/\["(\w+)", \["([^"]+)", "([^"]+)"\]/g)].map(m => [m[1], bare(m[2]), bare(m[3])].join("|"));
  for (const x of [...N.TCH, ...N.ADM]) assert.ok(rows.includes([...x].join("|")), x.join("|"));
  assert.equal(new Set(rows.map(r => r.split("|")[1])).size, new Set([...N.TCH, ...N.ADM].map(x => x[1])).size, "a new dashboard section is added to exam/quick.js");
  const crd = [...R("exam/coordinator.js").match(/^const TABS = ([\s\S]*?\]\]);/m)[1].matchAll(/\["(\w+)", "[^"]*", "([^"]+)", "([^"]+)"\]/g)].map(m => m.slice(1).join("|")); assert.deepEqual([...N.CRD].map(x => [...x].join("|")), crd);
  const d = R("exam/desk.js"); for (const [k, a, e] of [...N.DEPT, ...N.COM]) assert.match(d, new RegExp(`"?${k}"?: \\["${a}", "${e}"\\]`));
  const h = R("exam/student-home.js"); for (const r of ["all", "stu", "tch", "own", "sub"]) for (const [k, a] of N.MINE[r]) assert.ok(h.includes(`["${k}", "${a}"`), k + a); });
test("a person sees his own posts only", () => { const u = {uid: "1", email: "a@x.iq"}, L = ls => load(ls).MHKQuick.list(u).map(x => x.u), S = L({"mhk-appr:a@x.iq": '{"a":{}}'}), T = L({"mhk-appr:a@x.iq": '{"t":{}}', "mhk-work:1": '{"C":[{"id":"c9","sub":"X"}]}'});
  assert.ok(S.length > 8 && !S.some(x => /teacher|coordinator|committee|section\.html#/.test(x))); assert.ok(T.includes("/exam/section.html#c=c9") && !T.some(x => /admin|coordinator|committee/.test(x)));
  assert.ok(L({"mhk-appr:a@x.iq": '{"t":{}}', "mhk-crd:a@x.iq": "1"}).some(x => /coordinator/.test(x))); assert.equal(load({}).MHKQuick.list(null).length, 0); });
test("Arabic spellings are alike", () => { const n = load({}).MHKQuick.norm; assert.equal(n("الأساتذة"), n("اساتذه")); assert.equal(n("القاعات والأوقات"), n("قاعات والاوقات")); });
