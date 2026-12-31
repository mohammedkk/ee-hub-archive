// The department coordinator (المقرر) on the real rules: what each level opens, and what stays closed.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test,before,beforeEach,after} from 'node:test';
import {initializeTestEnvironment,assertSucceeds as yes,assertFails as no} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,deleteField,writeBatch,serverTimestamp as now,Timestamp,collection,query,where,getDocs,orderBy,limit} from 'firebase/firestore';
let env; const mail=u=>u+'@example.test',own='mhmdhmazahkut@gmail.com';
const as=e=>env.authenticatedContext(e.split('@')[0],{email:e,email_verified:true,firebase:{sign_in_provider:'password'}}).firestore(),db=u=>as(mail(u));
const U={univ:'جامعة واسط',college:'كلية الهندسة',dept:'قسم الهندسة الكهربائية'},D='depts/w~ee',ROLL={stage:'الأولى',section:'أ',shift:'صباحي',ay:'2026-2027'},RA=D+'/rolls/الأولى_أ_صباحي',RB=D+'/rolls/الأولى_ب_صباحي',RE=D+'/rolls/الأولى_أ_مسائي';
const s=(n,e='')=>({n,e,no:'',s:'on',w:0}),st=(u,o)=>({...o,by:mail(u),at:now()}),h=n=>Timestamp.fromMillis(Date.now()+n*36e5);
// a student's request goes in one batch with the daily count (casePace, at most 10 a day); each test starts the count afresh
const DAY=()=>Math.floor(Date.now()/864e5),cpace=(u,x={d:0,c:0,last:''})=>env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),D,'casePace',mail(u)),x));
const sc=async(u,id,o,c=1,fresh=c===1)=>{if(fresh)await cpace(u);const d=db(u),b=writeBatch(d);b.set(doc(d,D,'cases',id),o);b.set(doc(d,D,'casePace',mail(u)),{d:DAY(),c,last:id});return b.commit()};
let N=0;const lg=(b,d,u,k='k')=>{const id='l'+(++N);b.set(doc(d,D,'log',id),{k,t:'x',by:mail(u),byName:u,at:now()});return id};   // the line of the register each change must carry
const put=(u,path,o,opt)=>{const d=db(u),b=writeBatch(d);b.set(doc(d,path),{...o,lg:lg(b,d,u)},opt||{});return b.commit()},upd=(u,path,o)=>{const d=db(u),b=writeBatch(d);b.update(doc(d,path),{...o,lg:lg(b,d,u)});return b.commit()};
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-crd-rules',firestore:{rules:readFileSync('firestore.exam.rules','utf8')}})});
after(()=>env?.cleanup());
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();
  for(const n of [1,2,3,4]){await setDoc(doc(d,'coordinators',mail('c'+n)),{...U,did:'w~ee',name:'c'+n,level:n});await setDoc(doc(d,'teachers',mail('c'+n)),{banks:[]})}
  await setDoc(doc(d,'coordinators',mail('far')),{univ:'x',college:'x',dept:'x',did:'x~x',name:'far',level:4});await setDoc(doc(d,'teachers',mail('far')),{banks:[]});await setDoc(doc(d,'teachers',mail('tch')),{banks:[]});
  for(const u of ['ali','sara']){await setDoc(doc(d,'approved',mail(u)),{...U,name:u});await setDoc(doc(d,'profiles',u),{email:mail(u),name:u,role:'stu',bio:'',handle:u})}
  await setDoc(doc(d,RA),{...ROLL,st:{a:s('ali',mail('ali')),b:s('b')},mv:''});await setDoc(doc(d,RB),{...ROLL,section:'ب',st:{},mv:''});await setDoc(doc(d,RE),{...ROLL,shift:'مسائي',st:{},mv:''});
  await setDoc(doc(d,D+'/tt/pub'),{pub:true,cells:[]});await setDoc(doc(d,D+'/tt/draft'),{pub:false,cells:[]});
  await setDoc(doc(d,D+'/people',mail('ali')),{name:'ali',msg:[]});await setDoc(doc(d,'studentRequests',mail('new')),{...U,name:'new',status:'pending',to:'',email:mail('new')});
  await setDoc(doc(d,'studentRequests',mail('other')),{univ:'x',dept:'x',name:'o',status:'pending',to:'',email:mail('other')})})});

test('nobody appoints or promotes themself; a coordinator only asks for the next level',async()=>{
  await no(setDoc(doc(db('tch'),'coordinators',mail('tch')),{...U,did:'w~ee',level:4}));await no(updateDoc(doc(db('c1'),'coordinators',mail('c1')),{level:4}));
  await no(updateDoc(doc(db('c1'),'coordinators',mail('c1')),{ask:4,askAt:now()}));await no(updateDoc(doc(db('c1'),'coordinators',mail('c1')),{ask:2,askAt:now()}));await no(getDoc(doc(db('tch'),'coordinators',mail('c1'))));
  await yes(updateDoc(doc(as(own),'coordinators',mail('c1')),{level:2}));await no(updateDoc(doc(db('ali'),'profiles/ali'),{crd:4}));await yes(updateDoc(doc(as(own),'profiles/ali'),{crd:1}));await yes(updateDoc(doc(db('ali'),'profiles/ali'),{bio:'x'}))});
test('lists: the coordinator of the department only',async()=>{
  for(const u of ['ali','tch','far'])await no(getDoc(doc(db(u),RA)));await yes(getDocs(collection(db('c1'),D,'rolls')));
  await yes(put('c1',RA,st('c1',{...ROLL,st:{a:s('ali'),b:s('b'),c:s('c')},mv:''})));await no(put('far',RA,st('far',{...ROLL,st:{},mv:''})));
  await no(setDoc(doc(db('c1'),RA),st('c1',{...ROLL,st:{a:s('ali'),b:s('b')},mv:''})));await yes(put('c1',RA,st('c1',{...ROLL,st:{a:s('ali')},mv:''})));await yes(put('c4',RA,st('c4',{...ROLL,st:{a:s('ali')},mv:''})))});
const move=(u,to,R,kind,keep={b:s('b')},got={a:s('ali')})=>{const d=db(u),b=writeBatch(d),m='m'+Math.random().toString(36).slice(2);const L=lg(b,d,u);b.set(doc(d,D,'moves',m),st(u,{sid:'a',n:'ali',from:'الأولى_أ_صباحي',to,kind,why:''}));b.set(doc(d,RA),st(u,{...ROLL,st:keep,mv:m,lg:L}));if(R)b.set(doc(d,D,'rolls',to),st(u,{...ROLL,...R,st:got,mv:'',lg:L}));return b.commit()};
test('transfers: any coordinator of the department, and nobody else',async()=>{
  for(const u of ['far','tch','ali'])await no(move(u,'الأولى_ب_صباحي',{section:'ب'},'sec'));await yes(move('c1','الأولى_ب_صباحي',{section:'ب'},'sec'))});
test('morning to evening too',async()=>{await yes(move('c1','الأولى_أ_مسائي',{shift:'مسائي'},'shift'))});
test('a new teacher with an official Wasit email reads the published timetables before being verified; nobody else outside does',async()=>{
  const pub=d=>getDocs(query(collection(d,D,'tt'),where('pub','==',true)));await yes(pub(as('n1@uowasit.edu.iq')));await no(getDocs(collection(as('n1@uowasit.edu.iq'),D,'tt')));await no(getDoc(doc(as('n1@uowasit.edu.iq'),D,'tt','draft')));
  await no(pub(as('n1@gmail.com')));await no(pub(as('n1@uowasit.edu.iq.evil.com')));await no(getDocs(collection(as('n1@uowasit.edu.iq'),D,'sent')));
  await no(pub(env.authenticatedContext('n1',{email:'n1@uowasit.edu.iq',email_verified:false,firebase:{sign_in_provider:'password'}}).firestore()))});
test('a teacher registers courses taken from the timetable, for themself only',async()=>{const o=u=>({name:'x',stage:'الأولى',ownerEmail:mail(u),src:'tt',secs:['الأولى_أ_صباحي'],at:now()});
  await yes(setDoc(doc(db('tch'),'subjects','tt~a'),o('tch')));await yes(updateDoc(doc(db('tch'),'subjects','tt~a'),{secs:['الأولى_ب_صباحي']}));await no(setDoc(doc(db('tch'),'subjects','tt~b'),o('c1')));await no(setDoc(doc(db('ali'),'subjects','tt~c'),o('ali')))});
test('timetables: published ones for verified people, drafts for the coordinator',async()=>{
  await yes(getDocs(query(collection(db('ali'),D,'tt'),where('pub','==',true))));await yes(getDocs(query(collection(db('tch'),D,'tt'),where('pub','==',true))));await no(getDoc(doc(db('ali'),D,'tt','draft')));await no(getDocs(collection(db('ali'),D,'tt')));await yes(getDocs(collection(db('c1'),D,'tt')));
  await yes(put('c1',D+'/tt/n',st('c1',{...ROLL,cells:[],pub:true})));await no(put('tch',D+'/tt/n',st('tch',{...ROLL,cells:[],pub:true})));
  const x={title:'t',type:'m1',ay:'y',rows:[],pub:true};await yes(put('c1',D+'/exams/x',st('c1',x)));await yes(put('c2',D+'/exams/x',st('c2',x)))});
test('a person sees only their own record; seats need level 2 and results level 4',async()=>{
  const P=u=>doc(db(u),D,'people',mail('ali'));await yes(getDoc(P('ali')));await no(getDoc(P('sara')));await no(getDoc(P('tch')));await no(getDoc(doc(db('ali'),D,'seats','x')));
  const w=(u,o)=>setDoc(P(u),st(u,o),{merge:true});await yes(w('c1',{msg:[{t:'x'}]}));await yes(w('c1',{seats:{x:{s:1}}}));await yes(w('c2',{seats:{x:{s:1}}}));await yes(w('c3',{res:{y:{r:'z'}}}));await yes(w('c4',{res:{y:{r:'z'}}}));await no(w('ali',{res:{y:{r:'z'}}}));await yes(w('c1',{msg:[]}));
  await no(getDocs(collection(db('tch'),D,'results')));await yes(getDocs(collection(db('c1'),D,'results')));await yes(getDocs(collection(db('c3'),D,'results')))});
