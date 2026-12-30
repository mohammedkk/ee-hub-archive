// A mark with the wrong account is seen and taken back, a student's mark is found across the sheets, and a linked account takes its official
// name. Every name here is invented.
const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), vm = require('node:vm');
const P = fs.readFileSync('exam/papers.js', 'utf8'), C = fs.readFileSync('exam/coordinator.js', 'utf8'), w = {}; vm.runInNewContext(fs.readFileSync('exam/rollmatch.js', 'utf8'), {window: w});
const at = (a, b) => { const i = P.indexOf(a), j = P.indexOf(b, i); A.ok(i >= 0 && j > i, a); return P.slice(i, j); };
const mk = S => { const src = `const low = s => String(s || "").trim().toLowerCase(), norm = s => String(s).replace(/[أإآ]/g, "ا").replace(/ة/g, "ه");\n${at('const people = r', 'function counts')}\nconst arrived = v => !!v && !!v.s && v.sm === v.m, ${at('astray = (v, x)', '\n')}\n${at('function hits(q)', 'const HK')}\n({hits, astray})`; return vm.runInNewContext(src, {S}); };
test('the search tells what became of the mark', () => {
  const L = {r1: {rid: 'r1', names: ['سالم طارق نوري', 'هدى كامل زيد', 'نوح ماهر عادل', 'ريم فاضل سعد', 'سالم عادل جابر'], sids: ['a', 'b', 'c', 'd', 'e'], lk: ['s@x.y', '', 'n@x.y', '', 'new@x.y']}}, rows = {a: {n: 'x', m: 3, s: 's@x.y', sm: 3}, b: {n: 'x', m: 2}, e: {n: 'x', m: 4, s: 'old@x.y', sm: 4}};
  const {hits} = mk({L, P: [{id: 'p1', rid: 'r1', rows, title: 't', subject: 's', date: 'd', weight: 5}]}), k = q => [...hits(q)].map(h => h.k).join();
  A.equal(k('سالم طارق'), 'ok'); A.equal(k('هدى'), 'link'); A.equal(k('نوح ماهر'), 'abs'); A.equal(k('سالم'), 'ok,lost'); A.equal(k('زيد هدى'), 'link', 'any order'); A.equal(k('خالد'), ''); A.equal(k(' '), ''); });
test('a mark is astray only when the name is linked to someone else, or to no one', () => { const {astray} = mk({L: {}, P: []}), v = {s: 'a@x.y', m: 1, sm: 1};
  A.equal(astray(v, {e: 'a@x.y'}), false); A.equal(astray(v, {e: 'b@x.y'}), true); A.equal(astray(v, {e: ''}), true); A.equal(astray({m: 1}, {e: 'b@x.y'}), false); A.equal(astray(v, {e: '', gone: 1}), false, 'a student moved to another section keeps the mark'); });
test('sending to a new account removes the copy at the old one', () => A.match(P, /if \(v\.s && v\.s !== x\.e\) await db\.collection\("paperMarks"\)\.doc\(v\.s\)[^;]*\.delete\(\)/));
test('a doubtful link: another person, never a spelling or a script', () => { const s = (n, a) => w.ROLLMATCH.score(n, {name: a, email: '', handle: ''}).s; A.ok(s('احمد سالم عادل', 'حمزه سالم حسن') < .5); A.ok(s('كرار ناصر گاطع', 'كرار ناصر كاطع') > .9); A.ok(s('سالم طارق نوري', 'Salim Tariq') > .5); A.match(C, /ROLLMATCH\.words\(a\.name\)\.length >= 2 && ROLLMATCH\.score/); });
test('linking gives the account its official name', () => { A.match(C, /await rename\(M\.filter/); A.match(C, /NAME_OPT\(g, "file", \.\.\.la, file, true\)/); });
