// classCodes: the card a join code opens never carries the teacher's email, is written only when it changed, and an old section is still found.
const {test} = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'assets/bell.js'), 'utf8'), i = src.indexOf('window.MHKCodes ='), mem = {}, sets = [];
const w = {console, firebase: {firestore: {FieldValue: {serverTimestamp: () => 't'}}}, localStorage: {getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; }}}; w.window = w; vm.createContext(w);
vm.runInContext(src.slice(i, src.indexOf('\n})();\n', i) + 6), w);
const D = {}, db = {collection: c => ({doc: id => ({get: async () => ({exists: !!D[c + '/' + id], data: () => D[c + '/' + id]}), set: async v => { sets.push(id); D[c + '/' + id] = v; }}),
  where: (f, o, v) => ({limit: () => ({get: async () => { if (db.out) throw {code: 'permission-denied'}; const docs = v === 'OLD222' ? [{id: 'old', data: () => ({name: 'o'})}] : []; return {empty: !docs.length, docs}; }})})})};
test('the card', async () => { const c = {id: 'c1', code: 'ABC234', name: 'A', subjectId: 'j', stage: 'x', ownerEmail: 'a@b.c', teacher: 'T'};
  await w.MHKCodes.keep(db, [c]); await w.MHKCodes.keep(db, [c]); assert.deepEqual(sets, ['ABC234']); assert.ok(!/a@b\.c|"T"/.test(JSON.stringify(D)));
  await w.MHKCodes.keep(db, [{...c, section: 'B'}, {id: 'none'}]); assert.equal(sets.length, 2); assert.equal((await w.MHKCodes.find(db, 'ABC234')).cid, 'c1'); });
test('a section without a card yet, and a wrong code', async () => { assert.equal((await w.MHKCodes.find(db, 'OLD222')).cid, 'old'); assert.equal(await w.MHKCodes.find(db, 'NOPE22'), null); db.out = 1; assert.equal(await w.MHKCodes.find(db, 'OLD222'), null); });
