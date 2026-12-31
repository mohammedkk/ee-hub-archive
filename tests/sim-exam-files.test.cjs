// The simulator exam lives in pages that every build rewrites: a merge that takes the other side's html drops its parts silently.
const {test} = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), R = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const need = {
  "exam/index.html": ["/exam/simtasks.js", "/exam/sim-warm.js"],
  "exam/teacher.html": ["/exam/simtasks.js", "/exam/sim-judge.js", "/exam/sim-teacher.js", 'id="sx-list"', 'id="s-redo"'],
  "exam/sim.html": ["/exam/sim.js", ".xm-app", ".xm-wide", "#xm-bar", ".xm-nav", 'id="fundo"', 'id="fzin"'],
  "scripts/build_pages.py": ["/exam/sim-judge.js", "/exam/sim-teacher.js", "/exam/sim-warm.js"],
  "assets/offline-list.json": ["/exam/sim.html", "/exam/sim-warm.js"]
};
for (const [f, L] of Object.entries(need)) test(f + " keeps the simulator exam's parts", () => { const t = R(f); L.forEach(x => assert.ok(t.includes(x), `${f} lost ${x}`)); });
