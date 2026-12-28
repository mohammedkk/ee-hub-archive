// Communications lab: every step tells the student what to expect, and over-modulation is reported with its real index.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../assets/clab.js'), 'utf8');
test('every step has an expected result in both languages', () => {
  const a = src.indexOf('const EXPS = ['), b = src.indexOf('EXPS.forEach(e => e.steps.forEach(', a), end = src.indexOf('\n', b);
  assert.ok(a > 0 && b > a);
  const L = (x) => x, E = new Function('L', 'TAU', src.slice(a, end) + '\nreturn EXPS;')(L, 2 * Math.PI);
  let n = 0; for (const e of E) e.steps.forEach((s, i) => { n++; assert.ok(s.chk && s.chk.ar && s.chk.en, e.n + '.' + (i + 1)); });
  assert.ok(n >= 85, String(n));
});
test('modulation index: 0.5, 1 and 1.5 are read as such, a suppressed carrier is not', () => {
  const a = src.indexOf('let emx = 0, emn = 1e9'), b = src.indexOf('env = {', a), end = src.indexOf(';', b) + 1;
  const run = new Function('C', 'f0', 't0', 'span', 'let env; const TAU = 2 * Math.PI;' + src.slice(a, end) + 'return env.m;');
  const am = (A, m) => [{ f: 1e6, a: A, p: 0 }, { f: 1.001e6, a: m / 2, p: .3 }, { f: .999e6, a: m / 2, p: -.3 }];
  for (const m of [.5, 1, 1.5]) assert.ok(Math.abs(run(am(1, m), 1e6, 0, 5e-3) - m) < .02, 'm=' + m);
  assert.ok(run(am(0, 1), 1e6, 0, 5e-3) <= 1.0001);
});
