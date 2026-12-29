// A blank cell on a paper test means absent, and the student is told so with the test's number and date; the mark 0 is a mark.
const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), vm = require('node:vm');
const ms = () => { const w = {EXAM: {bi: a => a, esc: s => s}}, c = {window: w, document: {documentElement: {dataset: {}}}, location: {pathname: '/x'}}; vm.runInNewContext(fs.readFileSync('exam/markstate.js', 'utf8'), c); return w.MARKSTATE; };
test('the absent message names the test, its number and its date', () => { const M = ms(), p = {title: 'كويز', subject: 'مختبر الأسس', date: '2026-12-29'};
  const t = M.text(p, ['blank'], 2); for (const k of ['غائباً', '«كويز» رقم 2', 'مختبر الأسس', '2026/12/29']) A.ok(t.includes(k), k);
  A.ok(!M.text({...p, title: 'كويز 2'}, ['blank'], 2).includes('رقم'), 'a title with a number is not numbered twice'); A.ok(!M.text(p, ['link'], 2).includes('غائب'), 'a mark that waits is not an absence'); });
test('blank and غ are absent; 0, zero and صفر are the mark 0', () => { const src = fs.readFileSync('exam/papers.js', 'utf8').match(/^const num = .*$/m)[0], num = vm.runInNewContext(src.replace('const num = ', '(').replace(/;\s*$/, ')'));
  for (const v of ['', ' ', 'غ', 'غائب', 'absent']) A.equal(num(v), null, v); for (const v of ['0', '٠', 'zero', 'Zero', 'صفر']) A.equal(num(v), 0, v); A.equal(num('4'), 4); A.ok(Number.isNaN(num('abc'))); });
