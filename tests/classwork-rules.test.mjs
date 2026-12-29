// Assignments, the course survey, extra exam time and the review list on the real rules.
import {readFileSync} from 'node:fs';
import {test,before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertSucceeds as yes,assertFails as no} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,writeBatch,serverTimestamp as now,Timestamp,collection,getDocs,increment} from 'firebase/firestore';
let env,site;const mail=u=>u+'@example.test';
const ctx=(e,u)=>e.authenticatedContext(u,{email:mail(u),email_verified:true,firebase:{sign_in_provider:'password'}}).firestore(),db=u=>ctx(env,u);
const C='classes/c1',T=C+'/tasks/t1',V=C+'/svy/v1',S=['s1','s2','s3','s4','s5','s6'],h=n=>Timestamp.fromMillis(Date.now()+n*36e5);
const task=(x={})=>({title:'واجب 1',text:'',due:h(5),late:false,rub:[{t:'أ',m:6,d:''},{t:'ب',m:4,d:''}],max:10,open:true,ownerEmail:mail('tch'),at:now(),...x});
const svy=(x={})=>({title:'استبيان',qs:['a','b'],open:true,n:0,last:'',ownerEmail:mail('tch'),at:now(),...x});
const sub=(u,x={})=>({uid:u,name:u,text:'حل',link:'',np:0,at:now(),...x}),mark=(x={})=>({r:[6,3],m:9,note:'',at:now(),...x});
const raw=f=>env.withSecurityRulesDisabled(x=>f(x.firestore()));
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-classwork',firestore:{rules:readFileSync('firestore.exam.rules','utf8')}});
  site=await initializeTestEnvironment({projectId:'demo-classwork-site',firestore:{rules:readFileSync('firestore.rules','utf8')}})});
after(async()=>{await env?.cleanup();await site?.cleanup()});
beforeEach(async()=>{await env.clearFirestore();await raw(async d=>{for(const t of ['tch','tch2'])await setDoc(doc(d,'teachers',mail(t)),{banks:[]});
  await setDoc(doc(d,C),{name:'A',ownerEmail:mail('tch'),code:'X'});
  for(const u of [...S,'zed']){await setDoc(doc(d,'approved',mail(u)),{name:u});await setDoc(doc(d,C,'members',u),{uid:u,email:mail(u),name:u,status:u==='zed'?'pending':'approved'})}})});

