// Search across all the library's books. The index is in mohammedkk/books (/books/search/, made by scripts/library_index.py):
// which words are on which page, never the text. Only the small files of the typed words are fetched; the words are not sent or recorded.
(()=>{"use strict";
const box=document.getElementById("lx");if(!box)return;
const $=id=>document.getElementById(id),L=(a,e)=>document.documentElement.dataset.lang==="en"?e:a,V=box.dataset.v,R="/books/search/";
const A="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",NUM=new Map([...A].map((c,i)=>[c,i]));
// Arabic terms of the department's courses, and the English words the books use
const TERMS=`محولة|محولات=transformer;محرك حثي|محرك حثي ثلاثي الطور=induction motor;محرك|محركات=motor;مولد|مولدات=generator;مولد تزامني=synchronous generator;محرك تزامني=synchronous motor;ماكنة تزامنية=synchronous machine;محرك تيار مستمر=dc motor;محرك خطوي=stepper motor;المكائن الكهربائية=electrical machines;العضو الدوار=rotor;العضو الثابت=stator;الانزلاق=slip;العزم=torque;الملف|ملف=coil;ملفات=winding;المجال المغناطيسي=magnetic field;الفيض المغناطيسي=magnetic flux;الدائرة المغناطيسية=magnetic circuit;التخلف المغناطيسي=hysteresis;التيارات الدوامة=eddy current;المجال الكهربائي=electric field;الجهد الكهربائي=electric potential;قانون كاوس=gauss law;قانون امبير=ampere law;قانون فاراداي=faraday law;قانون كولوم=coulomb law;معادلات ماكسويل=maxwell equations;العازل|عازل=dielectric;موجة مستوية=plane wave;خط النقل|خطوط النقل=transmission line;الهوائي|هوائي|هوائيات=antenna;دليل الموجة=waveguide;مخطط سميث=smith chart;
التيار الكهربائي|التيار|تيار=current;الجهد|الفولتية|فولتية=voltage;المقاومة|مقاومة=resistor;المقاومية=resistivity;المتسعة|متسعة|مكثف=capacitor;المحاثة|محاثة=inductor;السعة=capacitance;الممانعة|ممانعة=impedance;المسامحة=admittance;قانون اوم=ohm law;قانون كيرشوف|قوانين كيرشوف=kirchhoff law;نظرية ثفنن=thevenin;نظرية نورتن=norton;التراكب|نظرية التراكب=superposition;تحليل العقد=node analysis;تحليل الحلقات=mesh analysis;الرنين|رنين=resonance;القدرة|قدرة=power;معامل القدرة=power factor;القدرة الفعالة=real power;القدرة غير الفعالة=reactive power;التيار المتناوب=alternating current;التيار المستمر=direct current;ثلاثي الطور|ثلاثي الاطوار=three phase;الطور=phase;الطوري|المتجه الطوري=phasor;التردد|تردد=frequency;دائرة التوالي=series circuit;دائرة التوازي=parallel circuit;الاستجابة العابرة=transient response;
شبه موصل|اشباه الموصلات=semiconductor;الثنائي|ثنائي|دايود=diode;زينر|ثنائي زينر=zener;الترانزستور|ترانزستور=transistor;ترانزستور ثنائي القطبية=bipolar transistor;موسفت=mosfet;المضخم|مضخم|مكبر=amplifier;مضخم العمليات|مكبر العمليات=operational amplifier;التغذية الراجعة|التغذية العكسية=feedback;المذبذب|مذبذب=oscillator;المقوم|مقوم|التقويم=rectifier;المرشح|مرشح|فلتر=filter;منظم الجهد=voltage regulator;الانحياز=bias;الكسب=gain;ثايرستور=thyristor;الكترونيات القدرة=power electronics;عاكس|انفرتر=inverter;محول تقطيع|مقطع=converter;تعديل عرض النبضة=pulse width modulation;المقارن=comparator;مصدر التغذية=power supply;
البوابات المنطقية|بوابة منطقية=logic gate;الجبر البولياني|الجبر المنطقي=boolean algebra;مخطط كارنوف=karnaugh map;قلاب|القلابات=flip flop;العداد|عداد=counter;المسجل|مسجل=register;الجامع|جامع=adder;المفكك|مفكك الشفرة=decoder;المرمز=encoder;الناخب|ناخب=multiplexer;الات الحالة=state machine;النظام الثنائي=binary;المعالج الدقيق=microprocessor;المتحكم الدقيق|المسيطر الدقيق=microcontroller;المعالج=processor;الذاكرة|ذاكرة=memory;الذاكرة المخبئية=cache;خط الانابيب=pipeline;المقاطعة|المقاطعات=interrupt;المسيطر المنطقي المبرمج=programmable logic controller;الانظمة المدمجة=embedded system;
انظمة السيطرة|نظام السيطرة|السيطرة|التحكم=control system;دالة التحويل|دالة النقل=transfer function;الاستقرارية|الاستقرار=stability;مخطط بود=bode plot;مخطط نايكوست=nyquist;المحل الهندسي للجذور=root locus;فضاء الحالة=state space;المتحكم التناسبي التكاملي التفاضلي=pid controller;معيار راوث=routh;الحالة المستقرة=steady state;الاقطاب=pole;الحلقة المغلقة=closed loop;الحلقة المفتوحة=open loop;المراقب=observer;
الاشارات والانظمة=signals systems;الالتفاف=convolution;تحويل لابلاس=laplace transform;تحويل فورير=fourier transform;متسلسلة فورير=fourier series;تحويل زد=z transform;اخذ العينات|العينات=sampling;التكميم=quantization;معالجة الاشارة الرقمية|معالجة الاشارات الرقمية=digital signal processing;الضوضاء|ضوضاء=noise;التضمين|تضمين|تعديل=modulation;تضمين السعة=amplitude modulation;تضمين التردد=frequency modulation;ازالة التضمين=demodulation;عرض الحزمة|عرض النطاق=bandwidth;الاتصالات الرقمية=digital communication;الترميز=coding;القناة=channel;المستقبل=receiver;المرسل=transmitter;الرادار=radar;الالياف البصرية=optical fiber;شبكات الحاسوب=computer network;البروتوكول=protocol;
منظومات القدرة|انظمة القدرة=power system;سريان الحمل|تدفق الحمل=load flow;العطل|الاعطال=fault;دائرة القصر|القصر=short circuit;المركبات المتناظرة=symmetrical components;الوقاية|الحماية=protection;المرحل|مرحل=relay;قاطع الدورة|القاطع=circuit breaker;الفيوز|المنصهر=fuse;التاريض=grounding;النقل والتوزيع=transmission distribution;محطة توليد=power plant;الطاقة الشمسية|الخلايا الشمسية=solar cell;طاقة الرياح=wind turbine;الطاقة المتجددة=renewable energy;البطارية|بطارية=battery;التوافقيات=harmonics;الشبكة الكهربائية=power grid;
المعادلات التفاضلية=differential equation;التكامل=integral;التفاضل|المشتقة=derivative;المصفوفة|المصفوفات=matrix;المتجهات=vector;القيم الذاتية=eigenvalue;المحددات=determinant;الاعداد المركبة=complex number;الاحتمالية|الاحتمالات=probability;التحليل العددي|الطرق العددية=numerical methods;النهايات=limit;المتسلسلات=series;
القياسات|القياس=measurement;راسم الاشارة|الاوسلوسكوب=oscilloscope;الاميتر=ammeter;الفولتميتر=voltmeter;الحساسات|الحساس|متحسس=sensor;محول الطاقة=transducer;القنطرة|قنطرة ويتستون=wheatstone bridge;الخطا|نسبة الخطا=error;البرمجة=programming;الدوال=function;المصفوفات البرمجية=array;الحلقات التكرارية=loop;المتغيرات=variable`.split(/[;\n]+/).filter(Boolean).map(x=>{const [a,e]=x.split("=");return[a.split("|"),e]});
const arNorm=s=>s.normalize("NFKC").replace(/[\u064b-\u0652\u0640\u0670]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g," ").trim();
const bare=s=>arNorm(s).split(" ").map(w=>w.length>4?w.replace(/^ال/,""):w).join(" ");
const DICT=new Map();for(const [a,e] of TERMS)for(const t of a)DICT.set(bare(t),e);
const isAr=s=>/[\u0600-\u06ff]/.test(s);
// one word as the index keeps it: the same steps as norm() in scripts/library_index.py
function norm(w){w=w.normalize("NFKC").toLowerCase();if(isAr(w)){w=arNorm(w);const x=w.replace(/[ال]/g,"");return x.length>=3?x:w}
  if(w.length>4&&w.endsWith("ies"))return w.slice(0,-3)+"y";if(w.length>3&&w.endsWith("s")&&!"sui".includes(w[w.length-2]))return w.slice(0,-1);return w}
const words=t=>t.normalize("NFKC").match(/[A-Za-z][A-Za-z0-9]*|[\u0621-\u0652]+/g)||[];
// Arabic words that have an English term are replaced by it, the longest phrase first
function translate(q){const w=q.trim().split(/\s+/),o=[];let hit=false;for(let i=0;i<w.length;){let n=0;for(let k=Math.min(5,w.length-i);k>0;k--){const e=DICT.get(bare(w.slice(i,i+k).join(" ")));if(e){o.push(e);n=k;hit=true;break}}if(!n){o.push(w[i]);n=1}i+=n}return hit?o.join(" "):""}
function decode(s){const m=new Map();let n=0,sh=0,p=-1;for(const c of s){const x=NUM.get(c);n|=(x&31)<<sh;if(x&32){sh+=5;continue}p+=n>>1;m.set(p,n&1);n=0;sh=0}return m}
const mem=new Map();
// ---- the whole index in one file, kept on the device by the person's choice, so that every word works with no internet
const C1="eelib-index",P=u=>u+"?v="+V,PACK=P(R+"all.json"),META=P(R+"meta.json"),SIZE=+box.dataset.all||0;let pack=null,saving=false,offText="";
const keepFlag=v=>{try{if(v===undefined)return localStorage.getItem("eelib-index")==="1";v?localStorage.setItem("eelib-index","1"):localStorage.removeItem("eelib-index")}catch(_){return false}};
async function packed(){if(!("caches"in window))return null;try{const c=await caches.open(C1);return await c.match(META)?await c.match(PACK)||null:null}catch(_){return null}}
async function saveIndex(){if(saving||!("caches"in window)||await packed())return;saving=true;offText="";offView();
  try{const c=await caches.open(C1);for(const u of [META,PACK]){const r=await fetch(u,{cache:"no-store"});if(!r.ok)throw Error("index "+r.status);const t=await r.text();JSON.parse(t);await c.put(u,new Response(t,{headers:{"content-type":"application/json"}}))}
    for(const k of await c.keys())if(!k.url.endsWith("?v="+V))await c.delete(k);keepFlag(true)}
  catch(e){offText=e?.name==="QuotaExceededError"?L("مساحة الجهاز لا تكفي.","Not enough space on this device."):L("لم يكتمل التنزيل. أعد المحاولة مع الإنترنت.","The download did not finish. Try again with the internet on.")}
  saving=false;await offView()}
async function dropIndex(){try{const c=await caches.open(C1);await c.delete(PACK)}catch(_){}pack=null;keepFlag(false);offText="";await offView()}
async function offView(){const b=$("lx-off"),m=$("lx-offm"),has=!!await packed(),mb="\u2066"+Math.max(1,Math.round(SIZE/1048576))+" MB\u2069";b.hidden=!("caches"in window);b.disabled=saving;b.dataset.has=has?"1":"";
  b.textContent=saving?L("جارٍ التنزيل…","Downloading…"):has?L("🗑 احذف فهرس البحث من الجهاز","🗑 Remove the search index from this device"):L("📥 نزّل فهرس البحث للعمل بلا إنترنت (","📥 Download the search index for offline use (")+mb+")";
  m.textContent=offText||(has?L("✅ البحث في جميع الكتب يعمل على هذا الجهاز بلا إنترنت.","✅ Searching all the books works on this device with no internet."):"")}
window.LIBINDEX={save:saveIndex};
async function get(f){if(mem.has(f))return mem.get(f);
  if(f!=="meta"){if(!pack){const r=await packed();if(r)pack=await r.json()}if(pack&&Object.hasOwn(pack,f)){mem.set(f,pack[f]);return pack[f]}}
  const u=R+f+".json?v="+V;let r=null;const C="caches"in window?await caches.open("eelib-index").catch(()=>null):null;
  if(C)r=await C.match(u);
  if(!r){r=await fetch(u);if(!r.ok)throw Error("index "+r.status);if(C){const c=r.clone();C.put(u,c).then(async()=>{for(const k of await C.keys())if(!k.url.endsWith("?v="+V))C.delete(k)}).catch(()=>{})}}
  const j=await r.json();mem.set(f,j);return j}
const hx=c=>c?c.charCodeAt(0).toString(16):"",shard=w=>hx(w[0])+"_"+hx(w[1]);
const near=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else if(a[i]===b[j+1]&&a[i+1]===b[j]){i+=2;j+=2}else{i++;j++}}return d+(a.length-i)+(b.length-j)<=1};
// pages of one word; a word that is not in the index: the words that start with it
async function pagesOf(w,meta){const f=shard(w);if(!meta.set.has(f))return{m:new Map(),like:[]};const j=await get(f);if(Object.hasOwn(j,w))return{m:decode(j[w]),like:[]};
  const pre=w.length>=4?Object.keys(j).filter(x=>x.startsWith(w)).sort((a,b)=>j[b].length-j[a].length).slice(0,12):[];const m=new Map();for(const x of pre)for(const [p,s] of decode(j[x]))m.set(p,m.get(p)|s);
  return{m,like:pre.length?[]:Object.keys(j).filter(x=>w.length>3&&near(w,x)).sort((a,b)=>j[b].length-j[a].length).slice(0,4)}}