const C=(u,k,o={})=>({uid:u,em:mail(u),n:u,stage:'',section:'',shift:'',kind:k,text:'x',status:'new',at:now(),...o});
test('requests: sent by the student as themself, granted within the level, reason hidden from teachers',async()=>{
  const c=(u,id)=>doc(db(u),D,'cases',id);await yes(sc('ali','1',C('ali','sick',{from:h(0),to:h(48)})));await yes(sc('ali','2',C('ali','sick',{from:h(0),to:h(240)})));await yes(sc('ali','3',C('ali','hour',{from:h(0),to:h(3)})));
  await no(sc('ali','4',C('sara','prob')));await no(sc('ali','5',C('ali','prob',{status:'ok'})));await yes(getDocs(query(collection(db('ali'),D,'cases'),where('em','==',mail('ali')))));await no(getDocs(query(collection(db('sara'),D,'cases'),where('em','==',mail('ali')))));await no(getDoc(c('tch','1')));await yes(getDocs(query(collection(db('c1'),D,'cases'),orderBy('at','desc'),limit(150))));
  const ok=(u,id)=>upd(u,D+'/cases/'+id,{status:'ok',reply:'',by:mail(u),doneAt:now()});await no(ok('ali','1'));await yes(ok('c1','1'));await yes(ok('c1','3'));await yes(ok('c1','2'));
  const f=h(0),t=h(48),d=db('c2'),b=writeBatch(d);b.set(doc(d,D,'cases','9'),{...C('ali','sick',{from:f,to:t}),uid:'',status:'ok',reply:'',by:mail('c2'),doneAt:now(),lg:lg(b,d,'c2')});b.set(doc(d,D,'excused','9'),st('c2',{n:'ali',em:'',stage:'',section:'',shift:'',from:f,to:t}));await yes(b.commit());
  await yes(getDocs(query(collection(db('tch'),D,'excused'),where('to','>=',h(-24)))));await no(getDocs(collection(db('ali'),D,'excused')));await no(setDoc(doc(db('far'),D,'excused','1'),st('far',{n:'ali',from:f,to:t})))});
test('teachers: proposed at level 1, added at level 3 with no banks, in the same department',async()=>{
  const em=mail('nt'),T={name:'New T',title:'م.م',inst:U.univ,college:U.college,dept:U.dept,examSubj:''},add=(u,o={})=>{const d=db(u),b=writeBatch(d);b.set(doc(d,'teachers',em),{...T,banks:[],by:mail(u),via:'crd',at:now(),...o});b.set(doc(d,'teacherDir',em),T);return b.commit()};
  await yes(setDoc(doc(db('c1'),'crdProps',em),{...T,by:mail('c1'),byName:'c1',status:'pending',at:now()}));await yes(getDocs(query(collection(db('c1'),'crdProps'),where('by','==',mail('c1')))));
  await no(add('c3',{banks:['fund-v1']}));await no(add('c3',{dept:'x'}));await no(add('tch'));await yes(add('c1'));await no(deleteDoc(doc(db('c4'),'teachers',em)));
  await no(setDoc(doc(db('c4'),'teachers',mail('tch')),{...T,banks:[],by:mail('c4'),via:'crd',at:now()}));await no(setDoc(doc(db('c4'),'teachers',mail('ali')),{...T,banks:[],by:mail('c4'),via:'crd',at:now()}))});
test('new students: requests of the department are listed and accepted by its coordinator',async()=>{
  const q=u=>getDocs(query(collection(db(u),'studentRequests'),where('status','==','pending'),where('univ','==',U.univ),where('dept','==',U.dept)));await yes(q('c1'));await no(q('far'));await no(q('tch'));
  const acc=(u,e,o=U)=>{const d=db(u),b=writeBatch(d);b.set(doc(d,'approved',e),{...o,name:'new',by:mail(u),via:'crd',at:now()});b.update(doc(d,'studentRequests',e),{status:'approved'});return b.commit()};await no(acc('far',mail('new')));await no(acc('c1',mail('other')));await no(acc('c1',mail('none')));await yes(acc('c1',mail('new')))});
test('announcements and minutes',async()=>{const a={title:'t',text:'x',to:'all',stage:'',section:'',shift:'',url:'',byName:'c'};await yes(setDoc(doc(db('c1'),D,'ann','1'),st('c1',a)));await no(setDoc(doc(db('c1'),D,'ann','2'),st('c1',{...a,url:'https://x.test'})));await no(setDoc(doc(db('ali'),D,'ann','3'),st('ali',a)));
  await yes(getDocs(query(collection(db('ali'),D,'ann'),orderBy('at','desc'),limit(6))));await yes(setDoc(doc(db('c1'),D,'mins','1'),st('c1',{title:'t',date:'2026-12-24',text:'x'})));await no(getDocs(collection(db('tch'),D,'mins')));await yes(getDocs(collection(as(own),D,'mins')))});

const post=async()=>env.withSecurityRulesDisabled(async x=>{const d=x.firestore();await setDoc(doc(d,'heads',mail('hod')),{...U,did:'w~ee',name:'h'});await setDoc(doc(d,'teachers',mail('hod')),{banks:[]});await setDoc(doc(d,'teachers',mail('dp')),{banks:[]});await setDoc(doc(d,'teachers',mail('old')),{banks:[]});
  for(const [u,n] of [['dp',240],['old',-1]])await setDoc(doc(d,'deputies',mail(u)),{...U,did:'w~ee',name:u,by:mail('c2'),until:h(n)});await setDoc(doc(d,D,'log','z'),{k:'k',t:'x',by:mail('c1'),byName:'c1',at:now()})});
test('the register of operations: read by the developer alone, and no line is changed',async()=>{await post();
  await yes(getDocs(collection(as(own),D,'log')));for(const u of ['c1','c4','hod','dp','tch','ali'])await no(getDocs(collection(db(u),D,'log')));for(const u of ['c4']){await no(updateDoc(doc(db(u),D,'log','z'),{t:'y'}));await no(deleteDoc(doc(db(u),D,'log','z')))}
  await no(updateDoc(doc(as(own),D,'log','z'),{t:'y'}));await no(setDoc(doc(db('c1'),D,'log','q'),{k:'k',t:'x',by:mail('c2'),byName:'c2',at:now()}));await no(setDoc(doc(db('tch'),D,'log','q'),{k:'k',t:'x',by:mail('tch'),byName:'t',at:now()}))});
test('an operation cannot reuse an earlier line of the register',async()=>{await post();await no(setDoc(doc(db('c1'),RA),st('c1',{...ROLL,st:{a:s('ali'),b:s('b')},mv:'',lg:'z'})))});
test('the deputy: level 1, until the date, while the coordinator holds the post',async()=>{await post();const x={title:'t',type:'m1',ay:'y',rows:[],pub:true};
  await yes(getDocs(collection(db('dp'),D,'rolls')));await yes(put('dp',D+'/tt/n',st('dp',{...ROLL,cells:[],pub:true})));await no(put('dp',D+'/exams/x',st('dp',x)));await no(getDocs(collection(db('dp'),D,'results')));await no(getDocs(collection(db('old'),D,'rolls')));
  const n=(u,o={},e='tch')=>setDoc(doc(db(u),'deputies',mail(e)),{...U,title:'',did:'w~ee',name:'t',by:mail(u),byName:u,until:h(24*10),at:now(),...o});await yes(n('c1'));await no(n('c1',{until:h(24*40)}));await no(n('c1',{did:'x~x'}));await no(n('far',{did:'w~ee'}));await no(n('tch',{},'sara'));await no(n('c1',{},'ali'));await no(n('c1',{},'c2'));await no(n('dp',{},'tch'));await yes(getDoc(doc(db('dp'),'deputies',mail('dp'))));await no(getDoc(doc(db('ali'),'deputies',mail('dp'))));
  await env.withSecurityRulesDisabled(c=>deleteDoc(doc(c.firestore(),'coordinators',mail('c2'))));await no(getDocs(collection(db('dp'),D,'rolls')))});
test('the head of the department reads and never writes',async()=>{await post();
  for(const k of ['rolls','results','abs','tt','exams','excused'])await yes(getDocs(collection(db('hod'),D,k)));await no(getDocs(collection(db('hod'),D,'cases')));await no(getDocs(collection(db('hod'),D,'mins')));
  await no(put('hod',RA,st('hod',{...ROLL,st:{a:s('ali'),b:s('b')},mv:''})));await no(put('hod',D+'/tt/n',st('hod',{...ROLL,cells:[],pub:true})));await no(setDoc(doc(db('tch'),'heads',mail('tch')),{did:'w~ee'}));await no(setDoc(doc(db('c4'),'heads',mail('tch')),{did:'w~ee'}));await yes(setDoc(doc(as(own),'heads',mail('tch')),{did:'w~ee'}))});
