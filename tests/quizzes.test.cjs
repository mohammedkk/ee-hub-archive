// The self-tests: every lab has enough questions for a fresh draw of ten, and every question is complete in both languages.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const Q = JSON.parse(fs.readFileSync(path.join(__dirname, '../scripts/quizzes.json'), 'utf8'));
const labs = Object.entries(Q).filter(([k]) => k[0] !== '_');
const AR = /[\u0621-\u064a]/;
test('each lab has at least 16 questions and no duplicates', () => {
  for (const [k, L] of labs) { assert.ok(L.length >= 16, k + ' ' + L.length); assert.strictEqual(new Set(L.map(q => q[1])).size, L.length, k); }
});
test('each question has two languages, distinct options and a valid answer', () => {
  for (const [k, L] of labs) for (const q of L) {
    const at = k + ': ' + q[1];
    assert.strictEqual(q.length, 6, at);
    assert.ok(q[2].length >= 3 && Number.isInteger(q[3]) && q[3] >= 0 && q[3] < q[2].length, at);
    for (const i of [0, 1]) { const o = q[2].map(x => Array.isArray(x) ? x[i] : x); assert.strictEqual(new Set(o).size, o.length, at); }
    assert.ok(q[4].trim() && q[5].trim() && AR.test(q[0]), at);
    assert.ok(!AR.test(q[1] + q[5]), at);
    for (const x of q[2]) assert.ok(Array.isArray(x) || !AR.test(x), at);
  }
});
test('no text is swallowed as an HTML tag (write &lt;iostream&gt;)', () => {
  for (const [k, L] of labs) for (const q of L) assert.ok(!/<[a-z/!]/i.test(q.flat(2).join(' ').replace(/<\/?(b|i|sub|sup|code|bdi)>/g, '')), k + ': ' + q[1]);
});