let meta=null,run=0,last=null;
async function find(q){
  if(!meta){const j=await get("meta");meta={books:j.books,set:new Set(j.shards)}}
  const en=isAr(q)?translate(q):"",tries=en?[q,en]:[q],like=[],skip=[],out=new Map();
  for(const t of tries){const ws=[...new Set(words(t).map(norm))].filter(w=>w.length>1);let all=null;const got=[];
    for(const w of ws){const r=await pagesOf(w,meta);if(!r.m.size){if(r.like.length)like.push(...r.like);if(ws.length>1&&!isAr(w)&&STOP.has(w)){skip.push(w);continue}all=new Map();break}got.push(r.m)}
    if(!all&&got.length){got.sort((a,b)=>a.size-b.size);all=new Map();for(const [p,s] of got[0]){let k=s,ok=true;for(const g of got.slice(1)){if(!g.has(p)){ok=false;break}k+=g.get(p)}if(ok)all.set(p,k)}}
    if(all)for(const [p,s] of all){const o=out.get(p);if(!o||o.s<s)out.set(p,{s,t,ws})}}
  const res=[];
  for(const [name,base,n,toc] of meta.books){const id="h-"+name,b=BY.get(id);if(!b)continue;const ps=[];
    for(let i=0;i<n;i++){const o=out.get(base+i);if(o)ps.push({p:i+1,s:o.s/o.ws.length,t:o.t,ws:o.ws})}
    if(!ps.length)continue;const has=(x,ws)=>{const k=new Set(words(x).map(norm));return ws.every(w=>k.has(w))};let ch=-1;
    for(const x of ps){while(ch+1<toc.length&&toc[ch+1][1]<=x.p)ch++;const c=ch>=0?toc[ch]:null;x.ch=c?c[0].replace(/\.pdf$/i,"").replace(/_/g," "):"";x.hit=c&&has(c[0],x.ws)?1:0;x.r=x.s*2+x.hit*2+(x.hit&&c[1]===x.p?4:0)}
    const heavy=ps.filter(x=>x.s>=1).length,title=has(b.title,ps[0].ws)?1:0,tc=ps.some(x=>x.hit)?1:0;
    res.push({id,title:b.title,ps,score:Math.log2(1+ps.length+heavy*3)+40*heavy/(n+60)+title*6+tc*4})}
  res.sort((a,b)=>b.score-a.score);return{q,en,res,like:[...new Set(like)],skip}}
