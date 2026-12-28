// The department coordinator (المقرر) on the real rules: what each level opens, and what stays closed.
import {readFileSync} from 'node:fs';
import {test,before,beforeEach,after} from 'node:test';
import {initializeTestEnvironment,assertSucceeds as yes,assertFails as no} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,deleteField,writeBatch,serverTimestamp as now,Timestamp,collection,query,where,getDocs,orderBy,limit} from 'firebase/firestore';
let env; const mail=u=>u+'@example.test',own='mhmdhmazahkut@gmail.com';
const as=e=>env.authenticatedContext(e.split('@')[0],{email:e,email_verified:true,firebase:{sign_in_provider:'password'}}).firestore(),db=u=>as(mail(u));
const U={univ:'جامعة واسط',college:'كلية الهندسة',dept:'قسم الهندسة الكهربائية'},D='depts/w~ee',ROLL={stage:'الأولى',section:'أ',shift:'صباحي',ay:'2026-2027'},RA=D+'/rolls/الأولى_أ_صباحي',RB=D+'/rolls/الأولى_ب_صباحي',RE=D+'/rolls/الأولى_أ_مسائي';
const s=(n,e='')=>({n,e,no:'',s:'on',w:0}),st=(u,o)=>({...o,by:mail(u),at:now()}),h=n=>Timestamp.fromMillis(Date.now()+n*36e5);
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
  await no(setDoc(doc(db('c1'),RA),st('c1',{...ROLL,st:{a:s('ali'),b:s('b')},mv:''})));await yes(put('c1',RA,st('c1',{...ROLL,st:{a:s('ali'),c:s('c')},mv:''})));await yes(put('c4',RA,st('c4',{...ROLL,st:{a:s('ali')},mv:''})))});
const move=(u,to,R,kind,keep={b:s('b')},got={a:s('ali')})=>{const d=db(u),b=writeBatch(d),m='m'+Math.random().toString(36).slice(2);const L=lg(b,d,u);b.set(doc(d,D,'moves',m),st(u,{sid:'a',n:'ali',from:'الأولى_أ_صباحي',to,kind,why:''}));b.set(doc(d,RA),st(u,{...ROLL,st:keep,mv:m,lg:L}));if(R)b.set(doc(d,D,'rolls',to),st(u,{...ROLL,...R,st:got,mv:'',lg:L}));return b.commit()};
test('transfers: between sections from level 2, morning to evening from level 3, and the name must arrive',async()=>{
  await no(move('far','الأولى_ب_صباحي',{section:'ب'},'sec'));await no(move('tch','الأولى_ب_صباحي',{section:'ب'},'sec'));
  await yes(move('c1','الأولى_ب_صباحي',{section:'ب'},'sec'))});
test('morning to evening, by a coordinator of any level',async()=>{await yes(move('c1','الأولى_أ_مسائي',{shift:'مسائي'},'shift'))});
test('timetables: published ones for verified people, drafts for the coordinator',async()=>{
  await yes(getDocs(query(collection(db('ali'),D,'tt'),where('pub','==',true))));await yes(getDocs(query(collection(db('tch'),D,'tt'),where('pub','==',true))));await no(getDoc(doc(db('ali'),D,'tt','draft')));await no(getDocs(collection(db('ali'),D,'tt')));await yes(getDocs(collection(db('c1'),D,'tt')));
  await yes(put('c1',D+'/tt/n',st('c1',{...ROLL,cells:[],pub:true})));await no(put('tch',D+'/tt/n',st('tch',{...ROLL,cells:[],pub:true})));
  const x={title:'t',type:'m1',ay:'y',rows:[],pub:true};await yes(put('tch',D+'/exams/x',st('tch',x)));await yes(put('c1',D+'/exams/x',st('c1',x)));await yes(put('c2',D+'/exams/x',st('c2',x)))});
