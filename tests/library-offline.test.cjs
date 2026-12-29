// The library's books are plain PDFs in mohammedkk/books. They must open with no key (24 to 28 Dec 2026: encrypted books whose key was never
// activated left the whole library shut), and be kept on the device whole.
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const reader=read('assets/library-reader.js'),store=read('assets/library-store.js');
const hosted=JSON.parse(read('library.html').match(/window\.LIB_HOSTED=(\[.*?\]);<\/script>/s)[1]);

test('every hosted book reaches the reader with its file and size, and needs no key',()=>{
  assert.ok(hosted.length>100);
  const src=reader.slice(reader.indexOf('const books='),reader.indexOf('books.unshift('));
  const books=vm.runInNewContext(src+';books',{window:{LIB_HOSTED:hosted}});
  for(const h of hosted){const b=books.find(x=>x.pdf===h.pdf);assert.ok(b,h.id);assert.ok(b.hosted&&b.bytes>0&&/^\/books\/[a-z0-9-]+\.pdf$/.test(b.pdf),h.id)}
  assert.ok(!/libKey|manualKeys"\)\.doc\("library/.test(reader))
});
test('a book is saved whole, and an incomplete copy is refused',async()=>{
  const kept=new Map(),w={addEventListener(){}},file=new Uint8Array(1000).fill(7);
  const caches={open:async()=>({keys:async()=>[],match:async u=>kept.get(u),put:async(u,r)=>{kept.set(u,r)},delete:async u=>kept.delete(u)})};w.caches=caches;
  vm.runInNewContext(store,{window:w,caches,Blob,Response,Error,Promise,Map,Set,Date,Math,String,addEventListener(){},setInterval(){},setTimeout,navigator:{onLine:true},fetch:async()=>new Response(file)});
  await w.LIBSTORE.bookSave({pdf:'/books/a.pdf',bytes:1000});
  assert.deepEqual(new Uint8Array(await w.LIBSTORE.bookGet('/books/a.pdf')),file);
  await assert.rejects(w.LIBSTORE.bookSave({pdf:'/books/b.pdf',bytes:2000}));assert.equal(await w.LIBSTORE.bookHas('/books/b.pdf'),false);
});
test('the contents lists belong to hosted books, and run in page order',()=>{
  const toc=JSON.parse(read('assets/library-toc.json')),names=new Set(hosted.map(h=>h.pdf.slice(7,-4)));
  for(const [n,l] of Object.entries(toc)){assert.ok(names.has(n),n);assert.ok(l.length>0,n);let p=0;for(const [t,lv,pg] of l){assert.ok(t&&(lv===0||lv===1)&&pg>=p,n+' '+t);p=pg}}
});
test('search inside a book finds broken words, ligatures and Arabic letter forms',()=>{
  const src=reader.slice(reader.indexOf('const fold='),reader.indexOf('function findLabels'));
  const f=vm.runInNewContext('const FD={q:""};'+src+';(q,items)=>{FD.q=q;const [n,lo]=findNeed(),k=findKey(items,lo),i=k.key.indexOf(n);return i<0?null:k.raw.slice(k.rawAt[i],k.rawAt[i+n.length-1]+1)}');
  assert.equal(f('introduction',[{str:'In tro duction'}]),'In tro duction');
  assert.equal(f('amplifier',[{str:'ampli\ufb01er gain'}]),'ampli\ufb01er');
  assert.equal(f('differential',[{str:'a differ-',hasEOL:true},{str:'ential pair'}]),'differential');
  assert.equal(f('المتغيرات',[{str:'املتغيرات والتعابير'}]),'املتغيرات'.slice(1));
  assert.match(f('أسئلة',[{str:'اسئلة'}]),/سئلة/);assert.equal(f('voltage',[{str:'current'}]),null);
});
test('no contents list shows raw file names',()=>{
  const toc=JSON.parse(read('assets/library-toc.json')),bad=[];for(const [n,l] of Object.entries(toc))for(const [t] of l)if(/\.pdf$|^MIT\d|_/i.test(t))bad.push(n+': '+t);assert.deepEqual(bad,[]);
});
test('a typed text on a page is accepted only when it is well formed',()=>{
  const a=reader.indexOf('function validInk'),src='const TEXT_MAX=600;'+reader.slice(a,reader.indexOf('// ---- typed text on the page'));
  const v=vm.runInNewContext(src+';validInk'),t={m:'text',t:'قانون أوم',c:'#1976d2',w:3,p:[[5000,5000]]};
  assert.ok(v(t));assert.ok(!v({...t,t:' '}));assert.ok(!v({...t,t:'x'.repeat(601)}));assert.ok(!v({...t,p:[[1,2],[3,4]]}));assert.ok(!v({...t,c:'red'}));assert.ok(v({m:'pen',c:'#1976d2',w:3,p:[[1,2],[3,4]]}));
});
