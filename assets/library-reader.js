/* EE Hub: in-page PDF reader and private notebook. Hosted open books and notes also work with no internet (library-store.js). */
(()=>{
'use strict';
const books=[{"id":"b001","title":"Lessons in Electric Circuits, Vol. IV – Digital","pdf":"https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI.pdf","status":"verified"},{"id":"b002","title":"Digital Electronics 1 – Laboratory Manual","pdf":"https://www2.mvcc.edu/users/faculty/jfiore/Resources/DigitalElectronics1LaboratoryManual.pdf","status":"verified"},{"id":"b003","title":"Lessons in Electric Circuits, Vol. I – DC","pdf":"https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC.pdf","status":"verified"},{"id":"b004","title":"Lessons in Electric Circuits, Vol. II – AC","pdf":"https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC.pdf","status":"verified"},{"id":"b005","title":"DC Electrical Circuit Analysis: A Practical Approach","pdf":"https://www2.mvcc.edu/users/faculty/jfiore/books/DCElectricalCircuitAnalysis.pdf","status":"verified"},{"id":"b006","title":"AC Electrical Circuit Analysis: A Practical Approach","pdf":"https://www.jimfiore.org/books/ACElectricalCircuitAnalysis.pdf","status":"verified"},{"id":"b007","title":"Laboratory Manual for DC Electrical Circuit Analysis","pdf":"https://www2.mvcc.edu/users/faculty/jfiore/books/LaboratoryManualForDCElectricalCircuits.pdf","status":"verified"},{"id":"b008","title":"Laboratory Manual for AC Electrical Circuit Analysis","pdf":"https://www2.mvcc.edu/users/faculty/jfiore/books/LaboratoryManualForACElectricalCircuits.pdf","status":"verified"},{"id":"b009","title":"University Physics, Volume 2 (electricity and magnetism)","pdf":"https://assets.openstax.org/oscms-prodcms/media/documents/university-physics-volume-2_-_WEB.pdf","status":"candidate"},{"id":"b010","title":"University Physics, Volume 3 (modern physics, solids and semiconductors)","pdf":"","status":"pending"},{"id":"b011","title":"Lessons in Electric Circuits, Vol. III – Semiconductors","pdf":"https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI.pdf","status":"verified"},{"id":"b012","title":"Think Python (2nd ed.)","pdf":"https://greenteapress.com/thinkpython2/thinkpython2.pdf","status":"verified"},{"id":"b013","title":"Laboratory Manual for Computer Programming with Python, Multisim & TINA","pdf":"https://www.jimfiore.org/books/LaboratoryManualForComputerProgramming.pdf","status":"verified"},{"id":"b014","title":"Calculus, Volume 1","pdf":"https://assets.openstax.org/oscms-prodcms/media/documents/CalculusVolume1-OP.pdf","status":"candidate"},{"id":"b015","title":"Calculus, Volume 2","pdf":"https://assets.openstax.org/oscms-prodcms/media/documents/Calculus_Volume_2_-_WEB.pdf","status":"candidate"},{"id":"b016","title":"Calculus, Volume 3 (multivariable and vector calculus)","pdf":"","status":"pending"},{"id":"b017","title":"Notes on Diffy Qs: Differential Equations for Engineers","pdf":"https://www.jirka.org/diffyqs/diffyqs.pdf","status":"verified"},{"id":"b018","title":"Linear Algebra","pdf":"","status":"pending"},{"id":"b019","title":"Electromagnetics, Vol. 1","pdf":"https://vtechworks.lib.vt.edu/server/api/core/bitstreams/d275ff31-6bf9-48a8-8145-14cd9197f853/content","status":"verified"},{"id":"b020","title":"Electromagnetics, Vol. 2","pdf":"https://vtechworks.lib.vt.edu/server/api/core/bitstreams/0a2690e9-be2c-4b50-802d-c74d6e77560f/content","status":"verified"},{"id":"b021","title":"Circuits and Electronics (MIT 6.002, lecture notes and problems)","pdf":"","status":"pending"},{"id":"b022","title":"Semiconductor Devices: Theory and Application","pdf":"https://www2.mvcc.edu/users/faculty/jfiore/books/SemiconductorDevices.pdf","status":"verified"},{"id":"b023","title":"Operational Amplifiers & Linear Integrated Circuits (3rd ed.)","pdf":"","status":"pending"},{"id":"b024","title":"Introduction to Electric Power Systems (power systems and electric machines)","pdf":"https://ocw.mit.edu/courses/6-061-introduction-to-electric-power-systems-spring-2011/6_061_s11_textbook.pdf","status":"verified"},{"id":"b025","title":"Computer Organization with MIPS","pdf":"","status":"pending"},{"id":"b026","title":"Dive into Systems","pdf":"","status":"pending"},{"id":"b027","title":"Embedded Controllers Using C and Arduino (2nd ed.)","pdf":"https://www2.mvcc.edu/users/faculty/jfiore/books/EmbeddedControllers.pdf","status":"verified"},{"id":"b028","title":"Lessons in Industrial Instrumentation (includes PLC programming)","pdf":"https://www.ibiblio.org/kuphaldt/socratic/sinst/book/liii_2v26.pdf","status":"candidate"},{"id":"b029","title":"Introduction to Communication Systems","pdf":"","status":"pending"},{"id":"b030","title":"Electromagnetic Waves and Antennas","pdf":"https://eceweb1.rutgers.edu/~orfanidi/ewa/ewa-2up.pdf","status":"candidate"},{"id":"b031","title":"Power Electronics: Devices, Drivers, Applications, and Passive Components","pdf":"","status":"pending"},{"id":"b032","title":"Computer Networks: A Systems Approach","pdf":"","status":"pending"},{"id":"b033","title":"Feedback Systems: An Introduction for Scientists and Engineers (2nd ed.)","pdf":"https://www.cds.caltech.edu/~murray/books/AM08/pdf/fbs-public_24Jul2020.pdf","status":"candidate"}];

// Books kept on this site (window.LIB_HOSTED, written by scripts/build_pages.py): same id when the title is already listed
for(const h of window.LIB_HOSTED||[]){const b=books.find(x=>x.title===h.title);if(b)Object.assign(b,{pdf:h.pdf,bytes:h.bytes,hosted:true});else books.push({id:h.id,title:h.title,pdf:h.pdf,bytes:h.bytes,hosted:true})}
books.unshift({id:"general",title:document.documentElement.dataset.lang==="en"?"General notebook (no book)":"دفتر عام (بلا مرجع)",pdf:""});
const TYPES={note:["📝 ملاحظة","📝 Note"],summary:["📋 ملخص","📋 Summary"],formula:["∑ قانون","∑ Formula"],question:["❓ سؤال للمراجعة","❓ Question to review"],todo:["✅ واجب","✅ To do"]};
const byId=new Map(books.map(b=>[b.id,b]));for(const h of window.LIB_HOSTED||[]){const b=books.find(x=>x.pdf===h.pdf);if(b&&!byId.has(h.id))byId.set(h.id,b)}const root=document.documentElement, L=(ar,en)=>root.dataset.lang==="en"?en:ar;
const D=document.createElement("dialog");D.id="lib-dialog";D.setAttribute("aria-labelledby","lib-title");
D.innerHTML='<form id="it-box" hidden><textarea id="it-text" rows="2" maxlength="600" dir="auto"></textarea><div><button class="lib-primary" id="it-save" type="submit"></button><button id="it-cancel" type="button"></button><button id="it-del" type="button" hidden></button></div></form><div class="lib-header"><h2 id="lib-title"></h2><button id="lr-mode" type="button">📝</button><button id="lr-close" type="button">✕</button></div><div class="lib-body" id="lr-body"><section class="lib-pane" id="lr-reader"><div class="lib-tools" id="lr-tools"><button id="lr-prev" type="button" aria-label="Previous page">◀</button><input id="lr-page" class="lib-page" type="number" min="1" value="1" aria-label="PDF page"><span id="lr-count"></span><button id="lr-next" type="button" aria-label="Next page">▶</button><button id="lr-minus" type="button" aria-label="Zoom out">−</button><button id="lr-plus" type="button" aria-label="Zoom in">+</button><select id="lr-toc" hidden></select><button id="lr-find" type="button" aria-expanded="false" hidden></button><button id="lr-night" type="button" aria-pressed="false"></button><button id="lr-save" type="button" hidden></button><button id="lr-retry" type="button"></button></div><div id="lr-findbox" hidden><form class="lib-tools" id="lf-form"><input id="lf-q" type="search" maxlength="80" enterkeyhint="search"><button class="lib-primary" id="lf-go" type="submit"></button><span id="lf-msg" role="status" aria-live="polite"></span></form><ol id="lf-list"></ol></div><div id="lr-inktools" class="lib-inktools" hidden><button id="ink-hand" type="button" aria-pressed="true">✋</button><button id="ink-pen" type="button" aria-pressed="false">✎</button><button id="ink-highlight" type="button" aria-pressed="false">▰</button><button id="ink-underline" type="button" aria-pressed="false">_</button><button id="ink-text" type="button" aria-pressed="false"></button><button id="ink-eraser" type="button" aria-pressed="false">⌫</button><input id="lr-ink-color" aria-label="Ink color" type="color" value="#1976d2"><input id="lr-width" aria-label="Pen thickness" type="range" min="1" max="12" value="3"><button id="ink-undo" type="button">↶</button><button id="ink-redo" type="button">↷</button><button id="ink-bookmark" type="button" aria-pressed="false">☆</button></div><div id="lr-ink-status" role="status" aria-live="polite"></div><div class="lib-msg" id="lr-state" role="status" aria-live="polite"></div><div class="lib-view" id="lr-view"><div class="lib-sheet" id="lr-sheet"><canvas id="lr-canvas" hidden></canvas><canvas id="lr-ink" hidden aria-label="Annotation layer"></canvas></div></div><p class="note" id="lr-caption"></p></section><section class="lib-pane" id="lr-notes"><h3 id="ln-head"></h3><p class="note" id="ln-account"></p><div id="ln-login"></div><form id="ln-form" hidden><label class="lib-field"><span id="ln-book-label"></span><select id="ln-book" required></select></label><div class="lib-tools"><label class="lib-field"><span id="ln-page-label"></span><input id="ln-page" type="number" class="lib-page" min="1" max="99999" required value="1"></label><button type="button" id="ln-current"></button><label class="lib-field"><span id="ln-type-label"></span><select id="ln-type"></select></label></div><label class="lib-field"><span id="ln-text-label"></span><textarea id="ln-text" maxlength="5000" required></textarea></label><div class="lib-tools"><button class="lib-primary" id="ln-save" type="submit"></button><button id="ln-new" type="button"></button></div></form><div id="ln-sync" class="lib-msg" role="status" aria-live="polite"></div><div id="ln-status" class="lib-msg" role="status" aria-live="polite"></div><div id="ln-list-wrap" hidden><div class="lib-note-list-head"><input id="ln-search" type="search"><select id="ln-tfilter"></select><button id="ln-filter" type="button" aria-pressed="false"></button><button id="ln-export" type="button"></button></div><div class="lib-nlist" id="ln-list"></div></div></section></div>';
document.body.append(D);
const $=id=>document.getElementById(id), set=(id,t)=>{$(id).textContent=t}, btn=(label,fn)=>{let b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",fn);return b};
for(const b of books){let o=document.createElement("option");o.value=b.id;o.textContent=b.title;$("ln-book").append(o)}
for(const id of ["ln-type","ln-tfilter"]){if(id==="ln-tfilter")$(id).append(new Option("",""));for(const k in TYPES)$(id).append(new Option("",k))}
// texts typed on the pages themselves are listed with the notes; they are written and moved on their page, not in the form
const PAGE_TEXT=["🅣 نص على الصفحة","🅣 Text on the page"];$("ln-tfilter").append(new Option("","page"));
let texts=[],textWant="";const allNotes=()=>[...records,...texts].sort((a,b)=>(b.updated?.seconds||0)-(a.updated?.seconds||0)),typeName=n=>n.ntype==="page"?PAGE_TEXT:TYPES[n.ntype]||TYPES.note;
const mb=b=>"\u2066"+Math.max(1,Math.round((b||0)/1048576))+" MB\u2069";
const lastPage={get(id){try{return +JSON.parse(localStorage.getItem("eelib-pages")||"{}")[id]||1}catch(_){return 1}},set(id,p){try{const o=JSON.parse(localStorage.getItem("eelib-pages")||"{}");o[id]=p;localStorage.setItem("eelib-pages",JSON.stringify(o))}catch(_){}}};
let mode="notes",book=null,pdf=null,loading=null,renderTask=null,token=0,renderSerial=0,page=1,zoom=1,readerState="",uid=null,user=null,authGeneration=0,unsubscribe=null,records=[],editing=null,dirty=false,filterBook=false,busy=false,loaded=false,listFailed=false,authStarted=false;
const ui=(id,ar,en)=>set(id,L(ar,en));
function labels(){
  inkLabels();findLabels();
  ui("lib-title",mode==="reader"?(book?.title||"قارئ الكتب"):"سجل ملاحظاتك",mode==="reader"?(book?.title||"Book reader"):"My reading notebook");
  ui("lr-mode",mode==="reader"?"📝 كل ملاحظاتي":"📖 العودة إلى الكتاب",mode==="reader"?"📝 All my notes":"📖 Back to book");
  $("lr-mode").hidden=mode==="notes"&&!book;
  $("lr-close").title=L("إغلاق","Close");
  ui("lr-retry","إعادة المحاولة","Retry");if(book?.hosted)ui("lr-caption","كتاب مفتوح الترخيص محفوظ داخل البوابة. يُحفظ على جهازك عند فتحه، فتقرؤه وتكتب عليه بلا إنترنت.","Openly licensed book kept on this site. Opening it saves it on your device, to read and annotate offline.");else ui("lr-caption","عرض داخل البوابة · أزرار التنزيل والطباعة غير متاحة في هذا القارئ.","In-portal reading · no download or print controls.");
  ui("ln-head","سجل ملاحظاتك","My reading notebook");ui("ln-book-label","المرجع","Reference");ui("ln-page-label","رقم صفحة PDF","PDF page");
  ui("ln-current","الصفحة الحالية","Current page");$("ln-current").hidden=mode!=="reader";ui("ln-text-label","النص (خاص بك وحدك)","Text (private to you)");ui("ln-type-label","النوع","Type");for(const id of ["ln-type","ln-tfilter"])for(const o of $(id).options)o.textContent=o.value?L(...typeName({ntype:o.value})):L("كل الأنواع","All types");$("ln-tfilter").setAttribute("aria-label",L("تصفية حسب النوع","Filter by type"));ui("ln-export","⬇ تصدير","⬇ Export");$("lr-toc").setAttribute("aria-label",L("فهرس الكتاب","Contents"));if($("lr-toc").options[0])$("lr-toc").options[0].textContent=L("📑 الفهرس","📑 Contents");syncView(LIBSTORE.state());saveView();
  ui("ln-save",editing?"حفظ التعديل":"حفظ الملاحظة",editing?"Save changes":"Save note");ui("ln-new","ملاحظة جديدة","New note");
  $("ln-search").placeholder=L("ابحث في ملاحظاتك…","Search your notes…");
  ui("ln-filter",filterBook?"كل المراجع":"هذا المرجع فقط",filterBook?"All references":"This reference only");$("ln-filter").setAttribute("aria-pressed",String(filterBook));$("ln-filter").hidden=!book;
  $("ln-text").placeholder=L("اكتب شرحك أو الفكرة التي تريد تذكرها…","Write the idea you want to remember…");
}
function setMode(m){mode=m;$("lr-body").classList.toggle("notes-only",m==="notes");$("lr-reader").hidden=m==="notes";labels();drawNotes()}
function openDialog(){if(!D.open){D.showModal()}if(!authStarted)startAuth();accountView();subscribeNotes();bookmarkStart();labels();drawNotes()}
function safeChange(){return !dirty||confirm(L("لديك ملاحظة غير محفوظة. هل تريد تركها؟","You have an unsaved note. Discard it?"))}
function resetForm(b=book?.id||$("ln-book").value,p=1){editing=null;dirty=false;$("ln-book").value=byId.has(b)?b:"general";$("ln-page").value=p;$("ln-text").value="";$("ln-type").value="note";labels()}
function readerControls(){let ok=!!pdf;$("lr-prev").disabled=!ok||page<=1;$("lr-next").disabled=!ok||page>=pdf.numPages;$("lr-page").disabled=!ok;$("lr-minus").disabled=!ok||zoom<=.65;$("lr-plus").disabled=!ok||zoom>=3.5;$("lr-page").value=page;set("lr-count",ok?"/ "+pdf.numPages:"");$("lr-retry").hidden=readerState!=="error"}
function clearPdf(){inkReset();findReset();token++;renderSerial++;if(renderTask){try{renderTask.cancel()}catch(_){}renderTask=null}if(loading){try{Promise.resolve(loading.destroy()).catch(()=>{})}catch(_){}loading=null}pdf=null;$("lr-toc").hidden=true;$("lr-toc").replaceChildren();let c=$("lr-canvas");c.hidden=true;c.width=c.height=1;readerControls()}
let pdfLib=null;
// A library book's PDF bytes: the copy on this device first, else the site's file, which is then kept for reading with no internet.
async function hostedBytes(b){
  const saved=await LIBSTORE.bookGet(b.pdf);
  if(saved){if(saved.byteLength===b.bytes||!navigator.onLine)return saved;await LIBSTORE.bookDrop(b.pdf)}   // the book was replaced by a newer file: fetch it again
  if(!navigator.onLine)throw Error("offline");
  const r=await fetch(b.pdf,{cache:"no-cache"});if(!r.ok)throw Error("fetch");
  const out=await r.arrayBuffer();
  LIBSTORE.bookPut(b,out.slice(0)).then(()=>{if(b.paint)b.paint();saveView();allView()}).catch(()=>{});
  return out;
}
async function startReader(){
  if(inkPending||(!book?.pdf&&!book?.protected))return;clearPdf();let t=token;page=Math.max(1,page);readerState="loading";book.hosted||book.protected?ui("lr-state","جارٍ فتح الكتاب…","Opening the book…"):ui("lr-state","جارٍ فتح PDF من المصدر الرسمي…","Opening PDF from the official source…");readerControls();
  try{
    if(book.protected){await loadProtected(t);return}
    pdfLib=pdfLib||import("/assets/pdfjs/pdf.min.mjs").catch(e=>{pdfLib=null;throw e});
    const lib=await pdfLib;if(t!==token)return;
    lib.GlobalWorkerOptions.workerSrc="/assets/pdfjs/pdf.worker.min.mjs";
    let bytes=null;if(book.hosted){bytes=await hostedBytes(book);if(t!==token)return}
    loading=lib.getDocument({...(bytes?{data:bytes}:{url:book.pdf}),standardFontDataUrl:"/assets/pdfjs/standard_fonts/",withCredentials:false,isEvalSupported:false,enableXfa:false,stopAtErrors:true});
    const doc=await loading.promise;if(t!==token)return;pdf=doc;page=Math.min(page,doc.numPages);readerState="ready";$("lr-find").hidden=false;if(FD.next?.id===book.id){FD.q=FD.next.q;$("lf-q").value=FD.q;FD.go=true}FD.next=null;await drawPage();readToc(doc,t);
    document.querySelectorAll('[data-book-status="'+book.id+'"]').forEach(e=>{e.dataset.ready="yes";e.textContent=L("تم فتح PDF","PDF opened")});
  }catch(e){if(t!==token)return;pdf=null;readerState="error";  if(book?.hosted){navigator.onLine?ui("lr-state","تعذّر فتح الكتاب. أعد المحاولة.","Could not open the book. Retry."):ui("lr-state","لا يوجد إنترنت، وهذا الكتاب غير محفوظ على جهازك. افتحه مرة مع الإنترنت واضغط «احفظ على الجهاز».","No internet, and this book is not saved on your device. Open it once online and press “Save on device”.");readerControls();return}document.querySelectorAll('[data-book-status="'+book.id+'"]').forEach(e=>{e.dataset.ready="no";e.textContent=L("تعذّر الفتح داخل المكتبة","In-library opening failed")});if(book?.protected){ui("lr-state","المرجع المحمي يحتاج حساباً معتمداً ومفتاحاً مفعّلاً. سجّل الدخول إلى حساب الامتحانات بنفس البريد من صفحتي ثم أعد المحاولة.","Protected reference requires an approved account and activated key. Sign into the exam account from My page with the same email, then retry.");readerControls();return}ui("lr-state","تعذر عرض PDF داخل البوابة الآن. قد يكون الرابط متوقفاً أو يمنع خادم الناشر القراءة داخل الموقع. لم يتم تحويلك إلى موقع آخر.","The PDF could not be displayed in the portal. The publisher may block cross-origin reading, or the link may be unavailable. You were not redirected.");readerControls()}
}
async function drawPage(){
  if(!pdf)return;inkReset();const t=token,serial=++renderSerial;const doc=pdf,p=page;
  if(renderTask){try{renderTask.cancel();await renderTask.promise.catch(()=>{})}catch(_){}renderTask=null}
  if(t!==token||serial!==renderSerial)return;
  try{
    if(doc.protected){await renderProtected(t,serial,doc,p);return}
    const pg=await doc.getPage(p);if(t!==token||serial!==renderSerial)return;
    const c=$("lr-canvas"),base=pg.getViewport({scale:1}),vw=$("lr-view").clientWidth,width=D.classList.contains("lr-full")?Math.max(220,Math.min(vw-(vw<700?8:76),($("lr-view").clientHeight-6)*base.width/base.height,1100)):Math.max(220,vw-18),scale=Math.min(2.5,width/base.width)*zoom;
    const v=pg.getViewport({scale:scale*Math.min(devicePixelRatio||1,2)});c.width=Math.round(v.width);c.height=Math.round(v.height);c.style.width=Math.round(v.width/Math.min(devicePixelRatio||1,2))+"px";c.style.height="auto";c.hidden=false;
    renderTask=pg.render({canvasContext:c.getContext("2d",{alpha:false}),viewport:v});await renderTask.promise;if(t!==token||serial!==renderSerial)return;
    ui("lr-state","الصفحة "+p+" من "+doc.numPages,"Page "+p+" of "+doc.numPages);readerControls();inkOpen();findMark(pg,t,serial);lastPage.set(book.id,p);dispatchEvent(new CustomEvent("mhk-reading",{detail:{book:book.id,title:book.title,page:p,pages:doc.numPages}}));if(!editing&&!dirty&&!$("ln-text").value){$("ln-book").value=book.id;$("ln-page").value=p}
  }catch(e){if(t!==token||serial!==renderSerial||e.name==="RenderingCancelledException")return;readerState="error";ui("lr-state","تعذر رسم الصفحة. أعد المحاولة.","Unable to render the page. Retry.");readerControls()}
}
function openBook(id,p=0){p=p||lastPage.get(id);
  let b=byId.get(id);if(!b||(!b.pdf&&!b.protected))return;if(inkPending||!safeChange())return;book=b;page=Math.max(1,Number(p)||1);zoom=1;resetForm(id,page);filterBook=true;setMode("reader");openDialog();startReader()
}
// from the search across all books (library-search.js): open at the page, with the words marked
window.LIBOPEN=(id,p,q)=>{FD.next={id,q};openBook(id,p)};
function openNotes(){if(!safeChange())return;filterBook=false;setMode("notes");openDialog()}
function close(){if(inkPending){inkMessage("انتظر تأكيد حفظ التأشيرات.","Wait for annotations to sync.");return}if(busy){noteStatus("انتظر تأكيد الحفظ أولاً.","Wait for save confirmation.");return}if(!safeChange())return;D.close()}
D.addEventListener("cancel",e=>{e.preventDefault();close()});D.addEventListener("close",()=>{clearPdf();resetForm();records=[];loaded=false;drawNotes();if(unsubscribe){unsubscribe();unsubscribe=null}if(location.hash==="#notebook")history.replaceState(null,"",location.pathname+location.search)});
$("lr-close").onclick=close;$("lr-mode").onclick=()=>{if(mode==="reader"){filterBook=false;setMode("notes")}else{setMode("reader");if(!pdf)startReader();else drawPage()}};
$("lr-prev").onclick=()=>{if(!inkPending&&page>1){page--;drawPage();readerControls()}};$("lr-next").onclick=()=>{if(!inkPending&&pdf&&page<pdf.numPages){page++;drawPage();readerControls()}};
$("lr-page").onchange=()=>{if(pdf&&!inkPending){page=Math.min(pdf.numPages,Math.max(1,parseInt($("lr-page").value)||1));drawPage();readerControls()}};
$("lr-minus").onclick=()=>{if(inkPending)return;zoom=Math.max(.65,zoom-.15);drawPage();readerControls()};$("lr-plus").onclick=()=>{if(inkPending)return;zoom=Math.min(3.5,zoom+.25);drawPage();readerControls()};$("lr-retry").onclick=startReader;
$("lr-view").addEventListener("contextmenu",e=>e.preventDefault());
D.addEventListener("keydown",e=>{if(mode==="reader"&&(e.ctrlKey||e.metaKey)&&["s","p"].includes(e.key.toLowerCase()))e.preventDefault()});
$("lib-notes").onclick=openNotes;document.querySelectorAll("button.lib-read[data-title]").forEach(el=>{
  const b=books.find(x=>x.title===el.dataset.title);
  const status=document.createElement("span");status.className="lib-status";status.setAttribute("role","status");el.after(status);
  if(!b||!b.pdf){el.disabled=true;el.title=L("نسخة PDF غير متاحة بعد داخل المكتبة","In-portal PDF not available yet");status.textContent=el.title;return}
  el.dataset.book=b.id;status.dataset.bookStatus=b.id;status.textContent=L("فتح داخل المكتبة","Read inside library");el.onclick=()=>openBook(b.id);if(b.hosted)hostedRow(b,status);
});

// a hosted book's row: its size, and keep / remove the copy on this device
async function hostedRow(b,status){
  const paint=async()=>{const has=await LIBSTORE.bookHas(b.pdf);const tx=has?L("✅ محفوظ على جهازك، يعمل بلا إنترنت","✅ On your device, works offline"):L("📥 PDF داخل الموقع · ","📥 PDF on this site · ")+mb(b.bytes);document.querySelectorAll('[data-book-status="'+b.id+'"]').forEach(e=>{e.textContent=tx;const li=e.closest(".lb-o");if(li)li.dataset.off=has?"1":"0"});dispatchEvent(new Event("eelib-saved"))};
  if(b.paint)return;b.paint=paint;clearTimeout(hostedRow.t);(hostedRow.q=hostedRow.q||[]).push(paint);hostedRow.t=setTimeout(async()=>{for(const f of hostedRow.q)await f()},0);
}
async function saveView(){const b=$("lr-save");if(!book?.hosted||!LIBSTORE.canSave()){b.hidden=true;return}const id=book.id,has=await LIBSTORE.bookHas(book.pdf);if(book?.id!==id||b.dataset.busy)return;b.hidden=false;b.dataset.has=has?"1":"";b.textContent=has?L("🗑 احذفه من الجهاز","🗑 Remove from device"):L("💾 احفظ على الجهاز","💾 Save on device")+" ("+mb(book.bytes)+")"}
$("lr-save").onclick=async()=>{const b=$("lr-save"),k=book;if(!k?.hosted||b.dataset.busy)return;b.dataset.busy="1";b.disabled=true;
  try{if(b.dataset.has){allFlag(false);await LIBSTORE.bookDrop(k.pdf)}else {await LIBSTORE.bookSave(k,p=>{b.textContent="💾 "+(p==null?"…":p+"%")})}}
  catch(_){ui("lr-state","لم يكتمل الحفظ على الجهاز. تحقق من الإنترنت ومساحة الجهاز.","Not saved on the device. Check the connection and free space.")}
  finally{delete b.dataset.busy;b.disabled=false;saveView();allView();if(k.paint)k.paint()}};
// The whole library on this device, one book after another. It goes on where it stopped, and takes in books added later.
const allBtn=document.createElement("button"),allMsg=document.createElement("span");allBtn.type="button";allBtn.className="lib-read";allBtn.id="lib-all";allMsg.className="lib-status";allMsg.setAttribute("role","status");
const hostedAll=()=>books.filter(b=>b.hosted);let allRun=false,allText=null;
const allFlag=v=>{try{if(v===undefined)return localStorage.getItem("eelib-all")==="1";v?localStorage.setItem("eelib-all","1"):localStorage.removeItem("eelib-all")}catch(_){return false}};
async function allView(){const l=hostedAll();let n=0,left=0;for(const b of l)(await LIBSTORE.bookHas(b.pdf))?n++:left+=b.bytes;
  allBtn.hidden=!l.length||!LIBSTORE.canSave()||(!left&&!allRun);
  allBtn.textContent=allRun?L("⏸ إيقاف حفظ المكتبة","⏸ Stop saving the library"):L("📚 احفظ المكتبة كاملة على الجهاز","📚 Save the whole library on this device")+" ("+mb(left)+")";
  allMsg.textContent=(left?"":"✅ ")+L("المحفوظ على جهازك: ","On your device: ")+n+L(" من "," of ")+l.length+(allText?" · "+L(...allText):"")}
async function saveAll(){if(allRun)return;allRun=true;allText=null;allFlag(true);allView();
  try{
    for(const b of hostedAll()){if(!allRun)break;if(await LIBSTORE.bookHas(b.pdf))continue;await LIBSTORE.bookSave(b);if(b.paint)b.paint();await allView()}
    if(allRun&&window.LIBINDEX)await window.LIBINDEX.save()}   // the search across all books goes with them
  catch(e){allText=e?.name==="QuotaExceededError"?["مساحة الجهاز لا تكفي.","Not enough space on this device."]:["توقف الحفظ، ويُستأنف عند عودة الإنترنت.","Saving stopped; it goes on when the internet returns."];if(e?.name==="QuotaExceededError")allFlag(false)}
  allRun=false;allView()}
const resumeAll=()=>{const c=navigator.connection;if(allFlag()&&navigator.onLine&&!c?.saveData&&c?.type!=="cellular")saveAll()};
allBtn.onclick=()=>{if(allRun){allRun=false;allFlag(false);allView()}else saveAll()};
$("lib-notes").after(allBtn,allMsg);allView();addEventListener("online",resumeAll);
new MutationObserver(allView).observe(root,{attributes:true,attributeFilter:["data-lang"]});
// ===== Search inside the open book. The words are read page by page on the device, and nothing is sent anywhere.
// Spaces are left out of the comparison (many older books break words apart), Arabic letter forms are unified, and the found words are marked.
const FD={q:"",texts:new Map(),run:0};
const fold=s=>s.normalize("NFKC").toLowerCase().replace(/[\u064b-\u0652\u0640\u0670]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[\s\u00ad\u200e\u200f]+/g,"");
// Arabic PDFs often store «ال» and «لا» in reverse order, so a long enough Arabic word is compared without alef and lam
const loose=q=>/[\u0600-\u06ff]/.test(q)&&q.replace(/[ال]/g,"").length>=3;
function findKey(items,lo){let key="",raw="";const at=[],rawAt=[];
  items.forEach((it,i)=>{const s=it.str||"";const brk=it.hasEOL&&/[A-Za-z]-$/.test(s);for(let j=0;j<s.length;j++){if(brk&&j===s.length-1)break;let f=fold(s[j]);if(lo)f=f.replace(/[ال]/g,"");for(const c of f){key+=c;at.push([i,j]);rawAt.push(raw.length)}raw+=s[j]}if(it.hasEOL&&!brk)raw+=" "});
  return{key,at,raw,rawAt}}
const findNeed=()=>{const f=fold(FD.q),lo=loose(f);return[lo?f.replace(/[ال]/g,""):f,lo]};
function findLabels(){$("lr-find").textContent=L("🔍 بحث في الكتاب","🔍 Search the book");$("lf-go").textContent=L("بحث","Search");$("lf-q").placeholder=L("كلمة أو عبارة داخل الكتاب","A word or phrase in the book");$("lf-q").setAttribute("aria-label",$("lf-q").placeholder);$("lr-night").textContent=L("🌙 وضع ليلي","🌙 Night mode")}
function findReset(){FD.run++;FD.q="";FD.texts.clear();$("lr-findbox").hidden=true;$("lr-find").hidden=true;$("lr-find").setAttribute("aria-expanded","false");$("lf-q").value="";$("lf-msg").textContent="";$("lf-list").replaceChildren();findClear()}
const findClear=()=>D.querySelectorAll(".lf-mark").forEach(e=>e.remove());
async function findRun(){
  const doc=pdf,run=++FD.run;FD.q=$("lf-q").value.trim();const list=$("lf-list"),msg=$("lf-msg");list.replaceChildren();list.classList.remove("picked");findClear();if(!doc||doc.protected)return;
  const [need,lo]=findNeed();if(need.length<2){msg.textContent=L("اكتب حرفين على الأقل.","Type at least two letters.");return}
  let n=0,pages=0,words=0;const CAP=300;
  for(let p=1;p<=doc.numPages;p++){
    if(run!==FD.run||pdf!==doc)return;
    let items=FD.texts.get(p);
    if(!items){try{const pg=await doc.getPage(p);items=(await pg.getTextContent()).items.map(x=>({str:x.str,hasEOL:x.hasEOL}));if(p!==page)pg.cleanup()}catch(_){items=[]}if(run!==FD.run||pdf!==doc)return;FD.texts.set(p,items)}
    const k=findKey(items,lo);words+=k.key.length;let i=k.key.indexOf(need),c=0,first=i;while(i>=0){c++;i=k.key.indexOf(need,i+need.length)}
    if(c){n+=c;pages++;if(pages<=CAP){const a=k.rawAt[first],b=k.rawAt[first+need.length-1]+1,li=document.createElement("li"),bt=document.createElement("button"),h=document.createElement("b"),s=document.createElement("span"),m=document.createElement("mark");
      bt.type="button";h.textContent=L("صفحة ","Page ")+p+(c>1?" ("+c+")":"");s.dir="auto";m.textContent=k.raw.slice(a,b);s.append("…"+k.raw.slice(Math.max(0,a-45),a),m,k.raw.slice(b,b+60)+"…");bt.append(h," ",s);bt.onclick=()=>{if(inkPending)return;list.classList.add("picked");list.querySelector("[aria-current]")?.removeAttribute("aria-current");bt.setAttribute("aria-current","true");setTimeout(()=>{list.scrollTop=li.offsetTop-list.offsetTop},0);FD.go=true;page=p;drawPage();readerControls();$("lr-view").scrollIntoView({block:"nearest"})};li.append(bt);list.append(li)}}
    if(p%10===0||p===doc.numPages)msg.textContent=(p<doc.numPages?L("جارٍ البحث: ","Searching: ")+p+"/"+doc.numPages+" · ":"")+L("النتائج: ","Results: ")+n+L(" في "," on ")+pages+L(" صفحة"," page(s)")+(pages>CAP?L("، تظهر أول ",", showing the first ")+CAP:"");
  }
  if(words<doc.numPages*20)msg.textContent=L("هذا الكتاب صفحات مصوّرة، ولا يمكن البحث في معظم كلماته.","This book is scanned pictures; most of its words cannot be searched.");
  const cur=page;if(n&&FD.run===run){const pg=await doc.getPage(cur).catch(()=>null);if(pg&&cur===page)findMark(pg,token,renderSerial)}
}
// marks over the found words of the page on screen
async function findMark(pg,t,serial){
  findClear();if(!FD.q)return;const [whole,lo]=findNeed();if(whole.length<2)return;
  try{const items=(await pg.getTextContent()).items;if(t!==token||serial!==renderSerial)return;const v=pg.getViewport({scale:1}),k=findKey(items,lo),sh=$("lr-sheet");let g=0;
    // the words of a phrase one by one, when the page has them but not next to each other
    const needs=k.key.includes(whole)?[whole]:FD.q.split(/\s+/).map(w=>fold(w)).filter(w=>w.length>2).map(w=>lo?w.replace(/[ال]/g,""):w.replace(/s$/,""));
    for(const need of needs){if(need.length<2)continue;let i=k.key.indexOf(need);
    while(i>=0&&g++<200){const by=new Map();for(let x=i;x<i+need.length;x++){const [a,j]=k.at[x],r=by.get(a)||[j,j];r[0]=Math.min(r[0],j);r[1]=Math.max(r[1],j);by.set(a,r)}
      for(const [a,[j0,j1]] of by){const it=items[a],T=it.transform,len=it.str.length||1,rtl=it.dir==="rtl",f0=rtl?1-(j1+1)/len:j0/len,f1=rtl?1-j0/len:(j1+1)/len,sz=Math.hypot(T[0],T[1])||1,ux=T[0]/sz,uy=T[1]/sz,h=it.height||Math.hypot(T[2],T[3]);
        const P=[[f0,-.2],[f1,-.2],[f0,.95],[f1,.95]].map(([f,y])=>v.convertToViewportPoint(T[4]+ux*it.width*f-uy*h*y,T[5]+uy*it.width*f+ux*h*y)),X=P.map(q=>q[0]),Y=P.map(q=>q[1]),e=document.createElement("i");
        e.className="lf-mark";e.style.cssText="left:"+Math.min(...X)/v.width*100+"%;top:"+Math.min(...Y)/v.height*100+"%;width:"+(Math.max(...X)-Math.min(...X))/v.width*100+"%;height:"+(Math.max(...Y)-Math.min(...Y))/v.height*100+"%";sh.append(e)}
      i=k.key.indexOf(need,i+need.length)}}
    const m0=sh.querySelector(".lf-mark");if(FD.go&&m0){FD.go=false;const w=$("lr-view"),a=m0.getBoundingClientRect(),b=w.getBoundingClientRect();w.scrollTop+=a.top-b.top-b.height/3;w.scrollLeft+=a.left-b.left-b.width/3}
  }catch(_){}
}
const findOpen=v=>{const b=$("lr-findbox");b.hidden=v===undefined?!b.hidden:!v;$("lr-find").setAttribute("aria-expanded",String(!b.hidden));if(!b.hidden){$("lf-q").focus();$("lf-q").select()}else{FD.run++;FD.q="";findClear()}};
$("lr-find").onclick=()=>findOpen();$("lf-form").onsubmit=e=>{e.preventDefault();findRun()};
D.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="f"&&mode==="reader"&&pdf&&!pdf.protected){e.preventDefault();if(fs)fsExit();findOpen(true)}});
// night mode: only the page on screen changes, not the file and not the notes
const night=v=>{D.classList.toggle("lr-dark",v);$("lr-night").setAttribute("aria-pressed",String(v));try{v?localStorage.setItem("eelib-night","1"):localStorage.removeItem("eelib-night")}catch(_){}};
$("lr-night").onclick=()=>night(!D.classList.contains("lr-dark"));try{if(localStorage.getItem("eelib-night"))night(true)}catch(_){}
// contents: assets/library-toc.json for the books whose own outline is missing or lists only whole parts, else the PDF's own outline (two levels)
let tocJ=null;const tocs=()=>tocJ=tocJ||fetch("/assets/library-toc.json").then(r=>r.ok?r.json():{}).catch(()=>{tocJ=null;return{}});
async function readToc(doc,t){
  const own=book.hosted?(await tocs())[book.pdf.slice(7,-4)]:null;if(t!==token)return;
  if(own){const sel=$("lr-toc");sel.replaceChildren(new Option(L("📑 الفهرس","📑 Contents"),""));for(const [x,lv,n] of own)if(n<=doc.numPages)sel.append(new Option("\u00a0\u00a0".repeat(lv*2)+x+" · "+n,n));sel.hidden=false;return}
  try{const o=await doc.getOutline();if(t!==token||!o?.length)return;const sel=$("lr-toc");sel.replaceChildren(new Option(L("📑 الفهرس","📑 Contents"),""));
    for(const a of o)for(const [x,lv] of [[a,0],...(a.items||[]).map(y=>[y,1])]){let d=x.dest;if(typeof d==="string")d=await doc.getDestination(d);if(t!==token)return;if(!Array.isArray(d))continue;let n;try{n=typeof d[0]==="number"?d[0]:await doc.getPageIndex(d[0])}catch(_){continue}if(t!==token)return;sel.append(new Option("\u00a0\u00a0".repeat(lv*2)+x.title+" · "+(n+1),n+1))}
    sel.hidden=sel.options.length<2;
  }catch(_){}
}
$("lr-toc").onchange=e=>{const n=+e.target.value;e.target.value="";if(n&&pdf&&!inkPending){page=n;drawPage();readerControls()}};
function syncView(s){const e=$("ln-sync");if(!uid){e.textContent="";return}
  e.textContent=s.error?L("⚠️ رفض الحساب آخر مزامنة. كتابتك محفوظة على هذا الجهاز.","⚠️ The account refused the last sync. Your work is kept on this device."):s.pending?(navigator.onLine?L("🔄 جارٍ الإرسال إلى حسابك: ","🔄 Sending to your account: "):L("📴 محفوظ على هذا الجهاز، ويُرسل إلى حسابك عند عودة الإنترنت: ","📴 Kept on this device; sent to your account when the internet returns: "))+s.pending:navigator.onLine?L("☁️ كل كتابتك محفوظة في حسابك.","☁️ Everything is saved in your account."):L("📴 بلا إنترنت: اكتب كالمعتاد.","📴 Offline: write as usual.")}
