// The library's books are encrypted files: the reader must carry each book's decryption label (aad) from the page's list,
// and keep the copy on the device as it came. (27 Dec 2026: the label was dropped, so no hosted book opened or was saved.)
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const reader=read('assets/library-reader.js'),store=read('assets/library-store.js');
const hosted=JSON.parse(read('library.html').match(/window\.LIB_HOSTED=(\[.*?\]);<\/script>/s)[1]);

test('every hosted book reaches the reader with its file, size and decryption label',()=>{
  assert.ok(hosted.length>100);
  const src=reader.slice(reader.indexOf('const books='),reader.indexOf('books.unshift('));
  const books=vm.runInNewContext(src+';books',{window:{LIB_HOSTED:hosted}});
  for(const h of hosted){const b=books.find(x=>x.pdf===h.pdf);assert.ok(b,h.id);assert.ok(b.hosted&&b.aad&&b.aad===h.aad&&b.bytes>0,h.id)}
});
test('a book is saved encrypted, and an incomplete copy is refused',async()=>{
  const kept=new Map(),w={addEventListener(){}},file=new Uint8Array(1028).fill(7);
  const caches={open:async()=>({match:async u=>kept.get(u),put:async(u,r)=>{kept.set(u,r)},delete:async u=>kept.delete(u)})};w.caches=caches;
  vm.runInNewContext(store,{window:w,caches,Blob,Response,Error,Promise,Map,Set,Date,Math,String,addEventListener(){},setInterval(){},setTimeout,navigator:{onLine:true},fetch:async()=>new Response(file)});
  await w.LIBSTORE.bookSave({pdf:'/books/a.bin',bytes:1000});
  assert.deepEqual(new Uint8Array(await w.LIBSTORE.bookGet('/books/a.bin')),file);
  await assert.rejects(w.LIBSTORE.bookSave({pdf:'/books/b.bin',bytes:2000}));assert.equal(await w.LIBSTORE.bookHas('/books/b.bin'),false);
});
