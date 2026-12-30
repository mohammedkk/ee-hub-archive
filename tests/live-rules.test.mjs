// Live sessions on the real rules: who may start one for whom, the host's state, joining and who reads the join list.
import {readFileSync} from 'node:fs';
import {test,before,beforeEach,after} from 'node:test';
import {initializeTestEnvironment,assertSucceeds as yes,assertFails as no} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,serverTimestamp as now,Timestamp,collection,getDocs,query,where} from 'firebase/firestore';
let env; const mail=u=>u==='own'?'mhmdhmazahkut@gmail.com':u+'@example.test';
const db=u=>env.authenticatedContext(u,{email:mail(u),email_verified:true,firebase:{sign_in_provider:'password'}}).firestore();
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-live-rules',firestore:{rules:readFileSync('firestore.exam.rules','utf8')}})});
after(()=>env?.cleanup());
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();
  await setDoc(doc(d,'teachers',mail('tch')),{banks:[]});
  await setDoc(doc(d,'coordinators',mail('crd')),{did:'wasit~ee',univ:'واسط',dept:'الكهربائية'});
  await setDoc(doc(d,'approved',mail('ali')),{name:'ali'}); await setDoc(doc(d,'approved',mail('sara')),{name:'sara'});
  await setDoc(doc(d,'classes/c1'),{name:'A',ownerEmail:mail('tch'),reps:[mail('ali')]});
  await setDoc(doc(d,'live/L0'),base('tch',{kind:'cls',cls:['c1'],clsNames:['A'],at:Timestamp.now()}));
})});
const until=h=>Timestamp.fromMillis(Date.now()+h*36e5);
function base(u,o={}){return {code:'123456',title:'Exp 3',host:mail(u),hostName:u,kind:'cls',cls:['c1'],clsNames:['A'],did:'',meet:'https://meet.google.com/abc-defg-hij',page:'/vlab/motor/',state:'live',at:now(),until:until(2),...o};}
test('Start: a teacher for his sections, a coordinator for his department, the developer for everyone',async()=>{
  await yes(setDoc(doc(db('tch'),'live/a'),base('tch')));
  await no(setDoc(doc(db('tch'),'live/b'),base('tch',{kind:'all',cls:[],clsNames:[]})));
  await no(setDoc(doc(db('tch'),'live/c'),base('tch',{kind:'dept',did:'wasit~ee',cls:[],clsNames:[]})));
  await yes(setDoc(doc(db('crd'),'live/d'),base('crd',{kind:'dept',did:'wasit~ee',cls:[],clsNames:[]})));
  await no(setDoc(doc(db('crd'),'live/e'),base('crd',{kind:'dept',did:'other~dept',cls:[],clsNames:[]})));
  await yes(setDoc(doc(db('own'),'live/f'),base('own',{kind:'all',cls:[],clsNames:[]})));
  await no(setDoc(doc(db('ali'),'live/g'),base('ali')));
});
test('Start: honest host, sane fields, a real meeting link, at most 12 hours',async()=>{
  await no(setDoc(doc(db('tch'),'live/a'),base('tch',{host:mail('tch2')})));
  await no(setDoc(doc(db('tch'),'live/b'),base('tch',{meet:'https://evil.example/meet'})));
  await yes(setDoc(doc(db('tch'),'live/c'),base('tch',{meet:'https://us02web.zoom.us/j/123'})));
  await yes(setDoc(doc(db('tch'),'live/d'),base('tch',{meet:''})));
  await no(setDoc(doc(db('tch'),'live/e'),base('tch',{until:until(20)})));
  await no(setDoc(doc(db('tch'),'live/f'),base('tch',{code:'12ab56'})));
  await no(setDoc(doc(db('tch'),'live/g'),base('tch',{page:'https://evil.example/'})));
  await no(setDoc(doc(db('tch'),'live/h'),base('tch',{extra:1})));
});
test('Host only: the state, ending, the join list',async()=>{
  await yes(setDoc(doc(db('tch'),'live/L0/s/now'),{p:'/vlab/motor/',y:0.2,t:now()}));
  await no(setDoc(doc(db('ali'),'live/L0/s/now'),{p:'/',y:0,t:now()}));
  await yes(getDoc(doc(db('ali'),'live/L0/s/now')));
  await yes(setDoc(doc(db('ali'),'live/L0/joined/ali'),{name:'ali',email:mail('ali'),at:now()}));
  await no(setDoc(doc(db('ali'),'live/L0/joined/sara'),{name:'s',email:mail('ali'),at:now()}));
  await no(getDocs(collection(db('ali'),'live/L0/joined')));
  await yes(getDoc(doc(db('ali'),'live/L0/joined/ali')));
  await yes(getDocs(collection(db('tch'),'live/L0/joined')));
  await no(updateDoc(doc(db('ali'),'live/L0'),{state:'ended'}));
  await no(updateDoc(doc(db('tch'),'live/L0'),{code:'654321'}));
  await yes(updateDoc(doc(db('tch'),'live/L0'),{state:'ended',ended:now()}));
  await no(setDoc(doc(db('ali'),'live/L0/joined/ali'),{name:'ali',email:mail('ali'),at:now()}));
  await yes(getDocs(query(collection(db('ali'),'live'),where('state','==','live'))));
});
const rq=(u,o={})=>({cid:'c1',clsName:'A',teacher:mail('tch'),by:mail(u),byName:u,kind:'propose',title:'Review',when:0,meet:'',note:'',status:'pending',at:now(),...o});
test('A section representative asks the section teacher; only that teacher answers; an approved lecture is his to host',async()=>{
  await yes(setDoc(doc(db('ali'),'liveReq/q1'),rq('ali')));
  await no(setDoc(doc(db('sara'),'liveReq/q2'),rq('sara')));
  await no(setDoc(doc(db('ali'),'liveReq/q3'),rq('ali',{teacher:mail('tch2')})));
  await no(setDoc(doc(db('ali'),'liveReq/q4'),rq('ali',{status:'approved'})));
  await no(getDoc(doc(db('sara'),'liveReq/q1')));
  await no(updateDoc(doc(db('ali'),'liveReq/q1'),{status:'approved'}));
  const L=base('ali',{kind:'cls',cls:['c1'],clsNames:['A'],req:'q1'});
  await no(setDoc(doc(db('ali'),'live/r1'),L));
  await no(updateDoc(doc(db('tch'),'liveReq/q1'),{status:'approved',reply:'ok',ansBy:mail('own'),ansAt:now()}));   // the answer is signed by whoever gives it
  await no(updateDoc(doc(db('tch'),'liveReq/q1'),{status:'approved',reply:'ok',ansBy:mail('tch'),ansAt:Timestamp.fromMillis(0)}));
  await yes(updateDoc(doc(db('tch'),'liveReq/q1'),{status:'approved',reply:'ok',ansBy:mail('tch'),ansAt:now()}));
  await yes(setDoc(doc(db('ali'),'live/r1'),L));
  await no(setDoc(doc(db('ali'),'live/r2'),{...L,cls:['c2']}));
  await no(setDoc(doc(db('sara'),'live/r3'),{...base('sara'),req:'q1'}));
});
test('An outside or unverified account sees only what is open to everyone: no meeting links, codes or requests',async()=>{
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();await setDoc(doc(d,'live/A0'),{...base('own',{kind:'all',cls:[],clsNames:[]}),at:Timestamp.now()});await setDoc(doc(d,'live/A0/s/now'),{p:'/'});await setDoc(doc(d,'live/L0/s/now'),{p:'/'});await setDoc(doc(d,'liveReq/z'),{...rq('ali'),status:'approved',at:Timestamp.fromMillis(Date.now()-40*864e5)});await setDoc(doc(d,'blocked',mail('bad')),{});await setDoc(doc(d,'approved',mail('bad')),{name:'b'})});
  const live=(d,...w)=>getDocs(query(collection(d,'live'),where('state','==','live'),...w)),raw=env.authenticatedContext('r',{email:mail('ali'),email_verified:false,firebase:{sign_in_provider:'password'}}).firestore();
  await no(live(db('out')));await yes(live(db('out'),where('kind','==','all')));await no(getDoc(doc(db('out'),'live/L0')));await yes(getDoc(doc(db('out'),'live/A0')));await yes(getDoc(doc(db('out'),'live/A0/s/now')));await no(getDoc(doc(db('out'),'live/L0/s/now')));
  const J=(u,l)=>setDoc(doc(db(u),'live',l,'joined',u),{name:u,email:mail(u),at:now()});await no(J('out','L0'));await yes(J('out','A0'));await yes(J('sara','L0'));await yes(live(db('ali')));await yes(live(db('tch')));await no(live(db('bad')));
  await no(live(raw,where('kind','==','all')));await no(getDoc(doc(raw,'liveReq/z')));await no(setDoc(doc(raw,'liveReq/y'),rq('ali')));await no(updateDoc(doc(env.authenticatedContext('t',{email:mail('tch'),email_verified:false,firebase:{sign_in_provider:'password'}}).firestore(),'live/L0'),{state:'ended',ended:now()}));
  await no(setDoc(doc(db('ali'),'live/old'),base('ali',{req:'z'})));
});
test('Raising a hand: the student himself while live; the host only lowers it',async()=>{
  await yes(setDoc(doc(db('ali'),'live/L0/joined/ali'),{name:'ali',email:mail('ali'),at:now()}));
  await yes(updateDoc(doc(db('ali'),'live/L0/joined/ali'),{hand:true,q:'why?',qt:now()}));
  await no(updateDoc(doc(db('sara'),'live/L0/joined/ali'),{hand:false}));
  await no(updateDoc(doc(db('tch'),'live/L0/joined/ali'),{hand:true}));
  await yes(updateDoc(doc(db('tch'),'live/L0/joined/ali'),{hand:false}));
  await yes(updateDoc(doc(db('ali'),'live/L0/joined/ali'),{hand:true,q:'again',qt:now()}));
  await no(updateDoc(doc(db('ali'),'live/L0/joined/ali'),{hand:false,a:'answered myself'}));   // only the host answers
  await no(updateDoc(doc(db('tch'),'live/L0/joined/ali'),{hand:false,a:'x'.repeat(161)}));
  await yes(updateDoc(doc(db('tch'),'live/L0/joined/ali'),{hand:false,a:'✔ تمّت الإجابة | ✔ Answered | k1'}));
  await no(updateDoc(doc(db('ali'),'live/L0/joined/ali'),{name:'other'}));
});
test('the developer removes a join record',async()=>{await yes(setDoc(doc(db('ali'),'live/L0/joined/ali'),{name:'ali',email:mail('ali'),at:now()}));await no(deleteDoc(doc(db('sara'),'live/L0/joined/ali')));await yes(deleteDoc(doc(db('own'),'live/L0/joined/ali')))});
test('An outside or unconfirmed account: no section session, no meeting link, no acting for a host',async()=>{
  const un=u=>env.authenticatedContext(u+'x',{email:mail(u),email_verified:false,firebase:{sign_in_provider:'password'}}).firestore();
  await no(getDoc(doc(db('guest'),'live/L0'))); await no(getDocs(query(collection(db('guest'),'live'),where('state','==','live'))));
  await yes(setDoc(doc(db('own'),'live/A'),base('own',{kind:'all',cls:[],clsNames:[],code:'777777'})));
  await yes(getDocs(query(collection(db('guest'),'live'),where('state','==','live'),where('kind','==','all'))));
  await no(setDoc(doc(db('guest'),'live/L0/joined/guest'),{name:'g',email:mail('guest'),at:now()})); await yes(setDoc(doc(db('guest'),'live/A/joined/guest'),{name:'g',email:mail('guest'),at:now()}));
  await no(getDoc(doc(un('tch'),'live/L0'))); await no(updateDoc(doc(un('tch'),'live/L0'),{state:'ended'})); await no(deleteDoc(doc(un('tch'),'live/L0'))); await no(setDoc(doc(un('tch'),'live/L0/s/now'),{p:'/',y:0,t:now()}));
  await no(setDoc(doc(un('ali'),'liveReq/z'),rq('ali'))); await yes(setDoc(doc(db('ali'),'liveReq/z'),rq('ali'))); await no(updateDoc(doc(un('tch'),'liveReq/z'),{status:'approved'}));
});
test('A teacher opens a session for his own sections only',async()=>{
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();for(let i=2;i<8;i++)await setDoc(doc(d,'classes/c'+i),{name:'B',ownerEmail:mail(i===3?'tch2':'tch')});});
  await yes(setDoc(doc(db('tch'),'live/a'),base('tch',{cls:['c1','c2','c4','c5','c6','c7']}))); await no(setDoc(doc(db('tch'),'live/b'),base('tch',{cls:['c1','c3']}))); await no(setDoc(doc(db('tch'),'live/c'),base('tch',{cls:['c3']})));
});
test('A session for one lab group names its members, and only a section session may',async()=>{
  await yes(setDoc(doc(db('tch'),'live/g1'),base('tch',{uids:['ali'],grp:'مجموعة المختبر 1'})));await no(setDoc(doc(db('tch'),'live/g2'),base('tch',{uids:'ali'})));await no(setDoc(doc(db('tch'),'live/g3'),base('tch',{uids:Array.from({length:101},(_,i)=>'u'+i)})));
  await no(setDoc(doc(db('crd'),'live/g4'),base('crd',{kind:'dept',did:'wasit~ee',cls:[],clsNames:[],uids:['ali']})));
});