const STOP=new Set("the and of to in is for that are we be this with as by on it an at or from can if which have has not will was you your but then than these those there do does may into such when where what how why all any each more most other some no one two three us let see use used using between both same given case chapter example equation figure find first following form note number problem result term through value section page".split(" "));
const BY=new Map((window.LIB_HOSTED||[]).map(b=>[b.id,b]));
const el=(t,x,c)=>{const e=document.createElement(t);if(x!==undefined)e.textContent=x;if(c)e.className=c;return e};
function draw(){
  if(!last)return;const {en,res,like,skip}=last,ok=window.LBPASS?window.LBPASS():null,list=ok?res.filter(r=>ok.has(r.id)):res,n=list.reduce((a,r)=>a+r.ps.length,0),m=$("lx-m"),o=$("lx-r");o.replaceChildren();m.replaceChildren();
  if(!list.length){m.append(res.length?L("توجد نتائج في "+res.length+" كتاباً، لكن خيارات التصفية الحالية تخفيها. امسح التصفية لتظهر.",res.length+" book(s) match, but the current filters hide them. Clear the filters to see them."):L("لا توجد نتائج. جرّب كلمة واحدة، أو المصطلح بالإنكليزية.","No results. Try one word, or another term."));
    if(!res.length&&like.length)m.append(L(" هل تقصد:"," Did you mean:"));if(!res.length)for(const w of like){const b=el("button",w,"tbtn ghost lx-w");b.type="button";b.onclick=()=>{$("lx-q").value=w;go()};m.append(" ",b)}return}
  m.append(L("الكتب: ","Books: ")+list.length+L(" · الصفحات: "," · Pages: ")+n.toLocaleString("en"));if(en){m.append(L(" · المصطلح بالإنكليزية: "," · In English: "));const b=el("b",en);b.dir="ltr";m.append(b)}if(skip.length)m.append(L(" · كلمات عامة لم تُحتسب: "," · Common words ignored: ")+skip.join("، "));
  const SHOW=last.show||15;
  for(const r of list.slice(0,SHOW)){const li=el("li"),h=el("div"),t=el("b","📖 "+r.title);t.dir="auto";h.append(t," ",el("span",r.ps.length+L(" صفحة"," page(s)"),"lb-k"));li.append(h);
    const best=[...r.ps].sort((a,b)=>b.r-a.r||a.p-b.p),wrap=el("div",undefined,"lx-p"),btn=x=>{const b=el("button",undefined,"tbtn ghost");b.type="button";b.append(el("strong",L("ص ","p. ")+x.p));if(x.ch){const c=el("span",x.ch.length>58?x.ch.slice(0,57)+"…":x.ch);c.dir="auto";b.append(" · ",c)}b.onclick=()=>window.LIBOPEN&&window.LIBOPEN(r.id,x.p,x.t);return b};
    // the first pages come from different chapters
    const seen=new Set(),top=[];for(const x of best){if(top.length>=4)break;if(x.ch&&seen.has(x.ch))continue;seen.add(x.ch);top.push(x)}for(const x of best){if(top.length>=4)break;if(!top.includes(x))top.push(x)}
    for(const x of top)wrap.append(btn(x));
    if(r.ps.length>top.length){const a=el("button",L("كل الصفحات (","All pages (")+r.ps.length+")","tbtn");a.type="button";a.onclick=()=>{wrap.replaceChildren(...r.ps.slice(0,400).map(x=>{const b=el("button",String(x.p),"tbtn ghost lx-n");b.type="button";if(x.ch)b.title=x.ch;b.setAttribute("aria-label",L("صفحة ","Page ")+x.p);b.onclick=()=>window.LIBOPEN&&window.LIBOPEN(r.id,x.p,x.t);return b}))};wrap.append(a)}
    li.append(wrap);o.append(li)}
  if(list.length>SHOW){const li=el("li");li.style.listStyle="none";const b=el("button",L("عرض كتب أخرى (","Show more books (")+(list.length-SHOW)+")","tbtn");b.type="button";b.onclick=()=>{last.show=SHOW+25;draw()};li.append(b);o.append(li)}
}
async function go(){const q=$("lx-q").value.trim(),r=++run,m=$("lx-m");if(!q){last=null;m.textContent="";$("lx-r").replaceChildren();return}
  m.textContent=L("جارٍ البحث في جميع الكتب…","Searching all the books…");
  try{const x=await find(q);if(r!==run)return;last=x;draw()}catch(e){if(r!==run)return;last=null;$("lx-r").replaceChildren();m.textContent=navigator.onLine?L("تعذّر البحث الآن. أعد المحاولة.","The search failed. Try again."):L("لا يوجد إنترنت، وفهرس البحث غير محفوظ على هذا الجهاز. نزّله مرة واحدة مع الإنترنت، فيعمل البحث بعدها بلا إنترنت.","No internet, and the search index is not on this device. Download it once and searching then works offline.")}}
