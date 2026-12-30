import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const ctx={window:{},location:{origin:'https://example.test'},TextEncoder,TextDecoder,btoa,atob,crypto:webcrypto};
vm.runInNewContext(readFileSync(new URL('../exam/exam-core.js',import.meta.url),'utf8'),ctx);
const X=ctx.window.EXAM;
const bank={questions:Array.from({length:8},(_,i)=>({id:'q'+i,x:i<4?1:2,d:i%3+1,c:i%2?'t':'p',ty:'mcq',o:['A','B'],a:1}))};
const cfg={n:6,filter:[1,2],pr:0.5,prac:null},seed='synthetic:student';
const official=Array.from(X.makePaper(bank.questions.map(({a,...q})=>q),cfg.n,seed,cfg.filter,cfg.pr),q=>q.id);
const ans=Object.fromEntries(official.map(id=>[id,1]));
test('teacher rebuilds the same official paper from approved bank',()=>{
 const g=X.assessPaper(bank,cfg,seed,official,ans);assert.equal(g.matches,true);assert.equal(g.ok,6);assert.equal(g.n,6);
});
test('truncated, duplicated, foreign or reordered client IDs never validate',()=>{
 for(const ids of [official.slice(0,1),Array(6).fill(official[0]),[...official.slice(0,5),'foreign'],official.slice().reverse()]){
  const g=X.assessPaper(bank,cfg,seed,ids,{[official[0]]:1});assert.equal(g.matches,false);assert.equal(g.n,6);assert.equal(g.ok,1);
 }
});
test('invalid answer types and rejected practical photo cannot score',()=>{
 assert.equal(X.gradeOne({ty:'tf',a:false},'bad'),0);assert.equal(X.gradeOne({ty:'tf',a:false},false),1);
 assert.equal(X.gradeOne({ty:'mcq',o:['a','b'],a:0},false),0);assert.equal(X.gradeOne({ty:'mcq',o:['a','b'],a:0},0),1);
 assert.equal(X.gradeOne({ty:'num',a:12,tol:0},'12abc'),0);assert.equal(X.gradeOne({ty:'num',a:12,tol:0},'١٢'),1);
 assert.equal(X.gradeOne({ty:'num',a:1e12,rejected:true},'1000000000000'),0);
});
test('invalid or ambiguous paper bank is held',()=>{
 assert.equal(X.assessPaper({questions:[bank.questions[0],bank.questions[0]]},cfg,seed,official,ans),null);
});
test('hybrid QR is bound to the actual authenticated document UID',()=>{
 const r={s:'examA',nm:'Synthetic Name',st:'1',d:'dev1',i:official,a:official.map(()=>1),x:0,f:'',u:'student1'};
 const pack=x=>'EXR1:'+X.packObj(x);
 assert.equal(X.decodeResult(pack(r),'examA','student1').u,'student1');
 assert.equal(X.decodeResult(pack(r),'examA','student2'),null);
 assert.equal(X.decodeResult(pack({...r,x:'bad'}),'examA','student1'),null);
 assert.equal(X.decodeResult(pack({...r,a:[] }),'examA','student1'),null);
 assert.equal(X.decodeResult(pack({...r,i:['__proto__'],a:[1]}),'examA','student1'),null);
 assert.equal(X.decodeResult(pack(r),'examB','student1'),null);
});
test('only safe raster image data enters an HTML image attribute',()=>{
 assert.equal(X.safeRaster('data:image/jpeg;base64,AQID'),'data:image/jpeg;base64,AQID');
 assert.equal(X.safeRaster('data:image/jpeg;base64,AAAA" invalid'),'');
 assert.equal(X.safeRaster('data:image/svg+xml;base64,AQID'),'');
 assert.equal(X.safeRaster('https://example.test/avatar'),'');
});

test('integrated simulator questions are rebuilt with the same seed and cannot be omitted',()=>{
 const cfg2={...cfg,prac:{none:true,sim:{lab:'fund',k:3}}};
 const ids=Array.from([...X.pracItems(cfg2.prac,seed),...X.makePaper(bank.questions,cfg2.n,seed,cfg2.filter,cfg2.pr)],q=>q.id);
 const key=X.pracKey(cfg2.prac,seed,true), all={...ans,...Object.fromEntries(Object.entries(key).map(([id,q])=>[id,q.a]))};
 const g=X.assessPaper(bank,cfg2,seed,ids,all);assert.equal(g.matches,true);assert.equal(g.n,9);assert.equal(g.ok,9);
 assert.equal(X.assessPaper(bank,cfg2,seed,ids.slice(3),all).matches,false);
});