LIBSTORE.onState(syncView);for(const ev of ["online","offline"])addEventListener(ev,()=>syncView(LIBSTORE.state()));
addEventListener("beforeunload",e=>{if(dirty&&D.open){e.preventDefault();e.returnValue=""}});
$("ln-export").onclick=()=>{const every=allNotes();if(!every.length)return;
  const out=[L("ملاحظاتي – بوابة الهندسة الكهربائية","My notes – Electrical Engineering Hub"),new Date().toLocaleDateString("en-GB"),""];
  const by=new Map();for(const n of every)(by.get(n.book)||by.set(n.book,[]).get(n.book)).push(n);
  for(const [b,ns] of by){out.push("== "+byId.get(b).title+" ==","");for(const n of ns.sort((a,c)=>a.page-c.page))out.push("["+L(...typeName(n)).replace(/^\S+\s/,"")+(b==="general"?"":" · "+L("صفحة ","Page ")+n.page)+"]",n.text,"")}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+out.join("\r\n")],{type:"text/plain;charset=utf-8"}));a.download="my-notes.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

function eligible(u){return !!u&&!window.MHKV&&!!u.email&&(u.emailVerified||u.providerData.some(p=>p.providerId==="google.com"))}
function noteCollection(){if(!uid||!user||firebase.auth().currentUser?.uid!==uid||window.MHKV)throw Error("account changed");return LIBSTORE.notes(uid,firebase.firestore().collection("users").doc(uid).collection("notes"))}
function noteStatus(ar,en){ui("ln-status",ar,en)}
function accountView(){
  $("ln-login").replaceChildren();$("ln-form").hidden=!uid;$("ln-list-wrap").hidden=!uid;
  if(window.MHKV){ui("ln-account","وضع معاينة المطوّر: الملاحظات الخاصة مخفية، ولا يمكن الحفظ.", "Developer preview: private notes hidden; saving disabled.");return}
  if(!user){ui("ln-account",L("سجّل الدخول لحفظ ملاحظاتك في حسابك.","Sign in to save notes to your account."),"Sign in to save notes to your account.");let a=document.createElement("a");a.href="/login.html?next="+encodeURIComponent("/library.html#notebook");a.className="tbtn";a.textContent=L("تسجيل الدخول","Sign in");$("ln-login").append(a);return}
  if(!uid){ui("ln-account","أكّد بريدك الإلكتروني من صفحة حسابك أولاً.","Verify your email on your profile first.");let a=document.createElement("a");a.href="/account.html";a.textContent=L("فتح حسابي","My account");$("ln-login").append(a);return}
  set("ln-account",L("🔒 خاصة بحسابك: ","🔒 Private to your account: ")+user.email);
}
function subscribeNotes(){
  if(!uid||!D.open||unsubscribe)return;let g=authGeneration;
  noteStatus("جارٍ جلب ملاحظاتك…","Loading your notes…");
  try{unsubscribe=noteCollection().where("kind","==","library").onSnapshot({includeMetadataChanges:true},s=>{
    if(g!==authGeneration||!uid)return;if(s.metadata.fromCache&&!loaded){noteStatus("بانتظار الاتصال لتأكيد الملاحظات.","Waiting for connection to confirm notes.");return}
    records=s.docs.map(d=>({id:d.id,...d.data()})).filter(n=>/^bk-[a-f0-9]{16}$/.test(n.id)&&byId.has(n.book)&&Number.isInteger(n.page)&&typeof n.text==="string");records.sort((a,b)=>(b.updated?.seconds||0)-(a.updated?.seconds||0));loaded=true;listFailed=false;drawNotes();if(!busy&&!dirty)noteStatus(s.metadata.fromCache?"آخر عرض في الذاكرة؛ اتصل للمزامنة.":"",s.metadata.fromCache?"Last in-memory view; reconnect to sync.":"");
  },()=>{if(g!==authGeneration)return;records=[];loaded=false;listFailed=true;drawNotes();noteStatus("تعذر جلب الملاحظات؛ تحقق من الاتصال وصلاحية الحساب.","Could not load notes; check connection and account permission.")});
    const a=unsubscribe,b=noteCollection().where("mark","==","text").onSnapshot({includeMetadataChanges:true},s=>{
      if(g!==authGeneration||!uid||s.metadata.fromCache&&!s.docs.length)return;texts=[];
      for(const d of s.docs){const n=d.data();if(n.kind!=="libraryInk"||!/^bi-[a-f0-9]{16}$/.test(d.id)||!byId.has(n.book)||!Number.isInteger(n.page))continue;try{const x=JSON.parse(n.text);if(x.m==="text"&&validInk(x))texts.push({id:d.id,book:n.book,page:n.page,text:x.t,ntype:"page",updated:n.updated})}catch(_){}}
      drawNotes()},()=>{});
    unsubscribe=()=>{a();b();texts=[]}}catch(_){noteStatus("تعذر ربط سجل الملاحظات.","Could not connect the notebook.")}
}
function clearAccount(u){
  bookmarkStop();inkReset();if(book?.protected&&pdf&&user?.uid!==u?.uid)clearPdf();
  authGeneration++;if(unsubscribe){unsubscribe();unsubscribe=null}user=u;uid=eligible(u)?u.uid:null;if(!window.MHKV)LIBSTORE.leave(uid);records=[];loaded=false;listFailed=false;busy=false;$("ln-search").value="";resetForm(book?.id||"general",page);$("ln-save").disabled=false;accountView();drawNotes();noteStatus("","");subscribeNotes();bookmarkStart();if(pdf&&D.open)inkOpen()
}
function startAuth(){authStarted=true;if(!window.firebase||!firebase.auth||!firebase.firestore){accountView();noteStatus("خدمة الحساب غير متاحة.","Account service is unavailable.");return}
  firebase.auth().onAuthStateChanged(u=>clearAccount(u),()=>clearAccount(null));}