test('evening pay: the teacher sends, the coordinator approves, the head signs',async()=>{await post();const Y='2026-12',W={d:'2026-12-01',h:2},id=u=>doc(db(u),D,'pay',Y+'_'+mail('tch'));
  const F=(u='tch',o={},k=u)=>setDoc(doc(db(u),D,'pay',Y+'_'+mail(k)),{ym:Y,ay:'y',te:mail(u),n:'t',rows:[W],st:'sent',sN:'t',sAt:now(),by:mail(u),at:now(),...o}),K=(u,o)=>upd(u,D+'/pay/'+Y+'_'+mail('tch'),{why:'',cBy:mail(u),cN:u,cAt:now(),...o}),H=(u,o)=>updateDoc(id(u),{why:'',hBy:mail(u),hN:u,hAt:now(),...o});
  await no(F('tch',{st:'ok'}));await no(F('tch',{rth:9}));await no(F('tch',{},'c1'));await no(F('ali'));await no(F('tch',{te:mail('c1')}));await yes(F());await yes(F());await yes(getDoc(id('tch')));await yes(getDoc(id('c1')));await yes(getDoc(id('hod')));for(const u of ['ali','dp','far','old'])await no(getDoc(id(u)));
  await yes(getDocs(query(collection(db('tch'),D,'pay'),where('te','==',mail('tch')))));await no(getDocs(collection(db('tch'),D,'pay')));await yes(getDocs(query(collection(db('hod'),D,'pay'),where('ym','==',Y))));
  await no(H('hod',{st:'done'}));await no(K('dp',{st:'ok'}));await no(K('far',{st:'ok'}));await no(K('tch',{st:'ok'}));await no(K('c1',{st:'done'}));await no(K('c1',{st:'ok',rows:[]}));await no(K('c1',{st:'ok',rth:-1}));await no(K('c1',{st:'back'}));await no(updateDoc(id('c1'),{st:'ok',why:'',cBy:mail('c1'),cN:'c',cAt:now()}));
  await yes(K('c1',{st:'back',why:'x'}));await yes(F());await yes(K('c1',{st:'ok',rth:5000,rpr:2500}));await no(F());await no(H('c4',{st:'done'}));await no(H('tch',{st:'done'}));await no(H('hod',{st:'done',rth:1}));await yes(H('hod',{st:'done'}));await no(K('c4',{st:'back',why:'x'}));await no(F());await no(deleteDoc(id('c4')));await yes(H('hod',{st:'back',why:'x'}));await yes(F());
  const N=D+'/pay/'+Y+'_n-salim',p={ym:Y,ay:'y',te:'',n:'s',rows:[W],st:'sent'};await no(put('tch',N,st('tch',p)));await no(put('dp',N,st('dp',p)));await yes(put('c1',N,st('c1',p)));await no(put('c1',D+'/pay/'+Y+'_'+mail('c3'),st('c1',p)));await yes(deleteDoc(doc(db('c1'),N)))});
test('the door: the hall\'s own invigilators, and no student',async()=>{await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),D,'door','x'),{inv:[mail('tch')],sts:[]}));
  const I=(u,o={})=>setDoc(doc(db(u),D,'door','x','in','a'),{sid:'a',x:'x',by:mail(u),byName:u,at:now(),...o});await yes(getDoc(doc(db('tch'),D,'door','x')));await yes(I('tch'));await yes(getDocs(collection(db('tch'),D,'door/x/in')));await no(I('tch',{by:mail('c1')}));await no(getDoc(doc(db('ali'),D,'door','x')));await no(I('ali'));await yes(I('c1'));await yes(I('c2'));
  await yes(getDocs(query(collection(db('tch'),D,'door'),where('inv','array-contains',mail('tch')))));await no(getDocs(collection(db('tch'),D,'door')))});
test('final marks and absences: the class\'s own teacher; closed marks stay closed',async()=>{await post();await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'classes','k'),{ownerEmail:mail('tch')}));
  const cl={subject:'s',teacher:'t',te:mail('tch'),stage:'',section:'',shift:'',rows:{a:{n:'ali',m:70}},at:now()},M=(u,o={})=>setDoc(doc(db(u),D,'marks','k'),{...cl,ay:'y',st:'sent',te:mail(u),...o}),A=u=>setDoc(doc(db(u),D,'abs','k'),{...cl,n:3,te:mail(u)});
  await yes(M('tch'));await yes(M('tch'));await no(M('c4'));await no(M('hod'));await no(getDoc(doc(db('ali'),D,'marks','k')));await yes(getDoc(doc(db('c1'),D,'marks','k')));await yes(getDocs(collection(db('c3'),D,'marks')));await no(updateDoc(doc(db('c3'),D,'marks','k'),{rows:{}}));await yes(updateDoc(doc(db('c3'),D,'marks','k'),{st:'lock'}));await no(M('tch'));
  await yes(A('tch'));await no(A('c4'));await no(A('ali'));await yes(getDocs(collection(db('c1'),D,'abs')));await yes(getDocs(collection(db('hod'),D,'abs')));await no(getDoc(doc(db('ali'),D,'abs','k')))});
test('a student sends at most 10 requests a day, each with its count',async()=>{
  const d=db('ali'),plain=()=>setDoc(doc(d,D,'cases','z0'),C('ali','prob'));
  await no(plain());                                                                  // without the daily count
  for(let i=1;i<=10;i++)await yes(sc('ali','z'+i,C('ali','prob'),i));
  await no(sc('ali','z11',C('ali','prob'),11));                                      // the eleventh today
  await no(sc('ali','z12',C('ali','prob'),1,false));                                       // nor by starting the count again
  await cpace('ali',{d:DAY()-1,c:10,last:'z10'});await yes(sc('ali','z13',C('ali','prob'),1));   // a new day
  await no(setDoc(doc(db('sara'),D,'casePace',mail('ali')),{d:DAY(),c:1,last:'x'}));
  await yes(getDoc(doc(d,D,'casePace',mail('ali'))));await no(getDoc(doc(db('sara'),D,'casePace',mail('ali'))));
});
test('objections: to one\'s own released result, in time, decided from level 3',async()=>{const set=n=>env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),D,'people',mail('ali')),{name:'ali',res:{y:{r:'z',until:h(n)}}})),ask=(u,id,o={})=>sc(u,id,C(u,'appeal',{ay:'y',c:'رياضيات',...o}));
  await no(ask('sara','a0'));await set(-1);await no(ask('ali','a1'));await set(24);await yes(ask('ali','a1'));await no(ask('ali','a2',{ay:'other'}));const ok=u=>upd(u,D+'/cases/a1',{status:'ok',reply:'',by:mail(u),doneAt:now()});await yes(ok('c1'))});

// the official list sent to the teachers, and the invitations it opens
const SENT=D+'/sent/الأولى_أ_صباحي',sent=o=>({...ROLL,names:['ali','b'],ems:[mail('ali')],to:[mail('tch')],cls:['c1'],...o});
const lists=async()=>env.withSecurityRulesDisabled(async x=>{const d=x.firestore();await setDoc(doc(d,'teachers',mail('tch2')),{banks:[]});await setDoc(doc(d,SENT),{...sent(),lg:'z',by:mail('c1'),at:now()});
  for(const [id,o,sec] of [['c1','tch','أ'],['c2','tch','ب'],['c3','tch2','أ']])await setDoc(doc(d,'classes',id),{name:id,subjectId:'s',subjectName:'x',teacher:o,stage:'الأولى',section:sec,shift:'صباحي',code:id,ownerEmail:mail(o)})});
const inv=(u,cid='c1',to='ali',o={})=>setDoc(doc(db(u),'classInv',mail(to),'c',cid),{did:'w~ee',rid:'الأولى_أ_صباحي',name:cid,subjectName:'x',teacher:cid==='c3'?'tch2':'tch',by:mail(u),at:now(),...o});
test('the official list: sent by the coordinator, read only by the teachers it names',async()=>{await lists();
  await yes(put('c1',SENT,st('c1',sent())));await no(put('far',SENT,st('far',sent())));await no(put('tch',SENT,st('tch',sent())));await no(put('c1',D+'/sent/x',st('c1',sent())));await no(setDoc(doc(db('c1'),SENT),st('c1',{...sent(),lg:'z'})));
  await yes(getDoc(doc(db('tch'),SENT)));await no(getDoc(doc(db('tch2'),SENT)));await no(getDoc(doc(db('ali'),SENT)));await yes(getDoc(doc(db('tch2'),D+'/sent/none')))});
test('invitations: a listed, verified student, to a matching section of a teacher the list was sent to',async()=>{await lists();
  await yes(inv('c1'));await yes(inv('tch'));await no(inv('far'));await no(inv('ali'));await no(inv('tch2'));await no(inv('c1','c2'));await no(inv('c1','c3'));await no(inv('c1','c1','sara'));await no(inv('c1','c1','ali',{teacher:'someone'}));
  const I=u=>doc(db(u),'classInv',mail('ali'),'c','c1');await yes(getDocs(collection(db('ali'),'classInv',mail('ali'),'c')));await no(getDoc(I('sara')));await yes(deleteDoc(I('ali')))});
test('paper tests: the teacher\'s own sheet; a mark goes only to the account linked to that name; the coordinator reads neither',async()=>{await lists();
  await yes(put('c1',SENT,st('c1',sent({sids:['a','b'],lk:[mail('ali'),'']}))));await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),D,'people',mail('ali')),{name:'ali',stage:'الأولى',section:'أ',shift:'صباحي'}));
  const P=(u,o={})=>({te:mail(u),teacher:u,did:'w~ee',rid:'الأولى_أ_صباحي',stage:'الأولى',section:'أ',shift:'صباحي',subject:'lab',title:'q1',type:'quiz',date:'2026-12-27',weight:5,rows:{a:{n:'ali',m:3}},at:now(),...o}),pa=(u,id='p1')=>doc(db(u),'papers',id);
  await yes(setDoc(pa('tch'),P('tch')));await no(setDoc(pa('ali','p2'),P('ali')));await no(setDoc(pa('tch2','p1'),P('tch2')));await yes(setDoc(pa('tch2','p3'),P('tch2')));await no(setDoc(pa('tch'),P('tch',{weight:9})));
  await yes(getDoc(pa('tch')));for(const u of ['c1','c4','hod','ali','tch2'])await no(getDoc(pa(u)));
  const M=(u,to='ali',id='p1',o={})=>setDoc(doc(db(u),'paperMarks',mail(to),'r',id),{n:'ali',title:'q1',subject:'lab',type:'quiz',date:'2026-12-27',mark:3,weight:5,from:u,te:mail(u),at:now(),...o});
  await yes(M('tch'));await no(M('tch','sara'));await no(M('tch','ali','p1',{mark:6}));await no(M('tch','ali','p1',{n:'b'}));await no(M('tch2'));await no(M('tch2','ali','p3'));await no(M('c1'));await no(M('ali'));
  const R=u=>getDocs(collection(db(u),'paperMarks',mail('ali'),'r'));await yes(R('ali'));for(const u of ['sara','c1','c4','hod'])await no(R(u));
  // the note that says why a mark did not arrive: from the sheet's teacher, to one student, with no mark in it
  const W=(u,id='p1',o={},to='sara')=>setDoc(doc(db(u),'paperWait',mail(to),'r',id),{n:'b',title:'q1',subject:'lab',type:'quiz',date:'2026-12-27',from:u,te:mail(u),why:['link','info'],at:now(),...o});
  await yes(W('tch'));await no(W('tch','p1',{mark:3}));await no(W('tch','p1',{why:['3']}));await no(W('tch','p1',{why:[]}));await no(W('tch2'));await no(W('ali'));await no(W('c1'));
  const Y=u=>getDocs(collection(db(u),'paperWait',mail('sara'),'r')),del=u=>deleteDoc(doc(db(u),'paperWait',mail('sara'),'r','p1'));await yes(Y('sara'));for(const u of ['ali','c1','tch2'])await no(Y(u));
  await no(del('sara'));await no(del('tch2'));await yes(del('tch'));await yes(del('tch'))});
