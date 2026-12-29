// The search across all library books (assets/library-search.js) and its index builder (scripts/library_index.py) must agree on every word.
const {test}=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const R=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(R,f),'utf8'),src=read('assets/library-search.js');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const X=vm.runInNewContext(cut('const A="','const mem=')+cut('const near=','// pages of one word')+';({norm,words,translate,decode,near,DICT})');
test('the page and the index write a word the same way',()=>{
  const w=['Transformers','transformer','frequencies','bias','class','buses','gas','Analysis','dc','القواميس','المتغيرات','أسئلة','ﬁlters','loss','Matrices','series'];
  const py=JSON.parse(execFileSync('python3',['-c','import sys,json;sys.path.insert(0,"scripts");from library_index import norm;print(json.dumps([norm(w) for w in json.loads(sys.argv[1])]))',JSON.stringify(w)],{cwd:R,encoding:'utf8',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}}));
  assert.deepEqual(w.map(X.norm),py);
  const n=[1,64,3,2049,20000],s=execFileSync('python3',['-c','import sys,json;sys.path.insert(0,"scripts");from library_index import enc;print(enc(json.loads(sys.argv[1])))',JSON.stringify(n)],{cwd:R,encoding:'utf8',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}}).trim();
  assert.deepEqual([...X.decode(s)].map(([p,m])=>[p,m]),(()=>{let p=-1;return n.map(x=>[p+=x>>1,x&1])})());
});
test('an Arabic term is searched by its English name too',()=>{
  assert.equal(X.translate('المحولة'),'transformer');assert.equal(X.translate('محولة'),'transformer');assert.equal(X.translate('معامل القدرة'),'power factor');assert.equal(X.translate('المحرك الحثي'),'induction motor');assert.equal(X.translate('شيء'),'');
  assert.ok(X.DICT.size>200);assert.ok(X.near('transfomer','transformer'));assert.ok(!X.near('motor','rotors'));
});
test('the index covers exactly the hosted books',()=>{
  const i=JSON.parse(read('scripts/library_index.json')),h=JSON.parse(read('scripts/library_hosted.json')).books;
  assert.deepEqual(Object.keys(i.pages).sort(),Object.keys(h).sort(),'run scripts/library_index.py after changing the books');
  assert.ok(read('library.html').includes('data-v="'+i.v+'"'));
});
test('the offline index is offered with its real size, and typed page texts carry the mark the notebook asks for',()=>{
  const i=JSON.parse(read('scripts/library_index.json')),r=read('assets/library-reader.js');
  assert.ok(i.all>1e6);assert.ok(read('library.html').includes('data-all="'+i.all+'"'));
  assert.ok(r.includes('mark:"text"')&&r.includes('where("mark","==","text")'));
});
