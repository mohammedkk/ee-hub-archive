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
