// An experiment marked done adds to the level only with the lab time behind it: one for every 10 minutes (page and rule agree).
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const src = read("assets/account.js"), a = src.indexOf("async function labScore("), body = src.slice(a, src.indexOf("\nconst hms", a));
const per = +/LAB_PER_EXP = (\d+)/.exec(src)[1];
async function score(app, labMin, ticks) {
  const x = {LAB_PER_EXP: per, Math, Date, Promise, Object, JSON, localStorage: {getItem: () => null, setItem() {}},
    firebase: {firestore: () => ({}), auth: () => ({currentUser: null})}, labParts: async () => ({lab: labMin * 60, read: 0, done: ticks, plus: 0, boost: 0, n: 0, h: 0})};
  vm.createContext(x); vm.runInContext(body + "\nthis.f = labScore", x); return x.f("u", "a@b.c", {app}); }
test("ticks without lab time add nothing", async () => { const r = await score(10, 5, 100); assert.equal(r.done, 0); assert.equal(r.points, 15); assert.equal(r.ticks, 100); });
test("one experiment for every 10 minutes", async () => { const r = await score(100, 35, 5); assert.equal(r.done, 3); assert.equal(r.points, 100 + 35 + 90); });
test("honest work keeps all its credit", async () => { const r = await score(300, 200, 12); assert.equal(r.done, 12); });
test("the rule checks the same number", () => assert.ok(read("firestore.rules").includes(`data.done * ${per} <= request.resource.data.lab`)));
// A read that fails for a while (daily limit, no connection) is not a zero: the lower score would be written on the card the teacher sees.
const b0 = src.indexOf("const NOT_NOW ="), parts = src.slice(b0, src.indexOf("\n// the level score", b0) > 0 ? src.indexOf("\nasync function labScore(", b0) : a);
async function whole(failing, code) {
  const wrote = [], ref = p => ({path: p, collection: c => ref(p + "/" + c), doc: c => ref(p + "/" + c), set: async v => { wrote.push([p, v]); },
    get: async () => { if (failing && p.includes(failing)) throw Object.assign(new Error("x"), {code}); return p.endsWith("/labs") ? {docs: [{data: () => ({total: 7200})}]} : p.split("/").length % 2 === 0 ? {docs: []} : {data: () => p === "/users/u" ? {usageMin: 500} : {}}; }});
  const fs0 = () => ({collection: c => ref("/" + c)}); fs0.FieldValue = {serverTimestamp: () => 1};
  const x = {Math, Date, Promise, Object, JSON, String, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, firebase: {firestore: fs0, auth: () => ({currentUser: {uid: "u", email: "a@b.c"}})}};
  vm.createContext(x); vm.runInContext(`const LAB_PER_EXP = ${per};\n` + parts + "\n" + body + "\nthis.f = labScore", x);
  const r = await x.f("u", "a@b.c").catch(e => e.code); return {r, wrote}; }
test("a full read gives the score and writes it", async () => { const {r, wrote} = await whole(); assert.equal(r.points, 620); assert.equal(wrote.length, 1); });
for (const at of ["/users/u", "/labs", "/progress", "/merits"]) for (const code of ["resource-exhausted", "unavailable"])
  test(`${code} at ${at}: no score and nothing written`, async () => { const {r, wrote} = await whole(at, code); assert.equal(r, code); assert.equal(wrote.length, 0); });
test("a refused record still counts as nothing", async () => { const {r} = await whole("/merits", "permission-denied"); assert.equal(r.points, 620); });