$("lx-f").onsubmit=e=>{e.preventDefault();go()};$("lx-q").addEventListener("search",()=>{if(!$("lx-q").value)go()});addEventListener("lb-filter",draw);
$("lx-d").append(...TERMS.map(([a,e])=>{const o=document.createElement("option");o.value=a[0];o.label=e;return o}),...[...new Set(TERMS.map(t=>t[1]))].map(e=>{const o=document.createElement("option");o.value=e;return o}));
$("lx-off").onclick=()=>$("lx-off").dataset.has?dropIndex():saveIndex();offView();new MutationObserver(offView).observe(document.documentElement,{attributes:true,attributeFilter:["data-lang"]});
// a newer index replaces the kept one by itself, but not over a phone's mobile data
setTimeout(async()=>{const n=navigator.connection;if(keepFlag()&&navigator.onLine&&!n?.saveData&&n?.type!=="cellular"&&!await packed())saveIndex()},6000);
const s=document.createElement("style");s.textContent=".lx-p{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 14px}.lx-p button,.lx-w{font-size:14px;min-height:36px;padding:4px 11px;text-align:start;max-width:100%;white-space:normal;line-height:1.5}.lx-p span{unicode-bidi:isolate}.lx-p strong{white-space:nowrap}.lx-n{min-width:46px;text-align:center!important}#lx-r:not(:empty){margin-top:12px}";document.head.append(s);
})();