test('the exam committee: receives the teachers\' coursework sheets, returns them, changes no mark',async()=>{await post();await lists();
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();for(const [u,did] of [['com','w~ee'],['com2','x~x']]){await setDoc(doc(d,'examCom',mail(u)),{did,name:u});await setDoc(doc(d,'teachers',mail(u)),{banks:[]})}});
  const X=(u,o={})=>({te:mail(u),teacher:u,rid:'الأولى_أ_صباحي',stage:'الأولى',section:'أ',shift:'صباحي',subject:'math',term:'c1',ay:'y',weight:40,rows:{a:{n:'ali',m:30}},st:'sent',by:mail(u),at:now(),...o}),sa=(u,id='s1')=>doc(db(u),D,'saai',id);
  await no(setDoc(doc(db('com'),'examCom',mail('tch')),{did:'w~ee'}));await yes(getDoc(doc(db('com'),'examCom',mail('com'))));await no(getDoc(doc(db('tch'),'examCom',mail('com'))));
  await yes(setDoc(sa('tch'),X('tch')));await yes(setDoc(sa('tch'),X('tch',{weight:50})));await no(setDoc(sa('tch2','s2'),X('tch2')));await no(setDoc(sa('ali','s2'),X('ali')));await no(setDoc(sa('tch','s2'),X('tch',{st:'ok'})));await no(setDoc(sa('tch','s2'),X('tch',{te:mail('tch2')})));
  for(const u of ['com','c1','c3','c4','tch'])await yes(getDoc(sa(u)));for(const u of ['com2','hod','dp','tch2','ali'])await no(getDoc(sa(u)));await yes(getDocs(collection(db('com'),D,'saai')));await yes(getDocs(query(collection(db('tch'),D,'saai'),where('te','==',mail('tch')))));await no(getDocs(collection(db('tch'),D,'saai')));
  const R=(u,o)=>updateDoc(sa(u),{rec:mail(u),recN:u,recAt:now(),why:'',...o});await no(R('c4',{st:'ok'}));await no(R('com2',{st:'ok'}));await no(R('tch',{st:'ok'}));await no(R('com',{st:'ok',rows:{}}));await no(R('com',{st:'ok',weight:10}));
  await yes(R('com',{st:'back',why:'x'}));await yes(setDoc(sa('tch'),X('tch')));await yes(R('com',{st:'ok'}));await no(setDoc(sa('tch'),X('tch')));await no(deleteDoc(sa('tch')));await no(deleteDoc(sa('com')));
  const P=(u,o={})=>X(u,{te:'',teacher:'on paper',st:'ok',rec:mail(u),recN:u,recAt:now(),...o});await yes(setDoc(sa('com','p'),P('com')));await yes(setDoc(sa('com','p'),P('com',{weight:30})));await no(setDoc(sa('tch','q'),P('tch')));await no(setDoc(sa('com','q'),P('com',{te:mail('tch')})));await yes(deleteDoc(sa('com','p')));
  await yes(getDocs(collection(db('com'),D,'rolls')));await no(getDocs(collection(db('com2'),D,'rolls')));await no(put('com',RA,st('com',{...ROLL,st:{a:s('ali'),b:s('b')},mv:''})));await no(getDocs(collection(db('com'),D,'cases')))});
test('the start of the semesters is kept in the department\'s record',async()=>{const o={...U,absMax:3,halls:[],days:[1],slots:{},terms:{c1:{'الأولى':['2026-11-15','']},c2:{}}};await yes(setDoc(doc(db('c1'),D),st('c1',o)));await no(setDoc(doc(db('tch'),D),st('tch',o)))});

const acct=(u,o,{uid='ali',log=true}={})=>{const d=db(u),b=writeBatch(d);const l=log?lg(b,d,u,'acc'):'none';b.update(doc(d,'profiles',uid),{...o,lg:l});return b.commit()};
test('a student account: the coordinator corrects the study details of their own department, with a line in the register',async()=>{
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore(),P=(u,o)=>setDoc(doc(d,'profiles',u),{email:mail(u),name:u,role:'stu',bio:'',handle:u,...o});
    await P('ali',{univ:'جامعة واسط',dept:'الهندسة الكهربائيه'});await P('sara',{});await P('tch',{role:'tch',...U});await P('out',{univ:'جامعة بغداد',dept:U.dept});await P('nob',{role:'sub'});});
  const ok={...U,name:'ali hasan',stage:'الأولى',section:'أ',shift:'صباحي'};
  await yes(acct('c1',ok));await no(acct('c1',ok,{log:false}));await no(acct('far',ok));await no(acct('tch',ok));await no(acct('sara',ok));
  for(const bad of [{role:'tch'},{email:'z@x.test'},{handle:'zz'},{bio:'x'},{photo:''},{sno:'1'},{crd:4}])await no(acct('c1',{...ok,...bad}));
  await no(acct('c1',{...ok,dept:'قسم آخر'}));await no(acct('c1',ok,{uid:'tch'}));await no(acct('c1',ok,{uid:'out'}));await no(acct('c1',ok,{uid:'nob'}));
  await env.withSecurityRulesDisabled(x=>setDoc(doc(x.firestore(),D,'people',mail('nob')),{name:'nob'}));await yes(acct('c1',ok,{uid:'nob'}));
  await yes(updateDoc(doc(db('ali'),'profiles/ali'),{bio:'mine',stage:'الثانية'}));await no(updateDoc(doc(db('ali'),'profiles/ali'),{lg:'x'}));await yes(updateDoc(doc(as(own),'profiles/ali'),{name:'ali h'}))});
test('a new student account: approved by the coordinator of that department, never over an existing one or a teacher',async()=>{
  const mk=(u,e,o={},log=true)=>{const d=db(u),b=writeBatch(d),l=log?lg(b,d,u,'new'):'none';b.set(doc(d,'approved',e),{...U,name:'New One',stage:'الأولى',section:'أ',shift:'صباحي',ay:'2026-2027',by:mail(u),via:'new',at:now(),lg:l,...o});return b.commit()};
  await yes(mk('c1',mail('fresh')));await no(mk('c1',mail('fresh')));await no(mk('c1',mail('ali')));await no(mk('c1',mail('tch')));await no(mk('c1',mail('c1')));await no(mk('c1',own));
  await no(mk('c1',mail('f2'),{},false));await no(mk('c1',mail('f3'),{dept:'x'}));await no(mk('far',mail('f4')));await no(mk('tch',mail('f5')));await no(mk('ali',mail('f6')));await no(mk('c1','UP@x.test'));await no(mk('c1',mail('f7'),{stage:'x'}))});
test('quick accounts: reserved by the coordinator for a name on the list, taken once by whoever holds the code, with their own email',async()=>{
  const V={did:'w~ee',rid:'الأولى_أ_صباحي',sid:'b',name:'New One Two',...U,stage:'الأولى',section:'أ',shift:'صباحي',h:'new.one123',ay:'2026-2027',st:'new'},K=n=>('ABCD2345'+String(n).padStart(4,'0')).slice(0,12);
  const mk=(u,ids,o={},log=true)=>{const d=db(u),b=writeBatch(d),l=log?lg(b,d,u,'new'):'none';ids.forEach(i=>b.set(doc(d,'claims',i),{...V,until:h(24*60),by:mail(u),at:now(),lg:l,...o}));return b.commit()};
  await yes(mk('c1',Array.from({length:100},(_,i)=>K(i))));await no(mk('c1',[K(200)],{},false));await no(mk('far',[K(200)]));await no(mk('tch',[K(200)]));await no(mk('ali',[K(200)]));await no(mk('c1',['SHORT']));
  for(const bad of [{did:'x~x'},{dept:'x'},{st:'used'},{until:h(24*90)},{em:mail('x')}])await no(mk('c1',[K(201)],bad));
  await yes(getDocs(query(collection(db('c1'),'claims'),where('did','==','w~ee'))));for(const u of ['far','tch','ali','newbie'])await no(getDocs(query(collection(db(u),'claims'),where('did','==','w~ee'))));await no(getDocs(query(collection(db('newbie'),'claims'),limit(1))));
  const take=(u,c,o={},claimed={},both=true)=>{const d=db(u),b=writeBatch(d);b.set(doc(d,'approved',mail(u)),{...Object.fromEntries(['name','univ','college','dept','stage','section','shift','ay'].map(k=>[k,V[k]])),by:mail('c1'),via:'claim',code:c,at:now(),...o});if(both)b.update(doc(d,'claims',c),{st:'used',em:mail(u),usedAt:now(),...claimed});return b.commit()};
  await yes(getDoc(doc(db('newbie'),'claims',K(1))));await no(take('newbie',K(1),{name:'Someone Else'}));await no(take('newbie',K(1),{stage:'الرابعة'}));await no(take('newbie',K(1),{by:mail('newbie')}));await no(take('newbie',K(1),{},{em:mail('z')}));await no(take('newbie',K(1),{},{},false));await no(take('newbie',K(999)));
  const raw=env.authenticatedContext('nov',{email:mail('nov'),email_verified:false,firebase:{sign_in_provider:'password'}}).firestore();await no(getDoc(doc(raw,'claims',K(1))));
  await yes(take('newbie',K(1)));await no(take('late',K(1)));await no(take('newbie',K(2)));await no(updateDoc(doc(db('tch'),'claims',K(2)),{st:'used',em:mail('tch'),usedAt:now()}));await no(updateDoc(doc(db('ali'),'claims',K(2)),{st:'used',em:mail('ali'),usedAt:now()}));await yes(updateDoc(doc(db('sara'),'claims',K(2)),{st:'used',em:mail('sara'),usedAt:now()}));
  await no(updateDoc(doc(db('newbie'),'claims',K(1)),{st:'new'}));await no(updateDoc(doc(db('far'),'claims',K(1)),{st:'done'}));await yes(updateDoc(doc(db('c1'),'claims',K(1)),{st:'done'}));await no(deleteDoc(doc(db('c1'),'claims',K(1))));await no(deleteDoc(doc(db('ali'),'claims',K(3))));await yes(deleteDoc(doc(db('c1'),'claims',K(3))));
  await env.withSecurityRulesDisabled(x=>updateDoc(doc(x.firestore(),'claims',K(4)),{until:h(-1)}));await no(take('late',K(4)))});
