// Simulator credit: requests, codes, spending (firestore.rules: creditReqs, credits, vouchers).
import {readFileSync} from 'node:fs';
import {test,before,beforeEach,after} from 'node:test';
import {initializeTestEnvironment,assertSucceeds as yes,assertFails as no} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,getDocs,collection,writeBatch,serverTimestamp as now,increment,arrayUnion,Timestamp,query,where} from 'firebase/firestore';
let env; const mail=u=>u==='own'?'mhmdhmazahkut@gmail.com':u+'@example.test', S=mail('sara'), CODE='ABCDEFGHJK', OLD='MNPQRSTUVW';
const db=(u,v=true)=>env.authenticatedContext(u,{email:mail(u),email_verified:v,firebase:{sign_in_provider:'password'}}).firestore();
const seed=f=>env.withSecurityRulesDisabled(x=>f(x.firestore()));
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-credit-rules',firestore:{rules:readFileSync('firestore.rules','utf8')}})});
after(()=>env?.cleanup());
beforeEach(async()=>{await env.clearFirestore();await seed(async d=>{await setDoc(doc(d,'vouchers',CODE),{units:60,usd:1,usedBy:null});await setDoc(doc(d,'vouchers',OLD),{months:1,usedBy:null})})});
const R=(x={})=>({uid:'sara',email:S,name:'s',usd:1,sims:['comm'],ref:'r',status:'new',at:now(),...x});
const C=(u,em=S)=>doc(db(u),'credits',em), Q=(u,em=S)=>doc(db(u),'creditReqs',em);
const redeem=(u,code,x)=>{const d=db(u),b=writeBatch(d);b.set(doc(d,'credits',mail(u)),{bought:60,used:0,code,by:'code',topAt:now(),at:now(),...x},{merge:true});b.update(doc(d,'vouchers',code),{usedBy:mail(u),usedAt:now()});return b.commit()};
test('Request: sent by its owner as new, one at a time, answered by the developer only',async()=>{
  await no(setDoc(Q('zed'),R())); await no(setDoc(doc(db('sara',false),'creditReqs',S),R())); await no(setDoc(Q('sara'),R({status:'ok'}))); await no(setDoc(Q('sara'),R({units:60}))); await no(setDoc(Q('sara'),R({usd:-1}))); await no(setDoc(Q('sara'),R({sims:[]})));
  await yes(setDoc(Q('sara'),R())); await no(setDoc(Q('sara'),R({usd:5}))); await no(updateDoc(Q('sara'),{status:'ok'})); await no(getDoc(Q('zed'))); await no(getDocs(collection(db('sara'),'creditReqs'))); await yes(getDocs(collection(db('own'),'creditReqs')));
  const d=db('own'),b=writeBatch(d);b.set(doc(d,'credits',S),{bought:increment(60),used:increment(0),sims:arrayUnion('comm'),topAt:now(),at:now(),by:'own'},{merge:true});b.update(doc(d,'creditReqs',S),{status:'ok',units:60,done:now()});await yes(b.commit());
  await no(deleteDoc(Q('sara'))); await yes(setDoc(Q('sara'),R({usd:0,sims:['net']}))); await yes(deleteDoc(Q('sara')));
});
test('Credit: nobody gives themselves units or a simulator; spending only goes up to what was bought',async()=>{
  await no(setDoc(C('sara'),{bought:60,used:0})); await seed(d=>setDoc(doc(d,'credits',S),{bought:60,used:10,sims:['comm'],by:'own',topAt:Timestamp.now(),at:Timestamp.now()}));
  await yes(getDoc(C('sara'))); await no(getDoc(C('zed')));
  await yes(updateDoc(C('sara'),{used:15,at:now()})); await no(updateDoc(C('sara'),{used:14,at:now()})); await no(updateDoc(C('sara'),{used:61,at:now()})); await yes(updateDoc(C('sara'),{used:60,at:now()}));
  await no(updateDoc(C('sara'),{bought:120,at:now()})); await no(updateDoc(C('sara'),{sims:['comm','net'],at:now()})); await no(deleteDoc(C('sara')));
});
test('Codes: once, exact units, and approved simulators stay as they were',async()=>{
  await no(redeem('sara',CODE,{bought:120})); await no(redeem('sara',CODE,{sims:['comm']})); await no(redeem('sara',OLD)); await yes(redeem('sara',CODE)); await no(redeem('sara',CODE,{bought:120})); await no(redeem('zed',CODE));
  await seed(async d=>{await setDoc(doc(d,'vouchers','ZZZZZZZZZZ'),{units:120,usd:2,usedBy:null});await setDoc(doc(d,'credits',S),{sims:['comm'],used:5},{merge:true})});
  await no(redeem('sara','ZZZZZZZZZZ',{bought:180,used:0})); await yes(redeem('sara','ZZZZZZZZZZ',{bought:180,used:5}));
  await no(updateDoc(doc(db('zed'),'vouchers',OLD),{usedBy:mail('zed'),usedAt:now()}));
});
test('Register: entries are added, never changed; a person adds only the entry of the code being used',async()=>{
  const O=db('own'),E={email:S,name:'s',kind:'pay',usd:1,units:60,left:60,at:now()};
  await yes(setDoc(doc(O,'creditLog','a1'),E)); await no(updateDoc(doc(O,'creditLog','a1'),{usd:2})); await no(deleteDoc(doc(O,'creditLog','a1')));
  await yes(getDoc(doc(db('sara'),'creditLog','a1'))); await no(getDoc(doc(db('zed'),'creditLog','a1'))); await yes(getDocs(query(collection(db('sara'),'creditLog'),where('email','==',S)))); await no(getDocs(collection(db('sara'),'creditLog')));
  await no(setDoc(doc(db('sara'),'creditLog','a2'),E)); await no(setDoc(doc(db('sara'),'creditLog',CODE),{...E,kind:'code'}));
  const go=(x={})=>{const d=db('sara'),b=writeBatch(d);b.set(doc(d,'credits',S),{bought:60,used:0,code:CODE,by:'code',topAt:now(),at:now()},{merge:true});b.update(doc(d,'vouchers',CODE),{usedBy:S,usedAt:now()});b.set(doc(d,'creditLog',CODE),{...E,kind:'code',...x});return b.commit()};
  await no(go({units:600})); await no(go({usd:9})); await no(go({email:mail('zed')})); await yes(go());
});
test('Where units were used is kept with the spending only',async()=>{
  await seed(d=>setDoc(doc(d,'credits',S),{bought:60,used:10,sims:['comm']})); await yes(updateDoc(C('sara'),{used:15,'per.comm':increment(5),at:now()})); await no(updateDoc(C('sara'),{'per.comm':1,at:now()})); await no(updateDoc(C('sara'),{used:16,per:'x',at:now()}));
  await no(redeem('sara',CODE,{bought:120,used:15,per:{comm:0}})); await yes(redeem('sara',CODE,{bought:120,used:15}));
});
test('An older monthly code still works',async()=>{
  const d=db('sara'),b=writeBatch(d);b.set(doc(d,'subs',S),{until:Timestamp.fromMillis(Date.now()+30*864e5),code:OLD,by:'code',at:now()});b.update(doc(d,'vouchers',OLD),{usedBy:S,usedAt:now()});await yes(b.commit());
});