function drawNotes(){
  if(!D.open)return;labels();let el=$("ln-list");el.replaceChildren();if(!uid||!loaded)return;
  const q=$("ln-search").value.trim().toLowerCase();const tf=$("ln-tfilter").value;let items=allNotes().filter(n=>(!tf||(n.ntype||"note")===tf)&&(!filterBook||!book||n.book===book.id)&&(!q||((byId.get(n.book)?.title||"")+" "+n.page+" "+n.text).toLowerCase().includes(q)));
  if(!items.length){let p=document.createElement("p");p.className="note";p.textContent=L("لا توجد ملاحظات مطابقة.","No matching notes.");el.append(p);return}
  items.forEach((n,i)=>{const row=document.createElement("article");row.className="lib-note";let h=document.createElement("b");h.textContent=(i+1)+". "+L(...typeName(n))+" · "+byId.get(n.book).title+(n.book==="general"?"":" — "+L("صفحة ","Page ")+n.page);let p=document.createElement("p");p.textContent=n.text;row.append(h,p);
    if(byId.get(n.book).pdf||byId.get(n.book).protected)row.append(btn(L("افتح الصفحة","Open page"),()=>openBook(n.book,n.page)));
    row.append(btn(L("تعديل","Edit"),()=>{if(n.ntype==="page"){textWant=n.id;openBook(n.book,n.page);return}if(!safeChange())return;editing=n.id;dirty=false;$("ln-book").value=n.book;$("ln-page").value=n.page;$("ln-text").value=n.text;$("ln-type").value=TYPES[n.ntype]?n.ntype:"note";labels();$("ln-text").focus()}),btn(L("حذف","Delete"),async()=>{if(!confirm(L("حذف هذه الملاحظة؟","Delete this note?")))return;let g=authGeneration;try{await noteCollection().doc(n.id).delete();if(g===authGeneration){if(editing===n.id)resetForm();noteStatus("حذفت الملاحظة.","Note deleted.")}}catch(_){if(g===authGeneration)noteStatus("لم تُحذف. تحقق من الاتصال.","Not deleted. Check connection.")}}));el.append(row)
  })
}
$("ln-current").onclick=()=>{if(book){$("ln-book").value=book.id;$("ln-page").value=page;dirty=true}};
$("ln-new").onclick=()=>{if(safeChange())resetForm(book?.id||$("ln-book").value,page)};
$("ln-search").oninput=drawNotes;$("ln-tfilter").onchange=drawNotes;$("ln-filter").onclick=()=>{filterBook=!filterBook;drawNotes()};
["ln-text","ln-page","ln-book","ln-type"].forEach(id=>$(id).addEventListener("input",()=>{dirty=true;noteStatus("لم تحفظ بعد.","Not saved yet.")}));
$("ln-form").onsubmit=async e=>{
  e.preventDefault();if(!uid||busy)return;const text=$("ln-text").value.trim(),bid=$("ln-book").value,p=Number($("ln-page").value);if(!text||text.length>5000||!byId.has(bid)||!Number.isInteger(p)||p<1||p>99999)return;
  const g=authGeneration,id=editing||"bk-"+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");busy=true;$("ln-save").disabled=true;noteStatus("جارٍ الحفظ…","Saving…");
  try{const ref=noteCollection().doc(id);await ref.set({kind:"library",book:bid,page:p,text,ntype:TYPES[$("ln-type").value]?$("ln-type").value:"note",updated:firebase.firestore.FieldValue.serverTimestamp()});if(g!==authGeneration)return;resetForm(bid,p);noteStatus("✓ حُفظت الملاحظة.","✓ Note saved.")}
  catch(_){if(g===authGeneration)noteStatus("لم يُؤكد الحفظ. أعد المحاولة.","Save not confirmed. Please retry.")}
  finally{if(g===authGeneration){busy=false;$("ln-save").disabled=false}}
};
new MutationObserver(()=>{if(D.open){labels();accountView();drawNotes()}}).observe(root,{attributes:true,attributeFilter:["data-lang"]});
// Per-account, per-page layer. The original document is never modified.
// Each stroke is its own bounded document; a second device can add strokes without overwriting a page.
let inkMode="hand",inkOff=null,inkReady=false,inkState=new Map(),inkStroke=null,inkEpoch=0,inkPending=0,inkUndo=[],inkRedo=[],inkBookmark=null,bookmarkOff=null;
const inkCanvas=$("lr-ink"), inkCtx=inkCanvas.getContext("2d"), inkTools=$("lr-inktools");
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");
const inkMessage=(ar,en)=>ui("lr-ink-status",ar,en);
function inkLabels(){
 const labels={hand:["✋ تمرير","✋ Pan"],pen:["✎ قلم","✎ Pen"],highlight:["▰ تظليل","▰ Highlight"],underline:["＿ تسطير","＿ Underline"],text:["🅣 نص","🅣 Text"],eraser:["⌫ ممحاة","⌫ Eraser"],undo:["↶ تراجع","↶ Undo"],redo:["↷ إعادة","↷ Redo"],bookmark:[inkBookmark?"★ محفوظة":"☆ علامة",inkBookmark?"★ Bookmarked":"☆ Bookmark"]};
 for(const [k,v] of Object.entries(labels)){const e=$("ink-"+k);if(!e)continue;e.textContent=L(...v);if(["hand","pen","highlight","underline","text","eraser"].includes(k))e.setAttribute("aria-pressed",String(inkMode===k));}
 $("ink-bookmark").setAttribute("aria-pressed",String(!!inkBookmark));
}
function inkControls(){
 inkTools.hidden=!pdf||$("lr-canvas").hidden;
 const writable=!!uid&&inkReady&&!!pdf;
 for(const k of ["pen","highlight","underline","text","eraser","bookmark"])$("ink-"+k).disabled=!writable;
 $("ink-undo").disabled=!writable||!inkUndo.length;$("ink-redo").disabled=!writable||!inkRedo.length;
 inkCanvas.classList.toggle("drawing",!!uid&&inkReady&&inkMode!=="hand");inkLabels();
}
function inkReset(){
 inkEpoch++;textClose();if(inkOff){inkOff();inkOff=null}inkReady=false;inkState.clear();inkStroke=null;inkUndo=[];inkRedo=[];inkBookmark=null;inkCanvas.hidden=true;inkCanvas.width=inkCanvas.height=1;inkTools.hidden=true;inkMessage("","");
}
function inkOpen(){
 inkReset();if(!pdf||!D.open||$("lr-canvas").hidden)return;
 const c=$("lr-canvas");inkCanvas.width=c.width;inkCanvas.height=c.height;inkCanvas.hidden=false;inkTools.hidden=false;inkControls();
 if(!uid){inkMessage("سجّل دخولك ببريد مؤكد لاستخدام أدوات التأشير الخاصة وحفظها.","Sign in with a verified email for private annotations.");return}
 const g=inkEpoch, key=book.id+":"+page;
 inkMessage("جارٍ جلب تأشيراتك الخاصة…","Loading your private annotations…");
 try{inkOff=noteCollection().where("inkPage","==",key).onSnapshot({includeMetadataChanges:true},snap=>{
   if(g!==inkEpoch)return;if(snap.metadata.fromCache&&!inkReady){inkMessage("بانتظار اتصال آمن بالحساب…","Waiting for account connection…");return}
   inkState=new Map();inkBookmark=null;
   for(const d of snap.docs){const n=d.data();if(n.book!==book.id||n.page!==page)continue;
    if(n.kind==="libraryBookmark"&&/^bm-[a-f0-9]{16}$/.test(d.id)){inkBookmark=d.id;continue}
    if(n.kind!=="libraryInk"||!/^bi-[a-f0-9]{16}$/.test(d.id))continue;
    try{const s=JSON.parse(n.text);if(validInk(s))inkState.set(d.id,{s,n})}catch(_){}
   }
   inkReady=true;inkPaint();inkControls();
   if(textWant){const id=textWant,v=inkState.get(id);textWant="";if(v&&v.s.m==="text"){inkMode="text";inkControls();textOpen(v.s.p[0],{id,...v});$("lr-view").scrollIntoView({block:"nearest"})}}
   if(!inkPending)inkMessage("✓ تأشيراتك محفوظة.","✓ Your annotations are saved.");
 },()=>{if(g!==inkEpoch)return;inkReady=false;inkState.clear();inkPaint();inkControls();inkMessage("تعذّر جلب التأشيرات. أعد فتح الصفحة.","Annotations unavailable. Reopen the page.")});}
 catch(_){inkMessage("تعذّر الاتصال بالحساب.","Account connection unavailable.")}
}
function validInk(s){if(s&&s.m==="text")return typeof s.t==="string"&&s.t.trim().length>0&&s.t.length<=TEXT_MAX&&/^#[0-9a-f]{6}$/i.test(s.c)&&Number.isFinite(s.w)&&s.w>=1&&s.w<=12&&Array.isArray(s.p)&&s.p.length===1&&Array.isArray(s.p[0])&&s.p[0].length===2&&s.p[0].every(v=>Number.isInteger(v)&&v>=0&&v<=10000);
 return s&&["pen","highlight","underline"].includes(s.m)&&/^#[0-9a-f]{6}$/i.test(s.c)&&Number.isFinite(s.w)&&s.w>=1&&s.w<=12&&Array.isArray(s.p)&&s.p.length>0&&s.p.length<=220&&s.p.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isInteger(v)&&v>=0&&v<=10000))}
// ---- typed text on the page: kept like a stroke, {m:"text",t,c,w,p:[[x,y]]}; x is the right edge for Arabic, the left edge for other text
const TEXT_MAX=600;let textDraft=null;
function textLayout(s){const w=inkCanvas.width,h=inkCanvas.height,ctx=inkCtx,fs=Math.max(9,w*(.010+.0022*s.w)),lh=fs*1.45,rtl=/^[^A-Za-z\u0600-\u06ff]*[\u0600-\u06ff]/.test(s.t),x=s.p[0][0]*w/10000,y=s.p[0][1]*h/10000;
 ctx.font="600 "+fs+"px system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif";const room=Math.max(fs*5,(rtl?x:w-x)-fs*.6),lines=[];
 for(const para of s.t.split("\n")){let cur="";for(let word of para.split(" ")){while(ctx.measureText(word).width>room&&word.length>1){let n=word.length;while(n>1&&ctx.measureText(word.slice(0,n)).width>room)n--;if(cur){lines.push(cur);cur=""}lines.push(word.slice(0,n));word=word.slice(n)}const t=cur?cur+" "+word:word;if(cur&&ctx.measureText(t).width>room){lines.push(cur);cur=word}else cur=t}lines.push(cur)}
 const bw=Math.max(fs,...lines.map(l=>ctx.measureText(l).width))+fs*.6,bh=lines.length*lh+fs*.3;return{fs,lh,rtl,lines,bw,bh,left:rtl?Math.max(0,x-bw):Math.max(0,Math.min(x,w-bw)),top:Math.max(0,Math.min(y,h-bh))}}
function paintText(s,edit){const ctx=inkCtx;ctx.save();const b=textLayout(s);ctx.fillStyle="rgba(255,255,255,.86)";ctx.fillRect(b.left,b.top,b.bw,b.bh);if(edit){ctx.setLineDash([6,4]);ctx.strokeStyle="#1465a9";ctx.lineWidth=2;ctx.strokeRect(b.left,b.top,b.bw,b.bh)}
 ctx.fillStyle=s.c;ctx.textBaseline="top";ctx.direction=b.rtl?"rtl":"ltr";ctx.textAlign=b.rtl?"right":"left";b.lines.forEach((l,i)=>ctx.fillText(l,b.rtl?b.left+b.bw-b.fs*.3:b.left+b.fs*.3,b.top+b.fs*.25+i*b.lh));ctx.restore()}
function textAt(p){const x=p[0]*inkCanvas.width/10000,y=p[1]*inkCanvas.height/10000;for(const [id,v] of [...inkState].reverse())if(v.s.m==="text"){inkCtx.save();const b=textLayout(v.s);inkCtx.restore();if(x>=b.left&&x<=b.left+b.bw&&y>=b.top&&y<=b.top+b.bh)return{id,...v}}return null}
function textClose(){if(!textDraft)return;textDraft=null;$("it-box").hidden=true;$("it-text").value="";inkPaint()}
function textOpen(p,at){const old=at||textAt(p);if(old){$("lr-ink-color").value=old.s.c;$("lr-width").value=old.s.w}
 textDraft={id:old?old.id:"",n:old?old.n:null,s:old?{...old.s}:{m:"text",c:$("lr-ink-color").value,w:Number($("lr-width").value),p:[p],t:""}};
 $("it-save").textContent=L("حفظ النص","Save text");$("it-cancel").textContent=L("إلغاء","Cancel");$("it-del").textContent=L("حذف النص","Delete text");$("it-del").hidden=!old;const t=$("it-text");t.placeholder=L("اكتب ملاحظتك على الصفحة…","Type your note on the page…");t.setAttribute("aria-label",t.placeholder);t.value=textDraft.s.t;$("it-box").hidden=false;inkPaint();t.focus()}
async function textSave(){const d=textDraft;if(!d||inkPending)return;const t=$("it-text").value.trim();if(!t){textClose();return}const s={...d.s,t,c:$("lr-ink-color").value,w:Number($("lr-width").value)};
 const n={kind:"libraryInk",book:book.id,page,inkPage:book.id+":"+page,text:JSON.stringify(s),mark:"text"};if(!validInk(s)||n.text.length>5000)return;$("it-save").disabled=true;
 const ok=await inkWrite({id:"bi-"+rid(),n,action:"add"});if(ok&&d.id)await inkWrite({id:d.id,n:d.n,action:"remove"});$("it-save").disabled=false;if(ok&&textDraft===d)textClose()}
function paintStroke(s){
 if(s.m==="text"){paintText(s);return}
 const w=inkCanvas.width,h=inkCanvas.height,pts=s.p,ctx=inkCtx;
 if(!pts.length)return;
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=s.c;ctx.fillStyle=s.c;ctx.globalAlpha=s.m==="highlight"?.28:1;ctx.lineWidth=Math.max(1,w*(s.m==="highlight"?.005:.0015)*s.w);
 const px=p=>p[0]*w/10000,py=p=>p[1]*h/10000;
 ctx.beginPath();ctx.moveTo(px(pts[0]),py(pts[0]));
 if(s.m==="underline"){const last=pts[pts.length-1];ctx.lineTo(px(last),py(pts[0]))}
 else for(const p of pts.slice(1))ctx.lineTo(px(p),py(p));
 if(pts.length===1){ctx.arc(px(pts[0]),py(pts[0]),ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}else ctx.stroke();ctx.restore();
}
function inkPaint(){inkCtx.clearRect(0,0,inkCanvas.width,inkCanvas.height);for(const [id,v] of inkState)if(!textDraft||textDraft.id!==id)paintStroke(v.s);if(inkStroke&&inkStroke.s)paintStroke(inkStroke.s);if(textDraft)paintText({...textDraft.s,t:$("it-text").value||"…",c:$("lr-ink-color").value,w:Number($("lr-width").value)},true)}
function pt(e){const r=inkCanvas.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*10000),Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*10000)]}
function nearSegment(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],v=dx*dx+dy*dy;const t=v?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/v)):0;return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)}
function eraseNear(p){const tx=textAt(p);if(tx)return tx;let hit=null,min=Infinity;for(const [id,v] of inkState){if(v.s.m==="text")continue;const ps=v.s.p;const points=v.s.m==="underline"?[ps[0],[ps.at(-1)[0],ps[0][1]]]:ps;for(let i=0;i<points.length;i++){const d=nearSegment(p,points[i],points[Math.max(0,i-1)]);if(d<min){min=d;hit={id,...v}}}}return min<300?hit:null}
async function inkWrite(op,history=true){
 if(!uid||!inkReady)return false;
 const g=inkEpoch, ag=authGeneration;inkPending++;inkControls();
 try{
   const ref=noteCollection().doc(op.id);
   if(op.action==="add")await ref.set({...op.n,updated:firebase.firestore.FieldValue.serverTimestamp()});else await ref.delete();
   if(g===inkEpoch&&ag===authGeneration){if(history){inkUndo.push(op);inkRedo=[]}inkMessage("✓ حُفظت.","✓ Saved.")}
   return g===inkEpoch&&ag===authGeneration;
 }catch(_){if(g===inkEpoch)inkMessage("لم يُؤكد الحفظ. أعد المحاولة.","Save not confirmed. Retry.");return false}
 finally{inkPending--;if(g===inkEpoch)inkControls()}
}
for(const k of ["hand","pen","highlight","underline","text","eraser"])$("ink-"+k).onclick=()=>{textClose();inkMode=k;inkControls();if(k==="text")inkMessage("اضغط على موضع في الصفحة لتكتب فيه، أو على نص كتبته لتعدّله.","Tap a place on the page to type there, or a text of yours to edit it.")};
$("it-box").onsubmit=e=>{e.preventDefault();textSave()};$("it-cancel").onclick=textClose;$("it-text").oninput=inkPaint;for(const k of ["lr-ink-color","lr-width"])$(k).addEventListener("input",()=>{if(textDraft)inkPaint()});
$("it-del").onclick=async()=>{const d=textDraft;if(d&&d.id&&!inkPending&&await inkWrite({id:d.id,n:d.n,action:"remove"}))textClose()};
$("it-box").addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();textClose()}else e.stopPropagation()});
let penSeen=false;   // once a stylus is used, a resting palm or finger no longer draws
inkCanvas.addEventListener("pointerdown",e=>{
 if(e.pointerType==="pen")penSeen=true;else if(penSeen&&e.pointerType==="touch")return;
 if(!uid||!inkReady||inkMode==="hand"||!e.isPrimary||e.button!==0)return;e.preventDefault();
 const p=pt(e);if(inkMode==="text"){if(textDraft&&$("it-text").value.trim()&&!textAt(p)){textDraft.s.p=[p];inkPaint()}else textOpen(p);return}if(inkMode==="eraser"){const hit=eraseNear(p);if(hit)inkWrite({id:hit.id,n:hit.n,action:"remove"});return}
 const color=inkMode==="highlight"&&$("lr-ink-color").value==="#1976d2"?"#ffda27":$("lr-ink-color").value;
 inkStroke={pointer:e.pointerId,s:{m:inkMode,c:color,w:Number($("lr-width").value),p:[p]}};inkCanvas.setPointerCapture(e.pointerId);inkPaint()
});
inkCanvas.addEventListener("pointermove",e=>{if(!inkStroke||e.pointerId!==inkStroke.pointer)return;e.preventDefault();const p=pt(e),ps=inkStroke.s.p,last=ps.at(-1);if(Math.hypot(p[0]-last[0],p[1]-last[1])<12)return;if(ps.length<220)ps.push(p);else ps[ps.length-1]=p;inkPaint()});
inkCanvas.addEventListener("pointerup",e=>{if(!inkStroke||e.pointerId!==inkStroke.pointer)return;const s=inkStroke.s;inkStroke=null;inkPaint();const n={kind:"libraryInk",book:book.id,page,inkPage:book.id+":"+page,text:JSON.stringify(s)};if(validInk(s)&&n.text.length<=5000)inkWrite({id:"bi-"+rid(),n,action:"add"})});
inkCanvas.addEventListener("pointercancel",()=>{inkStroke=null;inkPaint()});
const inverse=op=>({...op,action:op.action==="add"?"remove":"add"});
$("ink-undo").onclick=async()=>{const op=inkUndo.at(-1);if(op&&await inkWrite(inverse(op),false)){inkUndo.pop();inkRedo.push(op);inkControls()}};
$("ink-redo").onclick=async()=>{const op=inkRedo.at(-1);if(op&&await inkWrite(op,false)){inkRedo.pop();inkUndo.push(op);inkControls()}};
$("ink-bookmark").onclick=async()=>{const n={kind:"libraryBookmark",book:book.id,page,inkPage:book.id+":"+page,text:"Bookmark"};await inkWrite({id:inkBookmark||"bm-"+rid(),n,action:inkBookmark?"remove":"add"},false)};
const bookmarkList=document.createElement("div");bookmarkList.id="ln-bookmarks";$("ln-list-wrap").prepend(bookmarkList);
function bookmarkStop(){if(bookmarkOff){bookmarkOff();bookmarkOff=null}bookmarkList.replaceChildren()}
function bookmarkStart(){
 bookmarkStop();if(!uid||!D.open)return;const g=authGeneration;
 try{bookmarkOff=noteCollection().where("kind","==","libraryBookmark").onSnapshot({includeMetadataChanges:true},snap=>{
  if(g!==authGeneration||snap.metadata.fromCache)return;bookmarkList.replaceChildren();if(snap.empty)return;
  const h=document.createElement("h4");h.textContent=L("صفحات المراجعة المحفوظة","Bookmarked review pages");bookmarkList.append(h);
  for(const d of snap.docs){const n=d.data(),b=byId.get(n.book);if(b&&Number.isInteger(n.page))bookmarkList.append(btn(b.title+" · "+n.page,()=>openBook(n.book,n.page)))}
 },()=>bookmarkList.replaceChildren())}catch(_){}
}
D.addEventListener("close",bookmarkStop);
// Encrypted manuals: existing exam-project keys and existing authorization rules are reused.
const ub64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
setTimeout(resumeAll,4000);
async function loadProtected(t){
 const mid=book.manual, ea=window.EXA, u=ea?.auth().currentUser, su=firebase.auth().currentUser;
 if(!u||!su||!eligible(su)||u.email.toLowerCase()!==su.email.toLowerCase()||window.MHKV)throw Error("Sign in to the approved account");
 const gate=await window.EXAM.examGate(u);if(!gate.ok&&gate.why!=="notapproved")throw Error("Access denied");
 const [meta,kd]=await Promise.all([fetch("/manuals/"+encodeURIComponent(mid)+"/meta.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("not found");return r.json()}),ea.firestore().collection("manualKeys").doc(mid).get({source:"server"})]);
 if(t!==token)return;const k=kd.data();if(!k||k.v!==meta.v||!Array.isArray(meta.pages))throw Error("Not activated");
 const key=await crypto.subtle.importKey("raw",ub64(k.k),"AES-GCM",false,["decrypt"]);
 if(t!==token)return;pdf={protected:true,numPages:meta.pages.length,meta,key,mid,examUid:u.uid,siteUid:su.uid};page=Math.min(page,pdf.numPages);readerState="ready";await drawPage()
}
async function renderProtected(t,serial,doc,p){
 if(window.EXA?.auth().currentUser?.uid!==doc.examUid||firebase.auth().currentUser?.uid!==doc.siteUid){clearPdf();throw Error("Account changed")}
 const url="/manuals/"+encodeURIComponent(doc.mid)+"/p"+String(p).padStart(3,"0")+".bin?v="+encodeURIComponent(doc.meta.v);
 const enc=await fetch(url,{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Page unavailable");return r.arrayBuffer()});
 const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:ub64(doc.meta.pages[p-1].iv),additionalData:new TextEncoder().encode(doc.mid)},doc.key,enc);
 const blob=new Blob([plain],{type:"image/webp"});let bmp;try{bmp=await createImageBitmap(blob)}catch(_){const obj=URL.createObjectURL(blob);try{bmp=await new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=fail;i.src=obj})}finally{URL.revokeObjectURL(obj)}}
 if(t!==token||serial!==renderSerial){bmp.close?.();return}
 const vw=$("lr-view").clientWidth,c=$("lr-canvas"),w=(D.classList.contains("lr-full")?Math.max(220,Math.min(vw-(vw<700?8:76),($("lr-view").clientHeight-6)*bmp.width/bmp.height,1100)):Math.max(220,vw-18))*zoom, h=w*(bmp.height/bmp.width),dpr=Math.min(devicePixelRatio||1,2);c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.width=Math.round(w)+"px";c.style.height="auto";c.hidden=false;
 const x=c.getContext("2d",{alpha:false});x.drawImage(bmp,0,0,c.width,c.height);bmp.close?.();
 const mark=firebase.auth().currentUser.email+" · "+new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"Asia/Baghdad"}).format(new Date());
 x.save();x.globalAlpha=.16;x.fillStyle="#164d70";x.font="600 "+Math.max(13,Math.round(c.width/38))+"px sans-serif";x.translate(c.width/2,c.height/2);x.rotate(-Math.PI/6);for(let y=-c.height;y<c.height;y+=c.width/4)for(let a=-c.width*2;a<c.width*2;a+=x.measureText(mark).width+c.width/7)x.fillText(mark,a,y);x.restore();
 ui("lr-state","صفحة محمية "+p+" من "+doc.numPages,"Protected page "+p+" of "+doc.numPages);readerControls();inkOpen();dispatchEvent(new CustomEvent("mhk-reading",{detail:{book:book.id,title:book.title,page:p,pages:doc.numPages}}))
}
// One row for each lab, with its Arabic and English manual, numbered and filtered by name, language and length.
let plabs=null;const pf={q:"",l:"",n:""};
async function protectedCatalog(){
 const host=$("lib-protected");if(!host)return;
 try{const list=await fetch("/manuals/index.json",{cache:"no-cache"}).then(r=>r.json()),by=new Map();
  for(const m of list){if(!/^[a-zA-Z0-9-]+$/.test(m.id))continue;const b={id:"m-"+m.id,title:L(m.title.ar,m.title.en),protected:true,manual:m.id};byId.set(b.id,b);books.push(b);const o=document.createElement("option");o.value=b.id;o.textContent=b.title;$("ln-book").append(o);
   const x=/^(.+)-(ar|en)$/.exec(m.id),k=x?x[1]:m.id,g=by.get(k)||by.set(k,{ar:m.title.ar.replace(/\s*\((بالعربية|بالإنكليزية)\)\s*$/,"").replace(/^ملزمة\s+/,""),en:m.title.en.replace(/\s*\((Arabic|English)\)\s*$/,"").replace(/ manual$/,""),demo:/^demo-/.test(k),f:{}}).get(k);g.f[x?x[2]:"ar"]={id:b.id,n:+m.n||0}}
  plabs=[...by.values()];protectedView();if(D.open){drawNotes();bookmarkStart()}}
 catch(_){host.append(document.createTextNode(L("تعذر تحميل قائمة المراجع المحمية.","Protected catalog unavailable.")))}
}
function protectedView(){
 const host=$("lib-protected");if(!host||!plabs)return;const el=(t,x)=>{const e=document.createElement(t);if(x!==undefined)e.textContent=x;return e};
 const demo=plabs.filter(g=>g.demo).length;$("lib-pn").textContent=(plabs.length-demo)+L(" مختبراً"," labs")+(demo?L(" ونموذج تجريبي"," and a demo"):"")+" · "+plabs.reduce((a,g)=>a+Object.keys(g.f).length,0)+L(" ملفاً"," files");
 const bar=el("div");bar.className="lb-s";const field=(ar,en,e)=>{const l=el("label",L(ar,en));l.append(e);bar.append(l);return e};
 const sel=(k,o)=>{const s=el("select");for(const [v,a,e] of o)s.append(new Option(L(a,e),v));s.value=pf[k];s.dataset.k=k;s.onchange=()=>{pf[k]=s.value;rows()};return s};
 const q=field("اسم المختبر","Lab name",el("input"));q.type="search";q.id="lib-pq";q.value=pf.q;q.placeholder=L("اكتب أو اختر من القائمة","Type, or pick from the list");q.setAttribute("list","lib-pd");const d=el("datalist");d.id="lib-pd";for(const g of plabs){const o=el("option");o.value=L(g.ar,g.en);d.append(o)}bar.append(d);q.oninput=()=>{pf.q=q.value;rows()};
 field("لغة الملزمة","Manual language",sel("l",[["","الكل","All"],["ar","العربية","Arabic"],["en","الإنكليزية","English"],["both","متوفرة باللغتين","In both languages"]]));
 field("عدد الصفحات","Pages",sel("n",[["","الكل","All"],["s","35 صفحة أو أقل","35 or fewer"],["m","من 36 إلى 45","36 to 45"],["b","أكثر من 45","More than 45"]]));
 const clear=btn(L("مسح التصفية","Clear filters"),()=>{pf.q=pf.l=pf.n="";protectedView()});clear.className="tbtn ghost";clear.id="lib-px";bar.append(clear);
 const wrap=el("div");wrap.style.overflowX="auto";const tb=el("table");tb.className="tbl";const hr=el("tr");for(const h of ["#",L("المختبر","Lab"),L("الملزمة العربية","Arabic manual"),L("الملزمة الإنكليزية","English manual")])hr.append(el("th",h));const th=el("thead"),body=el("tbody");th.append(hr);tb.append(th,body);wrap.append(tb);const msg=el("p");msg.className="note";msg.setAttribute("role","status");
 const nz=s=>s.toLowerCase().replace(/[\u064b-\u0652]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي"),size=n=>n<=35?"s":n<=45?"m":"b";
 function rows(){body.replaceChildren();const w=nz(pf.q).split(/\s+/).filter(Boolean);let i=0;
  for(const g of plabs){const t=nz(g.ar+" "+g.en);if(!w.every(x=>t.includes(x)))continue;if(pf.l==="both"&&!(g.f.ar&&g.f.en))continue;
   const show=k=>g.f[k]&&(!pf.l||pf.l==="both"||pf.l===k)&&(!pf.n||size(g.f[k].n)===pf.n);if(!show("ar")&&!show("en"))continue;
   const r=el("tr");r.append(el("td",++i),el("td",L(g.ar,g.en)));for(const k of ["ar","en"]){const c=el("td");if(show(k)){const f=g.f[k],b=btn("🔒 "+(k==="ar"?L("العربية","Arabic"):L("الإنكليزية","English"))+(f.n?" · "+f.n+L(" صفحة"," pages"):""),()=>openBook(f.id));b.className="lib-read";b.setAttribute("aria-label",byId.get(f.id).title);c.append(b)}else c.textContent="—";r.append(c)}body.append(r)}
  msg.textContent=pf.q||pf.l||pf.n?L("المختبرات المطابقة: ","Matching labs: ")+i:"";clear.hidden=!(pf.q||pf.l||pf.n)}
 host.replaceChildren(bar,msg,wrap);rows()
}
new MutationObserver(protectedView).observe(root,{attributes:true,attributeFilter:["data-lang"]});
protectedCatalog();
if(window.EXA)window.EXA.auth().onAuthStateChanged(u=>{if(pdf?.protected&&u?.uid!==pdf.examUid){clearPdf();ui("lr-state","انتهت جلسة القراءة المحمية.","Protected reading session ended.")}});


// ===== Full-screen reading: the page fills the screen, the tools sit in a thin rail that can be dragged to either side,
// folded to a small tab, pinch or ctrl+wheel zooms, a swipe turns the page, and another source opens from the rail.
const RAIL=document.createElement("div");RAIL.id="lr-rail";RAIL.hidden=true;
RAIL.innerHTML='<div class="rl-grip" id="rl-grip" title="⇄"><span></span></div><button id="rl-fold" type="button">⟨</button><div class="rl-body" id="rl-body"><select id="rl-src" aria-label="Source"></select><div class="rl-pg"><button id="rl-prev" type="button">▲</button><b id="rl-num">1</b><button id="rl-next" type="button">▼</button></div><button id="rl-zin" type="button">＋</button><button id="rl-zfit" type="button">⤢</button><button id="rl-zout" type="button">－</button><button id="rl-night" type="button">🌙</button><span class="rl-sep"></span><div id="rl-ink"></div><span class="rl-sep"></span><button id="rl-exit" type="button">⛶</button></div>';
D.append(RAIL);
const FSB=document.createElement("button");FSB.type="button";FSB.id="lr-fs";FSB.textContent="⛶";$("lr-tools").prepend(FSB);
let fs=false,inkHome=null,railSide="right";
const tip=()=>{FSB.title=L("ملء الشاشة","Full screen");$("rl-exit").title=L("الخروج من ملء الشاشة","Exit full screen");$("rl-fold").title=L("طيّ الشريط","Fold the bar");$("rl-prev").title=L("الصفحة السابقة","Previous page");$("rl-next").title=L("الصفحة التالية","Next page");$("rl-zin").title=L("تكبير","Zoom in");$("rl-zout").title=L("تصغير","Zoom out");$("rl-night").title=L("وضع ليلي","Night mode");$("rl-zfit").title=L("على عرض الشاشة","Fit width");$("rl-grip").title=L("اسحب الشريط إلى الجهة الأخرى","Drag the bar to the other side")};
function railSync(){if(!fs)return;$("rl-num").textContent=pdf?page+"/"+pdf.numPages:"…";$("rl-prev").disabled=!pdf||page<=1;$("rl-next").disabled=!pdf||page>=pdf.numPages;
 const sel=$("rl-src");if(sel.options.length!==books.length-1){sel.replaceChildren();for(const b of books){if(!b.pdf&&!b.protected)continue;sel.append(new Option((b.protected?"🔒 ":"")+b.title,b.id))}}sel.value=book?.id||""}
function railPlace(){RAIL.classList.toggle("rl-left",railSide==="left");try{localStorage.setItem("eelib-rail",railSide)}catch(_){}}
try{railSide=localStorage.getItem("eelib-rail")==="left"?"left":"right"}catch(_){}
function fsEnter(){if(fs||mode!=="reader")return;fs=true;D.classList.add("lr-full");RAIL.hidden=false;inkHome=inkTools.parentNode;$("rl-ink").append(inkTools);
 RAIL.classList.toggle("rl-folded",matchMedia("(max-width:600px)").matches&&false);railPlace();tip();railSync();
 try{if(D.requestFullscreen&&!document.fullscreenElement)D.requestFullscreen({navigationUI:"hide"}).catch(()=>{})}catch(_){}
 zoom=1;drawPage()}
function fsExit(){if(!fs)return;fs=false;D.classList.remove("lr-full");RAIL.hidden=true;if(inkHome)inkHome.insertBefore(inkTools,$("lr-ink-status"));
 try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(_){}zoom=1;if(pdf)drawPage()}
FSB.onclick=fsEnter;$("rl-exit").onclick=fsExit;
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&fs)fsExit()});
$("rl-fold").onclick=()=>{RAIL.classList.toggle("rl-folded");$("rl-fold").textContent=RAIL.classList.contains("rl-folded")?"⟩":"⟨"};
$("rl-prev").onclick=()=>$("lr-prev").click();$("rl-next").onclick=()=>$("lr-next").click();
$("rl-zin").onclick=()=>$("lr-plus").click();$("rl-zout").onclick=()=>$("lr-minus").click();$("rl-night").onclick=()=>$("lr-night").click();$("rl-zfit").onclick=()=>{if(!inkPending&&pdf){zoom=1;drawPage();readerControls()}};
$("rl-src").onchange=e=>{const id=e.target.value;if(id&&id!==book?.id){openBook(id);setTimeout(railSync,50)}};
addEventListener("mhk-reading",railSync);
// drag the rail by its grip: it follows the finger, then settles on the nearer side; its height stays where it was left
(()=>{const g=$("rl-grip");let sx=0,sy=0,top0=0,drag=false;
 g.addEventListener("pointerdown",e=>{drag=true;sx=e.clientX;sy=e.clientY;top0=RAIL.offsetTop;g.setPointerCapture(e.pointerId);RAIL.classList.add("rl-drag")});
 g.addEventListener("pointermove",e=>{if(!drag)return;RAIL.style.left=Math.max(0,Math.min(innerWidth-RAIL.offsetWidth,e.clientX-RAIL.offsetWidth/2))+"px";RAIL.style.right="auto";RAIL.style.top=Math.max(4,Math.min(innerHeight-60,top0+e.clientY-sy))+"px"});
 const end=e=>{if(!drag)return;drag=false;RAIL.classList.remove("rl-drag");RAIL.style.left="";RAIL.style.right="";const moved=Math.abs(e.clientX-sx)>8||Math.abs(e.clientY-sy)>8;if(!moved){RAIL.classList.toggle("rl-folded");return}railSide=e.clientX<innerWidth/2?"left":"right";railPlace()};
 g.addEventListener("pointerup",end);g.addEventListener("pointercancel",end)})();