test('Assignment: its teacher writes it, members read it, nobody else',async()=>{
  await yes(setDoc(doc(db('tch'),T),task()));await no(setDoc(doc(db('tch2'),C+'/tasks/t2'),task()));await no(setDoc(doc(db('s1'),C+'/tasks/t2'),task()));
  await no(setDoc(doc(db('tch'),C+'/tasks/t3'),task({rub:[]})));await no(setDoc(doc(db('tch'),C+'/tasks/t3'),task({max:500})));
  await yes(getDoc(doc(db('s1'),T)));await no(getDoc(doc(db('zed'),T)));await no(getDoc(doc(db('tch2'),T)));
});
test('Submission: own only, before the due time, a safe link, not after the grade',async()=>{
  await raw(d=>setDoc(doc(d,T),task()));
  await yes(setDoc(doc(db('s1'),T+'/sub/s1'),sub('s1')));await yes(setDoc(doc(db('s1'),T+'/sub/s1'),sub('s1',{link:'https://drive.google.com/x'})));
  const d2=db('s2'),b2=writeBatch(d2);b2.set(doc(d2,T+'/sub/s2'),sub('s2',{np:1}));b2.set(doc(d2,T+'/pic/s2'),{p:['data:image/jpeg;base64,AA'],at:now()});await yes(b2.commit());
  await no(setDoc(doc(db('s1'),T+'/sub/s1'),sub('s1',{link:'javascript:alert(1)'})));await no(setDoc(doc(db('s1'),T+'/sub/s1'),sub('s1',{m:10})));
  await no(setDoc(doc(db('s1'),T+'/sub/s2'),sub('s2')));await no(setDoc(doc(db('zed'),T+'/sub/zed'),sub('zed')));
  await no(getDoc(doc(db('s1'),T+'/sub/s2')));await no(getDoc(doc(db('s1'),T+'/pic/s2')));await no(getDocs(collection(db('s1'),T+'/sub')));await yes(getDocs(collection(db('tch'),T+'/sub')));await no(getDocs(collection(db('tch2'),T+'/sub')));
  await no(setDoc(doc(db('s1'),T+'/mark/s1'),mark()));await no(setDoc(doc(db('tch'),T+'/mark/s1'),mark({m:11})));await yes(setDoc(doc(db('tch'),T+'/mark/s1'),mark()));
  await yes(getDoc(doc(db('s1'),T+'/mark/s1')));await no(getDoc(doc(db('s2'),T+'/mark/s1')));await no(setDoc(doc(db('s1'),T+'/sub/s1'),sub('s1')));
});
test('Submission: after the due time only when late work is allowed',async()=>{
  await raw(d=>setDoc(doc(d,T),task({due:h(-1)})));await no(setDoc(doc(db('s1'),T+'/sub/s1'),sub('s1')));
  await raw(d=>updateDoc(doc(d,T),{late:true}));await yes(setDoc(doc(db('s1'),T+'/sub/s1'),sub('s1')));
  await raw(d=>updateDoc(doc(d,T),{open:false}));await no(setDoc(doc(db('s2'),T+'/sub/s2'),sub('s2')));
});
const answer=(u,id,x={})=>{const d=db(u),b=writeBatch(d);if(x.done!==0)b.set(doc(d,V+'/done/'+u),{ok:true});b.set(doc(d,V+'/ans/'+id),{q:[5,4],good:'',fix:'',...(x.a||{})});if(x.n!==0)b.update(doc(d,V),{n:increment(1),last:id});if(x.two)b.set(doc(d,V+'/ans/'+id+'b'),{q:[5,4],good:'',fix:''});return b.commit()};
test('Survey: one nameless answer each; no single part of it alone',async()=>{
  await yes(setDoc(doc(db('tch'),V),svy()));await no(setDoc(doc(db('tch'),C+'/svy/v2'),svy({n:9})));await no(setDoc(doc(db('tch2'),C+'/svy/v2'),svy()));
  await yes(answer('s1','a1'));await no(answer('s1','a2'));await no(answer('zed','a3'));
  await no(answer('s2','a4',{done:0}));await no(answer('s2','a4',{n:0}));await no(answer('s2','a4',{two:1}));await no(answer('s2','a4',{a:{uid:'s2'}}));await no(answer('s2','a4',{a:{q:[5]}}));await no(answer('s2','a1'));
  await no(updateDoc(doc(db('s2'),V),{n:increment(1),last:'a1'}));await no(setDoc(doc(db('s2'),V+'/done/s2'),{ok:true}));
  assert.equal((await getDoc(doc(db('s2'),V))).data().n,1);
});
test('Survey: the teacher reads it only when closed with five answers, and never who answered',async()=>{
  await raw(d=>setDoc(doc(d,V),svy()));for(let i=0;i<4;i++)await yes(answer(S[i],'a'+i));
  const t=db('tch'),all=()=>getDocs(collection(t,V+'/ans'));await no(all());await no(updateDoc(doc(t,V),{n:50}));await no(deleteDoc(doc(t,V)));
  await yes(answer('s5','a5'));await no(all());await yes(updateDoc(doc(t,V),{open:false,end:now()}));await yes(all());
  await no(getDocs(collection(t,V+'/done')));await no(getDoc(doc(t,V+'/done/s1')));await yes(getDoc(doc(db('s1'),V+'/done/s1')));await no(getDocs(collection(db('s1'),V+'/ans')));
  await no(updateDoc(doc(t,V),{open:true}));await no(answer('s6','a6'));await no(updateDoc(doc(t,V+'/ans/a1'),{q:[1,1]}));
});
test('Survey closed with four answers stays unread',async()=>{
  await raw(d=>setDoc(doc(d,V),svy()));for(let i=0;i<4;i++)await yes(answer(S[i],'a'+i));await yes(updateDoc(doc(db('tch'),V),{open:false,end:now()}));await no(getDocs(collection(db('tch'),V+'/ans')));
});
test('Extra exam time: seen and set by the class teacher alone',async()=>{
  const p=C+'/meta/extra';await yes(setDoc(doc(db('tch'),p),{m:{s1:25},at:now()}));await yes(getDoc(doc(db('tch'),p)));
  await no(getDoc(doc(db('s1'),p)));await no(getDoc(doc(db('tch2'),p)));await no(setDoc(doc(db('s1'),p),{m:{s1:100},at:now()}));
});
test('Review list: own only, one bounded record',async()=>{
  const a=ctx(site,'a'),p='users/a/review/q';await yes(setDoc(doc(a,p),{m:{k1:[0,20450]},at:now()}));await yes(getDoc(doc(a,p)));await no(getDoc(doc(ctx(site,'b'),p)));
  await no(setDoc(doc(a,'users/a/review/z'),{m:{},at:now()}));await no(setDoc(doc(a,p),{m:{},x:1,at:now()}));await no(setDoc(doc(ctx(site,'b'),p),{m:{},at:now()}));
});