test('a person sees only their own record; seats need level 2 and results level 4',async()=>{
  const P=u=>doc(db(u),D,'people',mail('ali'));await yes(getDoc(P('ali')));await no(getDoc(P('sara')));await no(getDoc(P('tch')));await no(getDoc(doc(db('ali'),D,'seats','x')));
  const w=(u,o)=>setDoc(P(u),st(u,o),{merge:true});await yes(w('c1',{msg:[{t:'x'}]}));await yes(w('c1',{seats:{x:{s:1}}}));await yes(w('c2',{seats:{x:{s:1}}}));await yes(w('c1',{res:{y:{r:'z'}}}));await no(w('far',{res:{y:{r:'z'}}}));await yes(w('c4',{res:{y:{r:'z'}}}));await no(w('ali',{res:{y:{r:'z'}}}));await yes(w('c1',{msg:[]}));
  for(const u of ['tch','far','ali'])await no(getDocs(collection(db(u),D,'results')));await yes(getDocs(collection(db('c1'),D,'results')));await yes(getDocs(collection(db('c3'),D,'results')))});
const C=(u,k,o={})=>({uid:u,em:mail(u),n:u,stage:'',section:'',shift:'',kind:k,text:'x',status:'new',at:now(),...o});
test('requests: sent by the student as themself, granted within the level, reason hidden from teachers',async()=>{
  const c=(u,id)=>doc(db(u),D,'cases',id);await yes(setDoc(c('ali','1'),C('ali','sick',{from:h(0),to:h(48)})));await yes(setDoc(c('ali','2'),C('ali','sick',{from:h(0),to:h(240)})));await yes(setDoc(c('ali','3'),C('ali','hour',{from:h(0),to:h(3)})));
  await no(setDoc(c('ali','4'),C('sara','prob')));await no(setDoc(c('ali','5'),C('ali','prob',{status:'ok'})));await yes(getDocs(query(collection(db('ali'),D,'cases'),where('em','==',mail('ali')))));await no(getDocs(query(collection(db('sara'),D,'cases'),where('em','==',mail('ali')))));await no(getDoc(c('tch','1')));await yes(getDocs(query(collection(db('c1'),D,'cases'),orderBy('at','desc'),limit(150))));
  const ok=(u,id)=>upd(u,D+'/cases/'+id,{status:'ok',reply:'',by:mail(u),doneAt:now()});await no(ok('ali','1'));await no(ok('far','1'));await yes(ok('c1','1'));await yes(ok('c1','3'));await yes(ok('c1','2'));
  const f=h(0),t=h(48),d=db('c2'),b=writeBatch(d);b.set(doc(d,D,'cases','9'),{...C('ali','sick',{from:f,to:t}),uid:'',status:'ok',reply:'',by:mail('c2'),doneAt:now(),lg:lg(b,d,'c2')});b.set(doc(d,D,'excused','9'),st('c2',{n:'ali',em:'',stage:'',section:'',shift:'',from:f,to:t}));await yes(b.commit());
  await yes(getDocs(query(collection(db('tch'),D,'excused'),where('to','>=',h(-24)))));await no(getDocs(collection(db('ali'),D,'excused')));await no(setDoc(doc(db('far'),D,'excused','1'),st('far',{n:'ali',from:f,to:t})))});
test('teachers: proposed at level 1, added at level 3 with no banks, in the same department',async()=>{
  const em=mail('nt'),T={name:'New T',title:'م.م',inst:U.univ,college:U.college,dept:U.dept,examSubj:''},add=(u,o={})=>{const d=db(u),b=writeBatch(d);b.set(doc(d,'teachers',em),{...T,banks:[],by:mail(u),via:'crd',at:now(),...o});b.set(doc(d,'teacherDir',em),T);return b.commit()};
  await yes(setDoc(doc(db('c1'),'crdProps',em),{...T,by:mail('c1'),byName:'c1',status:'pending',at:now()}));await yes(getDocs(query(collection(db('c1'),'crdProps'),where('by','==',mail('c1')))));
  await no(add('c1',{banks:['fund-v1']}));await no(add('c3',{dept:'x'}));await no(add('tch'));await yes(add('c1'));await no(deleteDoc(doc(db('c4'),'teachers',em)));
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
  await yes(M('tch'));await yes(M('tch'));await no(M('c4'));await no(M('hod'));await no(getDoc(doc(db('ali'),D,'marks','k')));await no(getDoc(doc(db('far'),D,'marks','k')));await yes(getDocs(collection(db('c1'),D,'marks')));await no(updateDoc(doc(db('c3'),D,'marks','k'),{rows:{}}));await yes(updateDoc(doc(db('c3'),D,'marks','k'),{st:'lock'}));await no(M('tch'));
  await yes(A('tch'));await no(A('c4'));await no(A('ali'));await yes(getDocs(collection(db('c1'),D,'abs')));await yes(getDocs(collection(db('hod'),D,'abs')));await no(getDoc(doc(db('ali'),D,'abs','k')))});