// pinch to zoom (two fingers), ctrl + wheel on a computer, and a sideways swipe to turn the page when the page fits the screen
(()=>{const v=$("lr-view"),sh=$("lr-sheet"),P=new Map();let d0=0,z0=1,sw=null;
 const handOn=()=>!$("ink-hand")||$("ink-hand").getAttribute("aria-pressed")!=="false";
 v.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch")return;P.set(e.pointerId,e);if(P.size===2){const[a,b]=[...P.values()];d0=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);z0=zoom;sw=null}else if(P.size===1&&handOn())sw={x:e.clientX,y:e.clientY,t:Date.now(),sx:v.scrollLeft}});
 v.addEventListener("pointermove",e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,e);if(P.size===2&&d0){const[a,b]=[...P.values()];const f=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/d0;sh.style.transformOrigin="center top";sh.style.transform="scale("+Math.max(.65/z0,Math.min(3.5/z0,f))+")"}});
 const up=e=>{if(!P.has(e.pointerId))return;const was=P.size;P.delete(e.pointerId);
  if(was===2&&d0){const m=/scale\(([\d.]+)\)/.exec(sh.style.transform);sh.style.transform="";d0=0;if(m&&!inkPending&&pdf){zoom=Math.max(.65,Math.min(3.5,z0*+m[1]));drawPage();readerControls()}return}
  if(sw&&P.size===0&&pdf&&!inkPending){const dx=e.clientX-sw.x,dy=e.clientY-sw.y;if(Date.now()-sw.t<600&&Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy)&&v.scrollWidth<=v.clientWidth+4){(dx<0?$("lr-next"):$("lr-prev")).click()}}sw=null};
 v.addEventListener("pointerup",up);v.addEventListener("pointercancel",up);
 v.addEventListener("wheel",e=>{if(!(e.ctrlKey||e.metaKey)||!pdf||inkPending)return;e.preventDefault();zoom=Math.max(.65,Math.min(3.5,zoom*(e.deltaY<0?1.12:1/1.12)));clearTimeout(v._wz);v._wz=setTimeout(()=>{drawPage();readerControls()},120)},{passive:false});
 D.addEventListener("keydown",e=>{if(mode!=="reader"||!pdf||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.key==="ArrowRight"||e.key==="PageDown"){e.preventDefault();$(root.dir==="rtl"&&e.key==="ArrowRight"?"lr-prev":"lr-next").click()}
  else if(e.key==="ArrowLeft"||e.key==="PageUp"){e.preventDefault();$(root.dir==="rtl"&&e.key==="ArrowLeft"?"lr-next":"lr-prev").click()}
  else if(e.key==="f"&&!e.ctrlKey&&!e.metaKey){fs?fsExit():fsEnter()}})})();
// on a phone the rail covers the page's edge: a light tap on the page hides it, another tap brings it back
(()=>{const v=$("lr-view");let t0=null;
 v.addEventListener("pointerdown",e=>{t0=fs&&e.isPrimary?{x:e.clientX,y:e.clientY,t:Date.now()}:null});
 v.addEventListener("pointerup",e=>{if(!t0||!fs)return;const tap=Date.now()-t0.t<300&&Math.hypot(e.clientX-t0.x,e.clientY-t0.y)<10;t0=null;
  const inking=$("ink-hand")&&$("ink-hand").getAttribute("aria-pressed")==="false";
  if(tap&&!inking&&matchMedia("(max-width:820px)").matches)RAIL.classList.toggle("rl-hide")})})();
D.addEventListener("close",fsExit);
const hash=()=>{if(location.hash==="#notebook"){openNotes()}else{const m=/^#book-(b[0-9]{3}|h-[a-z0-9-]+)(?:@([0-9]{1,5}))?$/.exec(location.hash);if(m)openBook(m[1],+m[2]||0)}};
window.addEventListener("hashchange",hash);hash();
})();