test('people without a page: only the developer writes them, only the department\'s coordinator reads them',async()=>{const p='accs/list',v={L:[{n:'x',e:'x@x.y'}],at:now()};
  await yes(setDoc(doc(as(own),D,p),v));for(const u of ['c1','c4'])await yes(getDoc(doc(db(u),D,p)));for(const u of ['far','tch','ali'])await no(getDoc(doc(db(u),D,p)));for(const u of ['c1','c4','tch'])await no(setDoc(doc(db(u),D,p),v))});

test('one post, every permission; the deputy keeps the everyday work only',async()=>{await post();
  await no(getDocs(collection(db('dp'),D,'results')));await no(getDocs(collection(db('dp'),D,'marks')));await no(put('dp',D+'/exams/d',st('dp',{title:'t',type:'m1',ay:'y',rows:[],pub:true})));await no(move('dp','الأولى_ب_صباحي',{section:'ب'},'sec'));
  await no(put('dp',RA,st('dp',{...ROLL,st:{a:s('ali')},mv:''})));await yes(put('dp',RA,st('dp',{...ROLL,st:{a:s('ali'),b:s('b'),d:s('d')},mv:''})));await no(updateDoc(doc(db('c1'),'coordinators',mail('c1')),{did:'x~x'}))});
test('a coordinator of the first level has every permission of the fourth; a deputy stays at the first, a coordinator elsewhere has none',async()=>{
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();await setDoc(doc(d,'teachers',mail('dp')),{banks:[]});await setDoc(doc(d,'deputies',mail('dp')),{...U,did:'w~ee',name:'dp',by:mail('c1'),until:h(100)});for(const k of ['saai','results'])await setDoc(doc(d,D,k,'q'),{te:mail('c4'),rows:{}})});
  const x={title:'t',type:'m1',ay:'y',rows:[],pub:false},T=[u=>put(u,D+'/exams/z',st(u,x)),u=>setDoc(doc(db(u),D,'people',mail('ali')),st(u,{res:{y:{r:u}}}),{merge:true}),u=>getDocs(collection(db(u),D,'results')),u=>getDocs(collection(db(u),D,'saai'))];
  for(const t of T){await yes(t('c1'));for(const u of ['dp','far','tch','ali'])await no(t(u))}await yes(getDocs(collection(db('dp'),D,'rolls')));for(const u of ['dp','far','tch'])await no(deleteDoc(doc(db(u),RA)));await yes(deleteDoc(doc(db('c1'),RA)));
  await no(updateDoc(doc(db('c1'),'coordinators',mail('c1')),{level:4}));await no(updateDoc(doc(db('c1'),'coordinators',mail('c1')),{did:'x~x'}))});
test('users\' problems: written by the person, solved by their teacher, coordinator or the developer, and passed on with what was done',async()=>{
  const id=(u,k='login')=>mail(u)+'~'+k,B=(u,o={})=>({em:mail(u),name:u,role:'stu',did:'w~ee',k:'login',text:'x',diag:['list'],tch:mail('tch'),cls:'c',to:'tch',st:'open',ask:'',done:[],note:'',ans:'',by:mail(u),byName:u,at:now(),...o}),put=(u,o={},i=id(u,(o.k||'login')))=>setDoc(doc(db(u),'problems',i),B(u,o));
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();await setDoc(doc(d,'teachers',mail('tch2')),{banks:[]});await setDoc(doc(d,'deputies',mail('dp')),{...U,did:'w~ee',name:'dp',by:mail('c1'),until:h(100)});await setDoc(doc(d,'teachers',mail('dp')),{banks:[]})});
  await yes(put('ali'));await no(put('ali'));await no(put('ali',{},'x'));await no(put('sara',{em:mail('ali')}));await no(put('sara',{to:'own',ask:'verify'}));await no(put('sara',{st:'done'}));await no(put('sara',{k:'zzz'}));await no(put('sara',{text:'x'.repeat(601)}));await no(put('sara',{tch:mail('nobody')}));await yes(put('sara',{k:'verify',to:'crd',tch:''}));
  const g=(u,i=id('ali'))=>getDoc(doc(db(u),'problems',i));for(const u of ['ali','tch','c1','c4'])await yes(g(u));for(const u of ['sara','tch2','far','dp'])await no(g(u));await yes(getDocs(query(collection(db('c1'),'problems'),where('did','==','w~ee'))));await yes(getDocs(query(collection(db('tch'),'problems'),where('tch','==',mail('tch')))));await yes(getDocs(query(collection(db('ali'),'problems'),where('em','==',mail('ali')))));await yes(getDocs(query(collection(as(own),'problems'),where('st','==','open'))));for(const u of ['tch2','ali','far'])await no(getDocs(collection(db(u),'problems')));
  const up=(u,o,i=id('ali'))=>updateDoc(doc(db(u),'problems',i),{upBy:mail(u),upName:u,upAt:now(),...o});await no(up('ali',{st:'done'}));await no(up('sara',{st:'done'}));await no(up('tch2',{st:'done'}));await no(up('tch',{text:'other'}));await no(up('tch',{to:'crd',upBy:mail('c1')}));
  await yes(up('tch',{to:'crd',done:['one'],note:'n'}));await yes(up('c1',{to:'own',ask:'verify',done:['one','two'],note:'approve'}));await no(up('c1',{to:'crd'}));await no(up('c1',{st:'done',note:'x'}));await no(up('tch',{to:'tch'}));
  await yes(updateDoc(doc(as(own),'problems',id('ali')),{st:'done',ans:'ok',upBy:own,upName:'d',upAt:now()}));await no(up('c1',{st:'open'}));await yes(deleteDoc(doc(db('ali'),'problems',id('ali'))));await no(deleteDoc(doc(db('sara'),'problems',id('sara','verify'))));await yes(put('ali'))});
test('what the developer sets on a page stays: its owner and the coordinator ask for a change',async()=>{
  const P=(u,o)=>updateDoc(doc(db(u),'profiles',u),o),O=(u,o)=>updateDoc(doc(as(own),'profiles',u),o),R=(u,o={},id=u)=>setDoc(doc(db(u),'fixReqs',id),{email:mail(u),name:u,want:{name:'علي حسن'},note:'',st:'new',at:now(),...o});
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();for(const u of ['c1','tch','plain'])await setDoc(doc(d,'profiles',u),{email:mail(u),name:u,role:u==='plain'?'sub':'tch',bio:'',handle:u});await setDoc(doc(d,'handles/ali'),{uid:'ali'});await setDoc(doc(d,'profiles/ali'),{...U,email:mail('ali'),name:'ali',role:'stu',bio:'',handle:'ali',stage:'الأولى'})});
  // the developer edits every role; nobody else edits another's page
  for(const u of ['ali','tch','c1','plain'])await yes(O(u,{name:u+' x',title:'مدرس',lock:['name','title']}));await no(updateDoc(doc(db('tch'),'profiles/ali'),{name:'z'}));await no(updateDoc(doc(db('c1'),'profiles/tch'),{name:'z'}));
  await no(O('ali',{lock:['role']}));await no(O('ali',{lock:'name'}));await no(O('ali',{email:'z@x.iq',lock:[]}));
  // the owner: the locked field stays, the lock stays, the rest is free
  await no(P('ali',{name:'mine'}));await no(P('ali',{title:deleteField()}));await no(P('ali',{lock:[]}));await no(P('ali',{lock:deleteField()}));await yes(P('ali',{stage:'الثانية',bio:'free'}));await yes(P('ali',{name:'ali x',bio:'same name'}));
  await no(setDoc(doc(db('sara'),'profiles/sara'),{email:mail('sara'),name:'s',role:'stu',bio:'',handle:'s',lock:['name']}));await no(deleteDoc(doc(db('ali'),'profiles/ali')));
  await no(acct('c1',{name:'by coordinator'}));await yes(acct('c1',{stage:'الثالثة'}));
  // a locked username cannot be given away
  await yes(O('ali',{lock:['name','handle']}));await no(deleteDoc(doc(db('ali'),'handles/ali')));await yes(setDoc(doc(as(own),'handles/newname'),{uid:'ali'}));await no(setDoc(doc(db('tch'),'handles/other'),{uid:'ali'}));
  // requests: one's own, for locked fields only, answered by the developer alone
  await no(R('ali',{want:{stage:'x'}}));await no(R('ali',{st:'ok'}));await no(R('ali',{},'sara'));await yes(R('ali'));await yes(R('ali',{note:'خطأ'}));await no(getDoc(doc(db('c1'),'fixReqs/ali')));await no(updateDoc(doc(db('ali'),'fixReqs/ali'),{st:'ok',ans:'',upAt:now()}));
  await yes(getDocs(query(collection(as(own),'fixReqs'),where('st','==','new'))));await yes(updateDoc(doc(as(own),'fixReqs/ali'),{st:'ok',ans:'',upAt:now()}));await yes(R('ali'));
  await yes(O('ali',{lock:[]}));await yes(P('ali',{name:'mine again'}))});
