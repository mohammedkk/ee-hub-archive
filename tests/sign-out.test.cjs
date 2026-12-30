// signing out on a shared computer: what belongs to the person goes, his unsent work and the look of the site stay
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), R = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
test("sign-out clears what is kept of the person", () => {
  const box = o => { const s = {...o}; Object.defineProperty(s, "removeItem", {value: k => delete s[k], enumerable: false}); return s; };
  const mine = ["mhk-prof", "mhk-prof:u1", "mhk-marks:u1", "mhk-news:u1", "mhk-work:u1", "mhk-pay:a@x", "mhk-crd:a@x", "mhk-exc:a@x", "mhk-post:a@x", "mhk-live-me", "exam-me:u1", "exam-adm:a@x", "mhk-list:exam:u1:classes"], stay = ["exam-draft:e1", "exam-answers-e1", "exam-offlist:e1", "exam-offsess-e1", "mhk-theme", "mhk-autoupd", "mhk-update", "mhk-use:u1:net", "mhk-srs:u1", "mhk-prep:c1:3"];
  const w = {}; w.window = w; w.localStorage = box(Object.fromEntries([...mine, ...stay].map(k => [k, "1"]))); w.sessionStorage = box({"mhk-pc:u1:u2": "1"}); w.location = {pathname: "/"}; vm.createContext(w); vm.runInContext(R("assets/db.js"), w); w.MHKWipe();
  assert.deepEqual(Object.keys(w.localStorage).sort(), stay.sort()); assert.equal(Object.keys(w.sessionStorage).length, 0);
  for (const f of ["assets/account.js", "assets/bell.js"]) assert.match(R(f), /MHKWipe\(\)/); });
