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