test('the section representative: one for a section, named by the coordinator, asks and changes nothing',async()=>{
  const RID='الأولى_أ_صباحي',P=D+'/reps/'+RID,rep=(u,o={})=>st(u,{em:mail('ali'),sid:'a',n:'ali',stage:'الأولى',section:'أ',shift:'صباحي',L:[{i:'a',n:'ali',a:1}],...o});
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();await setDoc(doc(d,'deputies',mail('dp')),{...U,did:'w~ee',name:'dp',by:mail('c1'),until:h(100)});await setDoc(doc(d,'teachers',mail('dp')),{banks:[]})});
  for(const u of ['ali','tch','far','dp'])await no(put(u,P,rep(u)));await no(put('c1',P,rep('c1',{em:mail('sara')})));await no(put('c1',P,rep('c1',{sid:'b'})));await no(put('c1',D+'/reps/x',rep('c1')));await no(setDoc(doc(db('c1'),P),rep('c1')));await no(put('c1',P,rep('c1',{extra:1})));await yes(put('c1',P,rep('c1')));await yes(put('dp',P,rep('dp')));
  await yes(getDoc(doc(db('ali'),P)));await yes(getDocs(query(collection(db('ali'),D,'reps'),where('em','==',mail('ali')))));for(const u of ['sara','tch','far'])await no(getDoc(doc(db(u),P)));await no(getDocs(collection(db('ali'),D,'reps')));await no(getDoc(doc(db('ali'),RA)));
  const Q=(u,o={},id='q1')=>setDoc(doc(db(u),D,'repReqs',id),{rid:RID,em:mail(u),byName:'ali',kind:'add',items:[{i:'',n:'x y'}],text:'',st:'new',at:now(),...o});
  await no(Q('sara'));await no(Q('ali',{rid:'الأولى_ب_صباحي'}));await no(Q('ali',{st:'ok'}));await no(Q('ali',{em:mail('sara')}));await no(Q('ali',{byName:'other'}));await no(Q('ali',{kind:'zz'}));await no(Q('ali',{items:Array(31).fill({n:'x'})}));await no(Q('ali',{text:'x'.repeat(501)}));await no(Q('ali',{reply:'x'}));await yes(Q('ali'));await yes(Q('ali',{kind:'miss'},'q2'));await yes(Q('ali',{},'q3'));
  await yes(getDocs(query(collection(db('ali'),D,'repReqs'),where('em','==',mail('ali')))));await no(getDocs(collection(db('ali'),D,'repReqs')));for(const u of ['sara','tch','far'])await no(getDoc(doc(db(u),D,'repReqs','q1')));await yes(getDocs(query(collection(db('c1'),D,'repReqs'),orderBy('at','desc'),limit(150))));
  const A=o=>({st:'ok',reply:'',doneAt:now(),...o});for(const u of ['ali','sara','tch','far'])await no(upd(u,D+'/repReqs/q1',A({by:mail(u)})));await no(upd('c1',D+'/repReqs/q1',A({by:mail('c1'),items:[]})));await yes(upd('c1',D+'/repReqs/q1',A({by:mail('c1')})));await no(upd('c1',D+'/repReqs/q1',A({by:mail('c1'),st:'no'})));await yes(upd('dp',D+'/repReqs/q2',A({by:mail('dp'),st:'no'})));
  await no(deleteDoc(doc(db('ali'),D,'repReqs','q1')));await no(deleteDoc(doc(db('sara'),D,'repReqs','q3')));await yes(deleteDoc(doc(db('ali'),D,'repReqs','q3')));
  await no(put('ali',RA,st('ali',{...ROLL,st:{a:s('ali',mail('ali')),b:s('b'),z:s('z')},mv:''})));await no(deleteDoc(doc(db('ali'),P)));await yes(deleteDoc(doc(db('c1'),P)));await no(Q('ali',{},'q4'))});
test('one representative: takes the activation codes of the section, and asks its teachers for online lectures',async()=>{
  const RID='الأولى_أ_صباحي',rep=(em,sid,n)=>({em:mail(em),sid,n,stage:'الأولى',section:'أ',shift:'صباحي',L:[]}),C=D+'/repCards/'+RID,G=u=>st(u,{L:{b:{n:'b',h:'b1',c:'ABCDEFGHJKLM'}}});
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();await setDoc(doc(d,RA),{...ROLL,st:{a:s('ali',mail('ali')),b:s('sara',mail('sara'))},mv:''});await setDoc(doc(d,D,'sent',RID),{to:[mail('tch')],names:[],ems:[]});await setDoc(doc(d,'teachers',mail('tch2')),{banks:[]});
    await setDoc(doc(d,'classes/k1'),{name:'A',ownerEmail:mail('tch'),stage:'الأولى',section:'أ',shift:'صباحي'});await setDoc(doc(d,'classes/k2'),{name:'B',ownerEmail:mail('tch'),stage:'الأولى',section:'ب',shift:'صباحي'});await setDoc(doc(d,'classes/k3'),{name:'C',ownerEmail:mail('tch2'),stage:'الأولى',section:'أ',shift:'صباحي'})});
  await no(put('c1',C,G('c1')));await yes(put('c1',D+'/reps/'+RID,st('c1',rep('ali','a','ali'))));await yes(put('c1',C,G('c1')));for(const u of ['ali','tch','far'])await no(put(u,C,G(u)));
  await yes(getDoc(doc(db('ali'),C)));for(const u of ['sara','tch','far'])await no(getDoc(doc(db(u),C)));await no(getDocs(collection(db('ali'),D,'repCards')));await yes(getDocs(collection(db('c1'),D,'repCards')));await yes(getDocs(collection(as(own),D,'repCards')));
  await yes(getDoc(doc(db('tch'),D,'reps',RID)));await no(getDoc(doc(db('tch2'),D,'reps',RID)));await yes(getDocs(query(collection(db('ali'),D,'reps'),where('em','==',mail('ali')))));
  const Q=(u,o={})=>setDoc(doc(collection(db(u),'liveReq')),{did:'w~ee',cid:'k1',clsName:'A',teacher:mail('tch'),by:mail(u),byName:u,kind:'ask',title:'t',when:0,meet:'',note:'',status:'pending',at:now(),...o});
  await yes(Q('ali'));await no(Q('sara'));await no(Q('ali',{cid:'k2'}));await no(Q('ali',{cid:'k3',teacher:mail('tch2')}));await no(Q('ali',{did:''}));await no(Q('ali',{did:'x~x'}));
  await yes(put('c1',D+'/reps/'+RID,st('c1',rep('sara','b','sara'))));await no(getDoc(doc(db('ali'),C)));await yes(getDoc(doc(db('sara'),C)));await no(Q('ali'));await yes(Q('sara'))});
test('the developer does whatever a coordinator does, a deputy named for the coordinator included',async()=>{
  const O=as(own),b=writeBatch(O),l=doc(O,D,'log','o1');b.set(l,{k:'rep',t:'x',by:own,byName:'d',at:now()});b.set(doc(O,D,'reps','الأولى_أ_صباحي'),{em:mail('ali'),sid:'a',n:'ali',stage:'الأولى',section:'أ',shift:'صباحي',L:[],by:own,at:now(),lg:'o1'});await yes(b.commit());
  await yes(setDoc(doc(O,'deputies',mail('tch')),{...U,did:'w~ee',name:'t',by:mail('c1'),until:h(100)}));await yes(getDocs(collection(db('tch'),D,'rolls')))});
test('a request to verify a student names the student, so the approval is not the sender\'s',async()=>{
  const B=(u,o={})=>({em:mail(u),name:'ali',role:'tch',did:'w~ee',k:'verify',text:'',diag:['ver'],tch:'',cls:'',to:'own',st:'open',ask:'verify',done:[],note:'',ans:'',by:mail(u),byName:u,at:now(),who:mail('ali'),...o}),put=(u,o={},i=mail(u)+'~verify~'+(o.who||mail('ali')))=>setDoc(doc(db(u),'problems',i),B(u,o));
  await yes(put('c1'));await no(put('c1'));await yes(put('c1',{who:mail('sara')}));await yes(put('tch'));await no(put('ali',{who:mail('sara')}));await no(put('c1',{who:mail('c1')}));await no(put('c1',{who:mail('zz'),to:'crd'}));await no(put('c1',{who:mail('zz')},mail('c1')+'~verify'));await no(updateDoc(doc(db('tch'),'problems',mail('c1')+'~verify~'+mail('ali')),{st:'done',ans:'',upBy:mail('tch'),upName:'t',upAt:now()}));await yes(updateDoc(doc(db('c1'),'problems',mail('c1')+'~verify~'+mail('ali')),{st:'done',ans:'',upBy:mail('c1'),upName:'c',upAt:now()}))});
test('the bell\'s questions: each asks only for what waits for them',async()=>{
  const Q=(u,...w)=>getDocs(query(collection(u===own?as(own):db(u),'problems'),where('st','==','open'),...w,limit(30)));await yes(Q(own,where('to','==','own')));await yes(Q('c1',where('did','==','w~ee')));await yes(Q('tch',where('tch','==',mail('tch'))));await no(Q('ali',where('to','==','own')));await no(Q('far',where('did','==','w~ee')));
  await yes(getDocs(query(collection(db('c1'),D,'repReqs'),where('st','==','new'),limit(30))));await no(getDocs(query(collection(db('ali'),D,'repReqs'),where('st','==','new'),limit(30))))});
test('changes to the timetable on one date: written by the coordinator or the deputy with a line in the register, read by the department',async()=>{
  const o={stage:'الأولى',section:'أ',shift:'صباحي',L:[{i:'a',k:'off',d:'2026-12-31',f:'08:30',e:'10:30',c:'x'}]},id='الأولى_أ_صباحي',W=(u,x=o,k=id)=>put(u,D+'/ttx/'+k,st(u,x));
  await yes(W('c1'));await no(W('tch'));await no(W('ali'));await no(W('far'));await no(W('c1',o,'other'));await no(W('c1',{...o,extra:1}));await no(W('c1',{...o,L:Array(81).fill(o.L[0])}));await no(setDoc(doc(db('c1'),D,'ttx',id),st('c1',o)));
  await yes(getDoc(doc(db('ali'),D,'ttx',id)));await yes(getDocs(collection(db('tch'),D,'ttx')));await no(getDoc(doc(db('plain'),D,'ttx',id)))});
