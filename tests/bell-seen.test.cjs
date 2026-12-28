// The bell: the department key is the same in the bell and the coordinator's pages, and an official list goes only to a matching section.
const {test} = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const w = {document: {documentElement: {dataset: {}}}}; w.window = w; vm.createContext(w);
vm.runInContext(read('exam/crd-core.js'), w); vm.runInContext(read('assets/bell.js').split('\n})();\n')[0] + '\n})();', w);
test('the department key', () => { for (const [u, d] of [['جامعة واسط', 'قسم الهندسة الكهربائية'], ['الجامعة التكنولوجية', 'الهندسة الكهربائيّة'], ['جامعة بغداد', '']]) assert.equal(w.MHKRoster.did(u, d), w.CRD.did(u, d)); });
test('a list and a section', () => { const r = {stage: 'الأولى', section: 'أ', shift: 'صباحي'}, f = c => w.MHKRoster.fits(c, r);
  assert.ok(f(r)); assert.ok(f({stage: 'الأولى', section: '', shift: ''})); assert.ok(!f({...r, section: 'ب'})); assert.ok(!f({...r, stage: 'الثانية'})); assert.ok(!f({...r, stage: ''}));
  assert.ok(w.MHKRoster.rids(r).includes(w.CRD.rid(r))); assert.equal(w.MHKRoster.rids(r).length, 1); });
test('both copies of the exam rules are the same', () => assert.equal(read('firestore.exam.rules'), read('firestore.exam.deploy.rules')));
test('a student moved out of the section leaves the list; the teacher\'s own names stay', async () => {
  w.firebase = {firestore: {FieldValue: {serverTimestamp: () => 0}}}; let gate = {names: ['حسن علي كاظم']}, sent = {names: ['علي حسن كريم', 'عمر خالد ناصر', 'حسن علي كاظم'], ems: [], cls: ['c'], t: 1}, bad = false;
  const doc = (get, set) => ({get: async () => get(), set});
  const db = {collection: a => ({doc: () => ({collection: () => ({doc: () => a === 'depts' ? doc(() => { if (bad) throw 1; return {exists: true, data: () => ({...sent, at: {toMillis: () => sent.t}})}; }) : ({collection: () => ({doc: () => doc(() => ({exists: true, data: () => gate}), async v => { gate = {...gate, ...v}; })})})})})})};
  const c = {id: 'c', stage: 'الأولى', section: 'أ', shift: 'صباحي'}, pull = () => w.MHKRoster.pull(db, c, 'k', 'x');
  await pull(); assert.equal(gate.names.length, 3);
  sent = {...sent, names: ['علي حسن كريم'], t: 2}; await pull(); assert.deepEqual([...gate.names], ['حسن علي كاظم', 'علي حسن كريم']);
  sent = {...sent, names: [], t: 3}; bad = true; await pull(); assert.equal(gate.names.length, 2);
});
test('the QR reader is loaded on demand and kept offline', () => { for (const f of ['account.html', 'exam/teacher.html', 'exam/index.html', 'exam/attendance.html']) assert.ok(!read(f).includes('jsQR.min.js"></script>'), f);
  assert.ok(read('exam/exam-core.js').includes('X.needQR')); assert.ok(read('sw.js').includes('/exam/lib/jsQR.min.js')); });