test('objections: to one\'s own released result, in time, decided from level 3',async()=>{const set=n=>env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),D,'people',mail('ali')),{name:'ali',res:{y:{r:'z',until:h(n)}}})),ask=(u,id,o={})=>setDoc(doc(db(u),D,'cases',id),C(u,'appeal',{ay:'y',c:'رياضيات',...o}));
  await no(ask('sara','a0'));await set(-1);await no(ask('ali','a1'));await set(24);await yes(ask('ali','a1'));await no(ask('ali','a2',{ay:'other'}));const ok=u=>upd(u,D+'/cases/a1',{status:'ok',reply:'',by:mail(u),doneAt:now()});await no(ok('far'));await yes(ok('c1'))});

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
  for(const u of ['com','c1','c2','c3','c4','tch'])await yes(getDoc(sa(u)));for(const u of ['com2','far','hod','dp','tch2','ali'])await no(getDoc(sa(u)));await yes(getDocs(collection(db('com'),D,'saai')));await yes(getDocs(query(collection(db('tch'),D,'saai'),where('te','==',mail('tch')))));await no(getDocs(collection(db('tch'),D,'saai')));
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
  await yes(take('newbie',K(1)));await no(take('late',K(1)));await no(take('newbie',K(2)));await no(updateDoc(doc(db('tch'),'claims',K(2)),{st:'used',em:mail('tch'),usedAt:now()}));await yes(updateDoc(doc(db('ali'),'claims',K(2)),{st:'used',em:mail('ali'),usedAt:now()}));
  await no(updateDoc(doc(db('newbie'),'claims',K(1)),{st:'new'}));await no(updateDoc(doc(db('far'),'claims',K(1)),{st:'done'}));await yes(updateDoc(doc(db('c1'),'claims',K(1)),{st:'done'}));await no(deleteDoc(doc(db('c1'),'claims',K(1))));await no(deleteDoc(doc(db('ali'),'claims',K(3))));await yes(deleteDoc(doc(db('c1'),'claims',K(3))));
  await env.withSecurityRulesDisabled(x=>updateDoc(doc(x.firestore(),'claims',K(4)),{until:h(-1)}));await no(take('late',K(4)))});
test('people without a page: only the developer writes them, only the department\'s coordinator reads them',async()=>{const p='accs/list',v={L:[{n:'x',e:'x@x.y'}],at:now()};
  await yes(setDoc(doc(as(own),D,p),v));for(const u of ['c1','c4'])await yes(getDoc(doc(db(u),D,p)));for(const u of ['far','tch','ali'])await no(getDoc(doc(db(u),D,p)));for(const u of ['c1','c4','tch'])await no(setDoc(doc(db(u),D,p),v))});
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
  await yes(up('tch',{to:'crd',done:['one'],note:'n'}));await yes(up('c1',{to:'own',ask:'verify',done:['one','two'],note:'approve'}));await no(up('c1',{st:'done'}));await no(up('tch',{to:'tch'}));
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
test('one post, every permission; the deputy keeps the everyday work only',async()=>{await post();
  await no(getDocs(collection(db('dp'),D,'results')));await no(getDocs(collection(db('dp'),D,'marks')));await no(put('dp',D+'/exams/d',st('dp',{title:'t',type:'m1',ay:'y',rows:[],pub:true})));await no(move('dp','الأولى_ب_صباحي',{section:'ب'},'sec'));
  await no(put('dp',RA,st('dp',{...ROLL,st:{a:s('ali')},mv:''})));await yes(put('dp',RA,st('dp',{...ROLL,st:{a:s('ali'),b:s('b'),d:s('d')},mv:''})));await no(updateDoc(doc(db('c1'),'coordinators',mail('c1')),{did:'x~x'}))});