// The page's own saving code (exam/crd-core.js, C.wb) on the real database and rules: read, merge, write in one transaction.
const W={document:{documentElement:{dataset:{}}},location:{origin:''}};W.window=W;new Function('window','document','location',readFileSync('exam/crd-core.js','utf8'))(W,W.document,W.location);const CW=W.CRD;   // in this realm: Firestore refuses objects of another
const WB=u=>{const d=db(u),b=CW.wb(d,d.doc(D)),l=d.collection(D+'/log').doc();b.set(l,{k:'roll',t:'x',by:mail(u),byName:u,at:now()});b.lg=l.id;b.d=d;return b},OPT=(u,b,o={})=>({ay:'2026-2027',stamp:v=>({...v,lg:b.lg,by:mail(u),at:now()}),sent:x=>({names:Object.values(x).map(q=>q.n),sids:Object.keys(x),lk:[],ems:[]}),rep:true,...o});
const row=(id,o)=>({id,stage:o.stage,section:o.section,shift:o.shift,ay:o.ay,st:o.st});
test('two coordinators save one list at the same moment: both changes stay, and the copies follow',async()=>{const X='الأولى_أ_صباحي',ST={a:s('ali',mail('ali')),b:s('b')};
  await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,D,'sent',X),{...ROLL,names:[],ems:[],to:[mail('tch')],cls:[]});await setDoc(doc(d,D,'reps',X),{em:mail('ali'),sid:'a',n:'ali',stage:ROLL.stage,section:ROLL.section,shift:ROLL.shift,L:[],by:mail('c1'),at:now(),lg:'x'})});
  const go=(u,sid,ch)=>{const b=WB(u),me={...ST,[sid]:{...ST[sid],...ch}};b.roll(row(X,{...ROLL,st:ST}),me,OPT(u,b));b.note(b.d.doc(D+'/people/'+mail('ali')),{name:'ali',by:mail(u),at:now()},'from '+u,Timestamp.now());return b.commit()};
  await yes(Promise.all([go('c1','a',{w:1}),go('c2','b',{no:'7'}),go('c4','b',{s:'post'})]));const g=async p=>(await getDoc(doc(db('c1'),p))).data(),r=await g(RA);
  assert.equal(r.st.a.w,1);assert.equal(r.st.b.no,'7');assert.equal(r.st.b.s,'post');assert.equal((await g(D+'/people/'+mail('ali'))).msg.length,3);assert.deepEqual((await g(D+'/sent/'+X)).to,[mail('tch')]);assert.equal((await g(D+'/reps/'+X)).L.length,1);
  await assert.rejects(go('c1','a',{w:5}),e=>e.stale===true);await no(go('far','a',{n:'x'}));await no(go('tch','a',{n:'x'}))});
test('a transfer, a new section and a guarded document pass the rules through the same code',async()=>{const d=db('c1'),read=async p=>(await getDoc(doc(d,p))).data(),A=row('الأولى_أ_صباحي',await read(RA)),B=row('الأولى_ب_صباحي',await read(RB));
  const b=WB('c1');b.set(b.d.doc(D+'/moves/z1'),st('c1',{sid:'a',n:'ali',from:A.id,to:B.id,kind:'sec',why:''}));b.roll(A,{b:A.st.b},OPT('c1',b,{mv:'z1',rep:false}));b.roll(B,{a:A.st.a},OPT('c1',b,{rep:false}));await yes(b.commit());assert.deepEqual(Object.keys((await read(RB)).st),['a']);
  const n=WB('c1');n.roll({id:'الأولى_ج_صباحي',...ROLL,section:'ج',st:{}},{q:s('q')},OPT('c1',n,{rep:false}));n.same(n.d.doc(D+'/tt/none'),null);n.same(n.d.doc(D+'/seats/none'),undefined);await yes(n.commit());
  const t=WB('c1');t.same(t.d.doc(D+'/tt/pub'),{lg:'old'});t.set(t.d.doc(D+'/tt/pub'),{});await assert.rejects(t.commit(),e=>e.stale===true)});
test('a problem is closed by whoever removes its cause, and never while the cause stands',async()=>{
  const P=(em,k,o={})=>({em:mail(em),name:em,role:'stu',did:'w~ee',k,text:'',diag:['ver'],tch:'',cls:'',to:'own',st:'open',ask:'',done:[],note:'',ans:'',by:mail(em),byName:em,at:now(),...o}),fin=(u,o={})=>({st:'done',ans:'ok',upBy:u===own?own:mail(u),upName:'x',upAt:now(),...o}),R=(u,id)=>doc(u===own?as(own):db(u),'problems',id);
  await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'problems/v1'),P('ali','verify'));await setDoc(doc(d,'problems/v2'),P('new','verify'));await setDoc(doc(d,'problems/v3'),P('tch','other',{role:'tch',who:mail('new'),ask:'verify'}));await setDoc(doc(d,'problems/u1'),P('new','mail',{ask:'unblock'}));await setDoc(doc(d,'blocked',mail('new')),{by:own});await setDoc(doc(d,'problems/n1'),P('sara','notice',{tch:mail('tch')}))});
  await no(updateDoc(R('c1','v2'),fin('c1')));await no(updateDoc(R('c1','v3'),fin('c1')));await no(updateDoc(R('c1','u1'),fin('c1')));
  await no(updateDoc(R('far','v1'),fin('far')));await no(updateDoc(R('sara','v1'),fin('sara')));await no(updateDoc(R('c1','v1'),fin('c1',{upBy:mail('c2')})));await no(updateDoc(R('c1','v1'),fin('c1',{to:'crd'})));
  await yes(updateDoc(R('c1','v1'),fin('c1')));await no(updateDoc(R('c1','v1'),fin('c1')));await yes(updateDoc(R('tch','n1'),fin('tch')));
  await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'approved',mail('new')),{name:'n'});await deleteDoc(doc(d,'blocked',mail('new')))});await yes(updateDoc(R('new','v2'),fin('new')));await yes(updateDoc(R('c1','v3'),fin('c1')));await yes(updateDoc(R('c1','u1'),fin('c1')))});
test('announcements say whose word they are; only known sources',async()=>{const a={title:'t',text:'x',to:'all',stage:'',section:'',shift:'',url:'',byName:'c'};for(const src of ['dept','dean','univ'])await yes(setDoc(doc(db('c1'),D,'ann','s'+src),st('c1',{...a,src})));await no(setDoc(doc(db('c1'),D,'ann','sx'),st('c1',{...a,src:'x'})));await no(setDoc(doc(db('tch'),D,'ann','sy'),st('tch',{...a,src:'dean'})))});
test('a request for the whole section is read by its students and its teachers, a private one by the coordinator',async()=>{const X='الأولى_أ_صباحي';
  await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,D,'people',mail('ali')),{name:'ali',...ROLL});await setDoc(doc(d,D,'people',mail('sara')),{name:'sara',...ROLL,section:'ب'});await setDoc(doc(d,D,'sent',X),{...ROLL,names:[],ems:[],to:[mail('tch')],cls:[]});await setDoc(doc(d,D,'reps',X),{em:mail('ali'),sid:'a',n:'ali',...ROLL,L:[]});
    await setDoc(doc(d,D,'repReqs/q1'),{rid:X,em:mail('zz'),byName:'z',kind:'sec',items:[],text:'x',st:'new',at:now()});await setDoc(doc(d,D,'repReqs/q2'),{rid:X,em:mail('zz'),byName:'z',kind:'other',items:[],text:'x',st:'new',at:now()})});
  const Q=u=>getDocs(query(collection(db(u),D,'repReqs'),where('rid','==',X),where('kind','==','sec')));await yes(Q('ali'));await yes(Q('tch'));await yes(Q('c1'));await no(Q('sara'));await no(Q('far'));await no(getDoc(doc(db('ali'),D,'repReqs/q2')));await no(getDoc(doc(db('tch'),D,'repReqs/q2')));
  await yes(setDoc(doc(db('ali'),D,'repReqs/q3'),{rid:X,em:mail('ali'),byName:'ali',kind:'sec',items:[],text:'x',st:'new',at:now()}));await no(setDoc(doc(db('sara'),D,'repReqs/q4'),{rid:X,em:mail('sara'),byName:'sara',kind:'sec',items:[],text:'x',st:'new',at:now()}))});
test('the section\'s board: its teacher writes, its accepted students read',async()=>{
  await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'classes/k1'),{name:'k',ownerEmail:mail('tch')});await setDoc(doc(d,'classes/k1/members/ali'),{uid:'ali',email:mail('ali'),status:'approved'});await setDoc(doc(d,'classes/k1/members/sara'),{uid:'sara',email:mail('sara'),status:'pending'})});
  const b=(u,i,o={})=>setDoc(doc(db(u),'classes/k1/board',i),{title:'t',text:'x',pin:false,by:mail(u),byName:u,at:now(),...o}),r=u=>getDocs(collection(db(u),'classes/k1/board'));await yes(b('tch','1'));await no(b('ali','2'));await no(b('c1','3'));await no(b('tch','4',{by:mail('ali')}));await no(b('tch','5',{title:''}));await no(b('tch','6',{html:'x'}));
  await yes(r('tch'));await yes(r('ali'));await no(r('sara'));await no(r('c1'));await yes(updateDoc(doc(db('tch'),'classes/k1/board/1'),{pin:true}));await no(updateDoc(doc(db('tch'),'classes/k1/board/1'),{title:'z'}));await no(updateDoc(doc(db('ali'),'classes/k1/board/1'),{pin:false}));await yes(deleteDoc(doc(db('tch'),'classes/k1/board/1')))});
