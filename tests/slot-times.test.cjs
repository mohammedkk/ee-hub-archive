const test = require("node:test"), assert = require("node:assert"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const w = {document: {documentElement: {dataset: {}}}}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "exam", "crd-core.js"), "utf8"), w);
test("an evening day's last lecture stays in the evening", () => {
  const E = ["2:30-3:30", "3:30-4:30", "4:30-5:30", "5:30-6:30", "6:30-7:30", "7:30-8:30"], M = ["8:30-9:30", "9:30-10:30", "10:30-11:30", "11:30-12:30", "12:30-1:30", "1:30-2:30"], j = x => JSON.parse(JSON.stringify(x));
  assert.deepEqual(j(w.CRD.slotTimes(E))[5], ["19:30", "20:30"]); assert.deepEqual(j(w.CRD.slotTimes(E))[0], ["14:30", "15:30"]); assert.deepEqual(j(w.CRD.slotTimes(M)).map(t => t[0]), ["08:30", "09:30", "10:30", "11:30", "12:30", "13:30"]);
  const c = s => ({d: 1, s, c: "x", t: "y", h: ""}); assert.deepEqual(j(w.CRD.blocks([c(4), c(5)], E))[0].tm, ["18:30", "20:30"]);
});
