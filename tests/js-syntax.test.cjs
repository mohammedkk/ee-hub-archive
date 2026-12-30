// Every script of the site parses: a broken line (a stray comment that swallows the rest of a one-line statement) fails here
// before it reaches a page.
const {test} = require("node:test"), assert = require("node:assert"), {execSync, spawnSync} = require("node:child_process"), path = require("node:path");
const root = path.join(__dirname, "..");
const files = execSync("git ls-files 'assets/*.js' 'exam/*.js' 'hub/*.js' 'sw.js'", {cwd: root, encoding: "utf8"}).split("\n").filter(f => f && !/\/lib\//.test(f));
test("every site script parses", () => {
  const bad = files.filter(f => spawnSync(process.execPath, ["--check", path.join(root, f)], {encoding: "utf8"}).status !== 0);
  assert.deepStrictEqual(bad, []);
});