test('the official list decides a linked student\'s section: neither the page nor the join code gets around it',async()=>{
  const DD='depts/واسط~الهندسه-الكهربائيه',C=(id,sec,x={})=>env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'classes',id),{name:id,ownerEmail:mail('tch'),code:id,stage:'الأولى',section:sec,shift:'صباحي',...x}));
  await C('ka','أ');await C('kb','ب');await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'teachers',mail('tch')),{banks:[],inst:'جامعة واسط',dept:'قسم الهندسة الكهربائية'});
    for(const k of ['أ','ب'])await setDoc(doc(d,DD,'rolls','الأولى_'+k+'_صباحي'),{stage:'الأولى',section:k,shift:'صباحي',st:{}});
    await setDoc(doc(d,DD,'people',mail('ali')),{name:'ali',stage:'الأولى',section:'أ',shift:'صباحي'});
    for(const u of ['ali','sara'])await setDoc(doc(d,'profiles',u),{email:mail(u),name:u,role:'stu',bio:'',handle:u,...U,stage:'الأولى',section:'أ',shift:'صباحي'})});
  const pr=(u,o)=>updateDoc(doc(db(u),'profiles',u),o),join=(u,k,st='approved')=>setDoc(doc(db(u),'classes',k,'members',u),{uid:u,email:mail(u),name:u,at:now(),status:st,...(st==='approved'?{auto:true}:{})});
  await no(pr('ali',{section:'ب'}));await no(pr('ali',{stage:'الثانية'}));await no(pr('ali',{shift:'مسائي'}));await no(pr('ali',{dept:'قسم آخر'}));await no(pr('ali',{univ:'',section:'ب'}));await no(pr('ali',{section:deleteField()}));
  await yes(pr('ali',{bio:'mine',lastSeen:now()}));await yes(pr('ali',{dept:'الهندسه الكهربائيه'}));await yes(pr('sara',{section:'ب'}));   // spelling is free; sara is on no list yet
  // a page that names section B by an older slip: still not in B at once, and it may be put right
  await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'profiles/ali'),{section:'ب'}));await no(join('ali','kb'));await yes(pr('ali',{section:'أ'}));await yes(join('ali','ka'));
  // not tied to the list of a section that has one: asks, and the teacher answers
  await no(join('sara','kb'));await yes(join('sara','kb','pending'));
  // a section with no official list: as before
  await C('kd','د');await yes(pr('sara',{section:'د'}));await yes(join('sara','kd'));
  // taken off the lists (the year emptied): the page is their own again
  await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),DD,'people',mail('ali')),{stage:'',section:'',shift:''}));await yes(pr('ali',{section:'ج'}))});
test('a teacher asks to change a lecture; the coordinator answers once',async()=>{
  const rid='الأولى_أ_صباحي',x={i:'a',k:'move',d:'2026-12-31',f:'08:30',e:'10:30',c:'x',t:'t',te:mail('tch'),h:'1',kd:'',w:'y',to:{d:'2027-01-03',f:'08:30',e:'10:30',h:'1'}},R=(u,o={},id='q1')=>setDoc(doc(db(u),D,'ttReqs',id),{em:mail(u),n:'t',rid,x,st:'new',at:now(),...o}),A=(u,o={},id='q1')=>upd(u,D+'/ttReqs/'+id,{st:'ok',reply:'',by:mail(u),doneAt:now(),...o});
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),D,'tt',rid),{stage:'الأولى',section:'أ',shift:'صباحي',ay:'y',cells:[],pub:true}));
  await yes(R('tch'));await no(R('ali',{},'q2'));await no(R('tch',{em:mail('c1')},'q3'));await no(R('tch',{st:'ok'},'q3'));await no(R('tch',{rid:'none'},'q3'));await no(R('tch',{x:{...x,k:'sub'}},'q3'));
  await yes(getDocs(query(collection(db('tch'),D,'ttReqs'),where('em','==',mail('tch')))));await no(getDoc(doc(db('ali'),D,'ttReqs/q1')));await yes(getDocs(query(collection(db('c1'),D,'ttReqs'),where('st','==','new'))));
  await no(A('tch'));await no(A('far'));await no(updateDoc(doc(db('c1'),D,'ttReqs/q1'),{st:'ok',reply:'',by:mail('c1'),doneAt:now()}));await no(A('c1',{x:{}}));await yes(A('c1'));await no(A('c1',{st:'no'}));await no(deleteDoc(doc(db('tch'),D,'ttReqs/q1')));
  await yes(R('tch',{},'q4'));await yes(deleteDoc(doc(db('tch'),D,'ttReqs/q4')))});
test('booking a hall: the teacher asks, the coordinator answers and keeps the month list',async()=>{
  const d='2027-01-10',R=(u,o={},id='b1')=>setDoc(doc(db(u),D,'bookReqs',id),{em:mail(u),n:'t',p:'2',d,f:'08:30',e:'10:30',w:'x',rid:'',kind:'free',note:'',st:'new',at:now(),...o});
  const A=(u,o={},id='b1')=>upd(u,D+'/bookReqs/'+id,{st:'ok',reply:'',got:{p:'2',d,f:'08:30',e:'10:30'},by:mail(u),doneAt:now(),...o});
  const M=(u,o={},id='2027-01')=>{const x=db(u),b=writeBatch(x),l=doc(collection(x,D,'log'));b.set(l,{k:'book',t:'t',by:mail(u),byName:'n',at:now()});b.set(doc(x,D,'booked',id),{L:[{i:'b1',p:'2'}],by:mail(u),at:now(),lg:l.id,...o});return b.commit()};
  await yes(R('tch'));await no(R('ali',{},'b2'));await no(R('tch',{em:mail('c1')},'b3'));await no(R('tch',{st:'ok'},'b3'));await no(R('tch',{f:'11:30'},'b3'));await no(R('tch',{d:'soon'},'b3'));await no(R('tch',{p:''},'b3'));await no(R('tch',{x:1},'b3'));await no(R('tch',{note:'n'.repeat(301)},'b3'));
  await no(getDoc(doc(db('ali'),D,'bookReqs/b1')));await yes(getDocs(query(collection(db('c1'),D,'bookReqs'),where('st','in',['new','drop']))));await yes(getDocs(query(collection(db('tch'),D,'bookReqs'),where('em','==',mail('tch')))));
  await no(A('tch'));await no(A('far'));await no(A('c1',{p:'9'}));await no(updateDoc(doc(db('tch'),D,'bookReqs/b1'),{st:'drop'}));await yes(A('c1'));await no(A('c1',{st:'no'}));await no(deleteDoc(doc(db('tch'),D,'bookReqs/b1')));
  await no(updateDoc(doc(db('tch'),D,'bookReqs/b1'),{st:'drop',p:'3'}));await yes(updateDoc(doc(db('tch'),D,'bookReqs/b1'),{st:'drop'}));await yes(A('c1',{st:'off'}));await yes(R('tch',{},'b4'));await yes(deleteDoc(doc(db('tch'),D,'bookReqs/b4')));
  await no(M('tch'));await no(M('far'));await no(M('c1',{lg:'none'}));await no(M('c1',{},'x'));await yes(M('c1'));await yes(getDocs(collection(db('tch'),D,'booked')));await no(getDocs(collection(db('ali'),D,'booked')))});
test('a teacher\'s yearly evaluation: prepared by the coordinator, approved or returned by the head alone',async()=>{
  await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();await setDoc(doc(d,'heads',mail('hd')),{did:'w~ee'});await setDoc(doc(d,'heads',mail('hx')),{did:'x~x'});await setDoc(doc(d,'teachers',mail('hd')),{banks:[]});await setDoc(doc(d,'deputies',mail('dq')),{...U,did:'w~ee',by:mail('c4'),until:h(48)})});
  const A='2026-2027',M='20,0,9,10,20,60,25,15,30,20,15,15,20',I=D+'/evals/'+A+'_'+mail('tch'),V=(u,o={})=>st(u,{ay:A,te:mail('tch'),n:'t',m:M,ev:[],note:'',st:'sent',byName:u,...o}),H=(u,o)=>updateDoc(doc(db(u),I),{why:'',hBy:mail(u),hN:u,hAt:now(),...o});
  const L=(d,...w)=>getDocs(query(collection(d,D,'evals'),where('ay','==',A),...w)),SEEN=where('st','in',['sent','back','done']);
  for(const u of ['tch','hd','dq','far','ali'])await no(put(u,I,V(u)));await no(setDoc(doc(db('c1'),I),V('c1')));
  for(const o of [{m:M.replace('20','21')},{m:M.replace('20','-1')},{m:M+',1'},{m:M.replace('60','61')},{m:M.replace('25','26')},{m:M.replace('30','31')},{m:M.replace('15','16')},{m:'5,,,,,,,,,,,,'},{m:{t1:5}},{st:'done'},{te:''},{hBy:'x'},{note:'x'.repeat(1001)}])await no(put('c1',I,V('c1',o)));
  await no(put('c1',D+'/evals/'+A+'_'+mail('c1'),V('c1',{te:mail('c1')})));await no(put('c1',D+'/evals/'+A+'_'+mail('c2'),V('c1',{te:mail('c2')})));await no(put('c1',D+'/evals/'+A+'_'+mail('hd'),V('c1',{te:mail('hd')})));
  await yes(put('c1',I,V('c1',{st:'draft',m:'5,,,,,,,,,,,,'})));await yes(getDoc(doc(db('c1'),D+'/evals/none')));await yes(L(db('c2')));await yes(L(as(own)));await no(getDoc(doc(db('hd'),I)));await no(L(db('hd')));const e0=await L(db('hd'),SEEN);assert.equal(e0.size,0);await no(H('hd',{st:'done'}));
  await yes(put('c1',I,V('c1')));assert.equal((await L(db('hd'),SEEN)).size,1);await yes(getDocs(query(collection(db('hd'),D,'evals'),where('st','==','sent'))));await yes(getDocs(query(collection(db('c1'),D,'evals'),where('st','==','back'))));
  for(const u of ['tch','ali','dq','hx','far'])await no(getDoc(doc(db(u),I)));for(const u of ['c1','tch','hx'])await no(H(u,{st:'done'}));
  await no(H('hd',{st:'back'}));await no(H('hd',{st:'done',m:M.replace('9','8')}));await yes(H('hd',{st:'back',why:'x'}));await yes(put('c1',I,V('c1')));await yes(H('hd',{st:'done'}));await no(put('c1',I,V('c1')));await no(deleteDoc(doc(db('c1'),I)));await yes(H('hd',{st:'back',why:'x'}));
  const N=D+'/evals/'+A+'_n-salim-ali';await yes(put('c1',N,V('c1',{te:'',st:'draft'})));await no(put('c1',N,V('c1')));await yes(put('c2',N,V('c2',{te:''})));await yes(put('c1',N,V('c1',{te:'',st:'draft'})));await yes(deleteDoc(doc(db('c1'),N)))});