test('digital simulator truth table tasks are reconstructed and strictly graded',()=>{
 const cfg2={...cfg,prac:{none:true,sim:{lab:'del003',k:3}}};
 const ids=Array.from([...X.pracItems(cfg2.prac,seed),...X.makePaper(bank.questions,cfg2.n,seed,cfg2.filter,cfg2.pr)],q=>q.id);
 const key=X.pracKey(cfg2.prac,seed,true), all={...ans,...Object.fromEntries(Object.entries(key).map(([id,q])=>[id,q.a]))};
 const g=X.assessPaper(bank,cfg2,seed,ids,all);assert.equal(g.matches,true);assert.equal(g.ok,9);assert.equal(X.gradeOne(key['sim-1'],key['sim-1'].a+'-'),0);
});

test('a large bank is packed, and opens again without its answers',async()=>{
 const big={id:'big',title:{ar:'x',en:'x'},experiments:{},questions:Array.from({length:200},(_,i)=>({id:'q'+i,x:1,ty:'num',t:'س'.repeat(1000),a:i,tol:3,why:'w'}))};
 const {key,pack}=await X.makePack(big);assert.ok(pack.ct.length>400000);
 const qs=await X.decryptPack(pack,key);assert.equal(qs.length,200);assert.equal(qs[5].id,'q5');assert.equal(qs.some(q=>'a' in q||'tol' in q||'why' in q),false);
});

const G=Array.from({length:60},(_,i)=>({id:'g'+i,x:i%3+1,d:i%3+1,c:i<40?'p':'t',ty:'num',a:1,tol:5,...(i<40?{g:'c'+(i>>1)}:{})}));
test('two readings of one circuit are asked in a row, with the same length and share of practical questions',()=>{
 for(let s=0;s<200;s++) for(const [n,pr] of [[2,1],[3,1],[5,.6],[4,.5],[1,1],[10,.6]]){
  const p=X.makePaper(G,n,'s'+s,[1,2,3],pr),ids=Array.from(p,q=>q.id);assert.equal(ids.length,n);assert.equal(new Set(ids).size,n);
  if(n===2)assert.equal(p[0].g,p[1].g);
  const by={};p.forEach((q,i)=>{if(q.g)(by[q.g]=by[q.g]||[]).push(i)});Object.values(by).forEach(v=>{if(v.length===2)assert.equal(v[1]-v[0],1)});
  assert.ok(Object.values(by).filter(v=>v.length===1).length<=1);
  const g=X.assessPaper({questions:G},{n,filter:[1,2,3],pr,prac:null},'s'+s,ids,Object.fromEntries(ids.map(i=>[i,'1'])));assert.equal(g.matches,true);assert.equal(g.ok,n);}
});
test('a misplaced meter is recognised from the working',()=>{
 const q={ty:'num',u:'mA',a:0.156,why:'RT = 2.9 kΩ، IT = 1.719 mA، IR1 = 1.563 mA، VR1 = 1.563 V، IR2 = 0.156 mA'};
 assert.equal(X.nearOther(q,'1.72'),'IT');assert.equal(X.nearOther(q,'١٫٥٦'),'IR1');assert.equal(X.nearOther(q,'0.9'),'');assert.equal(X.nearOther(q,'0.156'),'');assert.equal(X.nearOther(q,''),'');
});

test('the number check on the student page agrees with the marking',()=>{
 for(const v of ['1.8','١٫٨','1,8',' 1.8 ','.5','-2','2.'])assert.equal(X.numOk(v),true,v);
 for(const v of ['1.8 V','1.8mA','1..8','abc','','1 8']){assert.equal(X.numOk(v),false,v);assert.equal(X.gradeOne({ty:'num',a:1.8,tol:5},v),0);}
 for(const v of ['1.8','١٫٨','1,8',' 1.8 '])assert.equal(X.gradeOne({ty:'num',a:1.8,tol:5},v),1);
});
test('a pack from the database is kept on the device and opens without a connection',async()=>{
 const box=new Map(),mk=online=>{let reads=0;const c={window:{},location:{origin:'https://example.test'},TextEncoder,TextDecoder,btoa,atob,crypto:webcrypto,setTimeout,Response,navigator:{onLine:online},
  fetch:async()=>{if(!online)throw new Error('offline');return new Response('',{status:404})},
  caches:{open:async()=>({match:async k=>box.has(k)?new Response(box.get(k)):undefined,put:async(k,r)=>{box.set(k,await r.text())}})},
  EXA:{firestore:()=>({collection:()=>({doc:()=>({get:async()=>{reads++;if(!online)throw new Error('offline');return{exists:true,data:()=>({iv:'i',ct:'c',title:{ar:'x'},ownerEmail:'t@x.iq',at:1})}}})})})}};
  vm.runInNewContext(readFileSync(new URL('../exam/exam-core.js',import.meta.url),'utf8'),c);return{X:c.window.EXAM,reads:()=>reads}};
 const off0=mk(false);await assert.rejects(off0.X.loadPack('b1'));
 const on=mk(true);assert.equal((await on.X.loadPack('b1')).ct,'c');await on.X.loadPack('b1');assert.equal(on.reads(),1);
 assert.equal([...box.values()].join().includes('t@x.iq'),false);
 assert.equal((await mk(false).X.loadPack('b1')).iv,'i');
});
