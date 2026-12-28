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
