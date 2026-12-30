/* /exam/live.html: join a live session by its code or QR (?c=123456), start one (teacher: his sections; department coordinator:
   his department; developer: everyone), see the host's sessions and who joined each (#s=<id>). The page-following itself is
   assets/live.js (window.MHKLive), loaded on every page. */
(() => {
const X = window.EXAM, $ = id => document.getElementById(id), bi = X.bi, esc = X.esc, root = $("lv-root");
const ar = () => document.documentElement.dataset.lang !== "en", tx = (a, e) => ar() ? a : e, low = s => String(s || "").trim().toLowerCase();
const Q = new URLSearchParams(location.search), H = () => new URLSearchParams(location.hash.slice(1));
const ms = t => t && t.toMillis ? t.toMillis() : 0, when = t => ms(t) ? new Date(ms(t)).toLocaleString(ar() ? "ar-IQ" : "en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}) : "—";
const card = (h, id) => `<div class="card"${id ? ` id="${id}"` : ""}>${h}</div>`;
const MEET = /^https:\/\/(meet\.google\.com|([a-z0-9-]+\.)?zoom\.us|teams\.microsoft\.com|teams\.live\.com)\/\S+$/i;
// the labs, as in SIMS of assets/sitenav.js (that file is not loaded on this page)
const LAB_PAGES = [["/vlab/", "جميع المختبرات الافتراضية", "All virtual labs"]].concat(((window.SiteNav && SiteNav.SIMS) || [["/vlab/fund/", "📏 مختبر القياسات الافتراضي", "Measurements lab"], ["/vlab/machines/", "⚙️ مختبر المكائن الافتراضي", "Machines lab"], ["/vlab/comm/", "📡 مختبر الاتصالات الافتراضي", "Communications lab"], ["/vlab/net/", "🖧 مختبر الشبكات الافتراضي", "Networks lab"], ["/vlab/del003/", "🔢 محاكي لوحة DEL 003", "DEL 003 board"], ["/vlab/motor/", "⚙️ لوحات تشغيل المحركات", "Motor control panels"], ["/vlab/solar/", "☀️ منظومات الطاقة الشمسية", "Solar systems"], ["/vlab/gen/", "🔌 المولدات والتزامن", "Generators and sync"], ["/vlab/scope/", "📈 راسم الإشارة ومولد الإشارات", "Oscilloscope"], ["/vlab/power/", "🗼 منظومات القدرة والحماية", "Power and protection"], ["/vlab/drive/", "🎛️ القيادة الإلكترونية", "Drives and power electronics"], ["/vlab/xfmr/", "🔁 فحص المحولات والمكائن", "Transformer testing"], ["/vlab/earth/", "⏚ التأريض وفحص المنظومات", "Earthing"], ["/vlab/modbus/", "🔗 Modbus وRS-485", "Modbus and RS-485"], ["/vlab/antenna/", "📡 مختبر الهوائيات", "Antennas"], ["/vlab/emag/", "🧲 الكهرومغناطيسية", "Electromagnetics"], ["/sim/circuit.html", "🔋 دوائر التوالي والتوازي", "Series and parallel circuits"], ["/sim/capacitor.html", "⚡ شحن وتفريغ المتسعة", "Capacitor charging"], ["/sim/rectifier.html", "〰️ المقوّم ومتسعة التنعيم", "Rectifier"], ["/sim/opamp.html", "🔺 مكبر العمليات", "Op-amp"], ["/sim/gates.html", "🔣 البوابات المنطقية", "Logic gates"], ["/sim/kmap.html", "🗺️ خرائط كارنو", "Karnaugh maps"], ["/sim/advanced.html", "🧪 المحاكاة الهندسية المتقدمة", "Advanced simulation"]]).map(s => s.length > 3 ? [s[1], s[2], s[3]] : s));
const KIND = {cls: ["طلبة شُعبي", "My sections' students"], dept: ["طلبة القسم", "The department's students"], all: ["جميع مستخدمي البوابة", "Everyone on the portal"]};
const why = e => e && e.code === "permission-denied" ? bi("رفضت قاعدة البيانات العملية. قواعد الجلسات المباشرة لم تُنشر بعد، أو لا تملك صلاحية دعوة هذه الفئة.", "The database refused. The live-session rules are not published yet, or you may not invite this audience.") : esc(e && (e.message || e.code) || e);

if (typeof EXA === "undefined" || !window.MHKLive) { root.innerHTML = `<p class="msg err">${bi("تعذّر الاتصال بالخادم. تأكد من الإنترنت ثم أعد فتح الصفحة.", "Could not reach the server. Check the internet and reopen the page.")}</p>`; return; }
const db = EXA.firestore(), FV = firebase.firestore.FieldValue;

EXA.auth().onAuthStateChanged(async u => {
  if (!u) { root.innerHTML = ""; return X.authBox($("lv-auth"), bi("سجّل الدخول بحسابك للانضمام إلى جلسة مباشرة أو بدئها.", "Sign in to join or start a live session.")); }
  $("lv-auth").innerHTML = "";
  await MHKLive.ready();
  const m = await MHKLive.me();
  draw(u, m);
});

async function draw(u, m) {
  const host = MHKLive.mayHost(m);
  root.innerHTML = `${card(`<h2 style="margin-top:0">🎟️ ${bi("الانضمام إلى جلسة", "Join a session")}</h2>
      <p>${bi("اكتب الرمز المكوّن من 6 أرقام الظاهر على شاشة الأستاذ، أو امسح الباركود بكاميرا الموبايل.", "Type the 6-digit code shown on the teacher's screen, or scan the QR with your phone camera.")}</p>
      <div class="lv-row"><input type="text" id="lv-c" class="lv-code" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000" aria-label="code">
      <button class="btn" type="button" id="lv-j">${bi("انضم", "Join")}</button></div><p id="lv-jm" class="msg" hidden></p>
      <h3>${bi("الجلسات المباشرة المتاحة لك الآن", "Live sessions open to you now")}</h3><div id="lv-now"><p class="lead">…</p></div>`, "lv-join")}
  ${host ? card(startForm(m), "lv-start") : ""}
  ${host ? card(`<h2 style="margin-top:0">🗂️ ${bi("جلساتي المباشرة", "My live sessions")}</h2><div id="lv-mine"><p class="lead">…</p></div>`, "lv-my") : ""}
  <div id="lv-att"></div>
  ${(m.tch || m.own) ? card(`<h2 style="margin-top:0">📥 ${bi("طلبات المحاضرات الأونلاين من ممثلي الشُّعب", "Online lecture requests from section representatives")}</h2><div id="lv-rq"><p class="lead">…</p></div>
    <h3>🙋 ${bi("ممثلو الشُّعب", "Section representatives")}</h3><p style="margin-top:0">${bi("ممثل الشعبة واحد، يكلّفه مقرر القسم. إن لم يكلّف أحداً فاختر أنت طالباً من الشعبة. يطلب منك محاضرة أونلاين، أو يطلب موافقتك على محاضرة أونلاين يقدّمها هو لشعبته.", "A section has one representative, named by the coordinator; where there is none, choose one. He asks you for an online lecture, or asks your approval to give one to his section himself.")}</p><div id="lv-reps"><p class="lead">…</p></div>`, "req") : ""}
  ${(m.reps || []).length ? card(repForm(m), "lv-rep") : ""}`;
  const go = async () => { const c = $("lv-c").value.replace(/\D/g, ""), msg = $("lv-jm");
    if (c.length !== 6) { msg.hidden = false; msg.className = "msg err"; msg.innerHTML = bi("الرمز 6 أرقام.", "The code has 6 digits."); return; }
    msg.hidden = false; msg.className = "msg"; msg.textContent = "…";
    try { const r = await MHKLive.byCode(c); if (r.d.meet && MEET.test(r.d.meet)) window.open(r.d.meet, "_blank", "noopener"); await MHKLive.join(r.id, r.d); }
    catch (e) { msg.className = "msg err"; msg.innerHTML = why(e); } };
  $("lv-j").onclick = go; $("lv-c").onkeydown = e => { if (e.key === "Enter") go(); };
  if (/^\d{6}$/.test(Q.get("c") || "")) { $("lv-c").value = Q.get("c"); go(); }
  nowList(m);
  if (host) { wireStart(u, m); mine(u); }
  if (m.tch || m.own) { teacherReqs(u, m); repsAdmin(m); }
  if ((m.reps || []).length) repSide(u, m);
  const s = H().get("s"); if (s) attendance(s);
  if (location.hash === "#start" || Q.get("start")) setTimeout(() => { const e = $("lv-go"); if (e) e.scrollIntoView({behavior: "smooth", block: "center"}); }, 900);
  if (location.hash === "#req") setTimeout(() => { const e = $("req") || $("lv-rep"); if (e) e.scrollIntoView({behavior: "smooth"}); }, 900);
  addEventListener("hashchange", () => { const k = H().get("s"); if (k) attendance(k); });
}

/* what is live now and meant for me */
function nowList(m) {
  MHKLive.open(m).limit(20).onSnapshot(q => {
    const L = q.docs.map(d => ({id: d.id, ...d.data()})).filter(d => ms(d.until) > Date.now() && (d.host === m.em || m.own || d.kind === "all" || (d.kind === "dept" && d.did === m.did) || (d.kind === "cls" && (d.cls || []).some(c => m.cls.includes(c)) && MHKLive.invited(d, EXA.auth().currentUser.uid))));
    $("lv-now").innerHTML = L.length ? L.map(d => `<div class="card" style="margin:6px 0;padding:10px"><b class="lv-live">🔴 ${esc(d.title)}</b><br><small>${esc(d.hostName || d.host)} · ${bi(...KIND[d.kind] || ["", ""])} · ${when(d.at)}</small>
      <div class="lv-row" style="margin-top:6px">${d.host === m.em ? `<button class="btn ghost" type="button" data-host="${esc(d.id)}">${bi("متابعة البث كمضيف", "Resume as host")}</button>` : `<button class="btn" type="button" data-join="${esc(d.id)}">${bi("انضم", "Join")}</button>`}</div></div>`).join("")
      : `<p style="opacity:.75">${bi("لا توجد جلسة مباشرة لك الآن.", "No live session for you right now.")}</p>`;
    $("lv-now").onclick = async e => { const j = e.target.closest("[data-join]"), h = e.target.closest("[data-host]");
      if (j) { const d = L.find(x => x.id === j.dataset.join); if (d.meet && MEET.test(d.meet)) window.open(d.meet, "_blank", "noopener"); MHKLive.join(d.id, d).catch(x => alert(x.message || x)); }
      if (h) { const d = L.find(x => x.id === h.dataset.host); MHKLive.host(d.id); location.assign(d.page || "/vlab/"); } };
  }, e => { $("lv-now").innerHTML = `<p class="msg err">${why(e)}</p>`; });
}

/* starting a session */
function startForm(m) {
  const kinds = [m.tch || m.own ? "cls" : null, m.crd || m.own ? "dept" : null, m.own ? "all" : null].filter(Boolean);
  const page = Q.get("page") || "", title = Q.get("title") || "";
  return `<h2 style="margin-top:0">🔴 ${bi("بدء جلسة مباشرة", "Start a live session")}</h2>
    <label>${bi("عنوان الجلسة", "Session title")}<input type="text" id="lv-tt" maxlength="120" value="${esc(title)}" placeholder="${tx("مثال: شرح التجربة 3 — تشغيل المحرك مباشرة", "e.g. Experiment 3 explained")}"></label>
    <label>${bi("الصفحة التي تبدأ منها", "Start page")}<select id="lv-pg">${page ? `<option value="${esc(page)}">${esc(tx("الصفحة التي جئت منها", "The page you came from"))} (${esc(page)})</option>` : ""}
      ${LAB_PAGES.map(p => `<option value="${esc(p[0])}">${esc(tx(p[1], p[2]))}</option>`).join("")}<option value="/">${esc(tx("الصفحة الرئيسية للبوابة", "The portal's home page"))}</option></select></label>
    <fieldset style="border:0;padding:0;margin:8px 0"><legend><b>${bi("المدعوّون", "Invited")}</b></legend>
      ${kinds.map((k, i) => `<label class="lv-rad"><input type="radio" name="lv-k" value="${k}"${i ? "" : " checked"}> ${bi(...KIND[k])}${k === "dept" && m.crd && m.crd.name ? ` (${esc(m.crd.name)})` : ""}</label>`).join("")}
      <div id="lv-cls" class="lv-cls"></div><div id="lv-grp" class="lv-cls"></div></fieldset>
    <label>${bi("رابط الصوت ومشاركة الشاشة (Google Meet أو Zoom أو Teams)", "Voice and screen-sharing link (Google Meet, Zoom or Teams)")}<input type="text" inputmode="url" id="lv-mt" dir="ltr" maxlength="300" placeholder="https://meet.google.com/abc-defg-hij"></label>
    <div class="lv-row" style="margin:4px 0 8px"><a class="btn ghost" href="https://meet.google.com/new" target="_blank" rel="noopener">➕ ${bi("إنشاء اجتماع Google Meet جديد", "Create a new Google Meet")}</a>
      <small>${bi("انسخ رابط الاجتماع من النافذة الجديدة والصقه أعلاه.", "Copy the meeting link from the new window and paste it above.")}</small></div>
    <label>${bi("مدة الجلسة", "Duration")}<select id="lv-du"><option value="1">${tx("ساعة واحدة", "1 hour")}</option><option value="2" selected>${tx("ساعتان", "2 hours")}</option><option value="3">${tx("3 ساعات", "3 hours")}</option><option value="6">${tx("6 ساعات", "6 hours")}</option></select></label>
    <button class="btn" type="button" id="lv-go" style="margin-top:10px">🔴 ${bi("ابدأ الجلسة", "Start the session")}</button><p id="lv-gm" class="msg" hidden></p>`;
}
async function wireStart(u, m) {
  let cls = [];
  if (m.tch || m.own) { try { cls = (await (m.own ? db.collection("classes") : db.collection("classes").where("ownerEmail", "==", m.em)).get()).docs.map(d => ({id: d.id, ...d.data()})); } catch (e) {} }
  const showCls = () => { const k = (document.querySelector("[name=lv-k]:checked") || {}).value;
    $("lv-cls").innerHTML = k !== "cls" ? "" : cls.length ? cls.map(c => `<label><input type="checkbox" value="${esc(c.id)}"${!Q.get("cls") || Q.get("cls") === c.id ? " checked" : ""}> ${esc(c.name || c.id)}${c.subjectName ? " · " + esc(c.subjectName) : ""}</label>`).join("")
      : `<p class="msg err" style="margin:0">${bi("لا توجد شُعب دراسية لديك بعد. أنشئ الشعبة أولاً من لوحة الأستاذ.", "You have no sections yet. Create one from the teacher's dashboard first.")}</p>`; };
  // one section chosen: its lab groups, to invite one of them alone (saved by the section dashboard, classes/{id}/meta/roster)
  let GR = null, gN = 0; const showGrp = async () => { const ids = [...document.querySelectorAll("#lv-cls input:checked")].map(x => x.value), n = ++gN; GR = null; $("lv-grp").innerHTML = ""; if (ids.length !== 1) return;
    const r = await db.collection("classes").doc(ids[0]).collection("meta").doc("roster").get().then(d => d.data() || {}).catch(() => ({})); if (n !== gN) return; const by = {}; Object.entries(r.labGroups || {}).forEach(([id, g]) => { if (g) (by[g] = by[g] || []).push(id); }); const K = Object.keys(by).sort((a, b) => a - b); if (!K.length) return; GR = by;
    $("lv-grp").innerHTML = `<label>${bi("مجموعة المختبر", "Lab group")} <select id="lv-g"><option value="">${tx("الشعبة كلها", "The whole section")}</option>${K.map(g => `<option value="${esc(g)}"${Q.get("grp") === g ? " selected" : ""}>${tx("المجموعة", "Group")} ${esc(g)} (${by[g].length})</option>`).join("")}</select></label>`; };
  $("lv-cls").addEventListener("change", showGrp);
  document.querySelectorAll("[name=lv-k]").forEach(r => r.onchange = () => { showCls(); showGrp(); }); showCls(); showGrp();
  $("lv-go").onclick = async () => {
    const msg = $("lv-gm"), say = (h, ok) => { msg.hidden = false; msg.className = "msg" + (ok ? "" : " err"); msg.innerHTML = h; };
    const title = $("lv-tt").value.trim(), meet = $("lv-mt").value.trim(), kind = (document.querySelector("[name=lv-k]:checked") || {}).value;
    if (!title) return say(bi("اكتب عنوان الجلسة.", "Type the session title."));
    if (meet && !MEET.test(meet)) return say(bi("الرابط يجب أن يكون رابط Google Meet أو Zoom أو Teams يبدأ بـ https://", "The link must be a Google Meet, Zoom or Teams link starting with https://"));
    const ids = [...document.querySelectorAll("#lv-cls input:checked")].map(x => x.value);
    if (kind === "cls" && !ids.length) return say(bi("اختر شعبة واحدة على الأقل.", "Choose at least one section."));
    const did = kind === "dept" ? (m.crd && m.crd.did) || m.did : "";
    if (kind === "dept" && !did) return say(bi("لم يُعرف قسمك. أكمل ملفك (الجامعة والقسم) أولاً.", "Your department is unknown. Complete your profile first."));
    const code = String(Math.floor(100000 + Math.random() * 900000)), hrs = +$("lv-du").value || 2;
    const d = {code, title: title.slice(0, 120), host: m.em, hostName: (u.displayName || m.em.split("@")[0]).slice(0, 80), kind, cls: kind === "cls" ? ids.slice(0, 20) : [],
      clsNames: kind === "cls" ? cls.filter(c => ids.includes(c.id)).map(c => String(c.name || c.id).slice(0, 80)).slice(0, 20) : [], did, ...(kind === "cls" && GR && $("lv-g") && $("lv-g").value ? {uids: GR[$("lv-g").value].slice(0, 100), grp: `مجموعة المختبر ${$("lv-g").value}`} : {}), meet, page: $("lv-pg").value || "/vlab/",
      state: "live", at: FV.serverTimestamp(), until: firebase.firestore.Timestamp.fromMillis(Date.now() + hrs * 3600e3)};
    $("lv-go").disabled = true; say("…", true);
    try { const r = await db.collection("live").add(d); MHKLive.host(r.id);
      if (Q.get("rq")) await db.collection("liveReq").doc(Q.get("rq")).update({status: "done", ansBy: low(u.email), ansAt: FV.serverTimestamp()}).catch(() => {}); if (meet) window.open(meet, "_blank", "noopener"); location.assign(d.page); }
    catch (e) { $("lv-go").disabled = false; say(why(e)); }
  };
}

/* the host's sessions: a table (serial number and filters from assets/tables.js) */
function mine(u) {
  db.collection("live").where("host", "==", low(u.email)).limit(100).onSnapshot(async q => {
    const L = q.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => ms(b.at) - ms(a.at));
    const n = await Promise.all(L.map(d => db.collection("live").doc(d.id).collection("joined").get().then(x => x.size).catch(() => 0)));
    $("lv-mine").innerHTML = L.length ? `<div style="overflow-x:auto"><table class="lv-t"><thead><tr><th>${bi("العنوان", "Title")}</th><th>${bi("المدعوّون", "Invited")}</th><th>${bi("الرمز", "Code")}</th><th>${bi("وقت البدء", "Started")}</th><th>${bi("الحالة", "State")}</th><th>${bi("الحاضرون", "Joined")}</th><th>${bi("الإجراءات", "Actions")}</th></tr></thead><tbody>
      ${L.map((d, i) => { const on = d.state === "live" && ms(d.until) > Date.now();
        return `<tr class="${on ? "" : "lv-ended"}"><td>${esc(d.title)}</td><td>${bi(...KIND[d.kind] || ["", ""])}${(d.clsNames || []).length ? `<br><small>${esc(d.clsNames.join("، "))}</small>` : ""}</td><td dir="ltr">${esc(d.code)}</td>
        <td data-t="${ms(d.at)}">${when(d.at)}</td><td>${on ? `<span class="lv-live">🔴 ${bi("مباشرة", "Live")}</span>` : bi("منتهية", "Ended")}</td><td>${n[i]}</td>
        <td class="lv-row"><a class="btn ghost" href="#s=${esc(d.id)}">👥 ${bi("الحاضرون", "Joined")}</a>${on ? `<button class="btn ghost" type="button" data-h="${esc(d.id)}">${bi("متابعة البث", "Resume")}</button><button class="btn ghost" type="button" data-e="${esc(d.id)}">⏹ ${bi("إنهاء", "End")}</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`
      : `<p style="opacity:.75">${bi("لم تبدأ جلسة مباشرة بعد.", "You have not started a live session yet.")}</p>`;
    $("lv-mine").onclick = async e => { const h = e.target.closest("[data-h]"), x = e.target.closest("[data-e]");
      if (h) { const d = L.find(z => z.id === h.dataset.h); MHKLive.host(d.id); location.assign(d.page || "/vlab/"); }
      if (x && confirm(tx("إنهاء الجلسة لكل الحاضرين؟", "End the session for everyone?"))) MHKLive.end(x.dataset.e); };
  }, e => { $("lv-mine").innerHTML = `<p class="msg err">${why(e)}</p>`; });
}

/* ---------- section representatives (ممثل الشعبة) ---------- */
const RK = {ask: ["يطلب من الأستاذ تقديم محاضرة أونلاين", "Asks the teacher to give an online lecture"], propose: ["يقدّم المحاضرة بنفسه بموافقة الأستاذ", "Gives the lecture himself, with the teacher's approval"]};
const RS = {pending: ["بانتظار رد الأستاذ", "Waiting for the teacher"], approved: ["موافَق عليه", "Approved"], refused: ["معتذَر عنه", "Declined"], done: ["تمّت", "Done"]};
const whenL = v => v ? new Date(v).toLocaleString(ar() ? "ar-IQ" : "en-GB", {weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}) : "—";

// one representative for a section: the one the coordinator named (depts/{did}/reps), and where there is none the teacher names one (classes/{cid}.reps).
// The developer sees and does this for every section
async function repsAdmin(m) {
  const box = $("lv-reps");
  let cls = []; try { cls = (await (m.own ? db.collection("classes") : db.collection("classes").where("ownerEmail", "==", m.em)).get()).docs.map(d => ({id: d.id, ...d.data()})); } catch (e) { box.innerHTML = `<p class="msg err">${why(e)}</p>`; return; }
  if (!cls.length) { box.innerHTML = `<p style="opacity:.75">${bi("لا توجد شُعب دراسية لديك بعد.", "You have no sections yet.")}</p>`; return; }
  const off = {}; if (m.did) await Promise.all([...new Set(cls.map(c => [c.stage, c.section, c.shift].join("_")))].map(r => db.collection("depts").doc(m.did).collection("reps").doc(r).get().then(d => { if (d.exists) off[r] = d.data(); }).catch(() => {})));
  const mem = {}; await Promise.all(cls.map(c => db.collection("classes").doc(c.id).collection("members").where("status", "==", "approved").get()
    .then(q => { mem[c.id] = q.docs.map(d => d.data()).filter(x => x.email).sort((a, b) => String(a.name).localeCompare(String(b.name), "ar")); }).catch(() => { mem[c.id] = []; })));
  const draw = () => { box.innerHTML = `<div style="overflow-x:auto"><table class="lv-t"><thead><tr><th>${bi("الشعبة", "Section")}</th><th>${bi("المادة", "Course")}</th><th>${bi("الممثلون", "Representatives")}</th><th>${bi("إضافة ممثل", "Add a representative")}</th></tr></thead><tbody>
    ${cls.map(c => { const R = c.reps || [], O = off[[c.stage, c.section, c.shift].join("_")], nm = e => (mem[c.id].find(x => low(x.email) === e) || {}).name || e;
      return `<tr><td>${esc(c.name || c.id)}</td><td>${esc(c.subjectName || "")}</td><td>${O ? `<b>${esc(O.n)}</b> <small>${bi("كلّفه مقرر القسم", "named by the coordinator")}</small>${R.length ? "<br>" : ""}` : ""}${R.length ? R.map(e => `<span class="lv-row" style="gap:4px">${esc(nm(e))} <button class="btn ghost" type="button" style="min-height:30px;padding:0 8px" data-rm="${esc(c.id)}|${esc(e)}" title="${tx("إزالة", "Remove")}">✖</button></span>`).join("<br>") : O ? "" : "—"}</td>
      <td>${O ? bi("للشعبة ممثل كلّفه المقرر", "The coordinator named one") : R.length ? bi("للشعبة ممثل واحد. أزِله لتعيّن غيره.", "One representative: remove to name another") : `<div class="lv-row"><select data-sel="${esc(c.id)}" aria-label="${tx("الطالب", "Student")}"><option value="">${esc(tx("— اختر طالباً من الشعبة —", "— choose a student —"))}</option>${mem[c.id].filter(x => !R.includes(low(x.email))).map(x => `<option value="${esc(low(x.email))}">${esc(x.name || x.email)}</option>`).join("")}</select>
        <button class="btn" type="button" data-add="${esc(c.id)}">${bi("تعيين", "Name")}</button></div>`}</td></tr>`; }).join("")}</tbody></table></div>`; };
  draw();
  box.onclick = async e => { const a = e.target.closest("[data-add]"), r = e.target.closest("[data-rm]");
    try {
      if (a) { const c = cls.find(x => x.id === a.dataset.add), v = box.querySelector(`[data-sel="${a.dataset.add}"]`).value; if (!v) return;
        await db.collection("classes").doc(c.id).update({reps: FV.arrayUnion(v)}); c.reps = (c.reps || []).concat(v); draw(); }
      if (r) { const [cid, em] = r.dataset.rm.split("|"), c = cls.find(x => x.id === cid);
        await db.collection("classes").doc(cid).update({reps: FV.arrayRemove(em)}); c.reps = (c.reps || []).filter(x => x !== em); draw(); }
    } catch (x) { alert(x.code || x); } };
}

// requests reaching the teacher: one press answers, from reasoned choices grouped under approve and decline
const oneL = t => { const p = String(t || "").split(" | "); return p.length === 2 ? p[tx(0, 1)] : String(t || ""); };   // a ready answer is kept in both languages; each reader sees their own
const ANS = {
  ok: [["ok1", "موافقة على الموعد المقترح", "Approved for the proposed time"], ["ok2", "موافقة، وسأرسل رابط الاجتماع قبل الموعد", "Approved; I will send the meeting link before the time"], ["ok3", "موافقة، على أن تُسجَّل المحاضرة للطلبة الغائبين", "Approved, provided the lecture is recorded for absent students"]],
  no: [["no1", "الموعد المقترح لا يناسبني، اقترح موعداً آخر", "The proposed time does not suit me; propose another"], ["no2", "الموضوع مغطّى في المحاضرة الحضورية القادمة", "The topic is covered in the next lecture in class"], ["no3", "لديّ التزام رسمي في هذا الوقت", "I have an official commitment at that time"], ["no4", "يُرجى التنسيق مع مقرر القسم أولاً", "Please coordinate with the department's coordinator first"]]
};
const ansMenu = r => `<details class="lv-ans"><summary class="btn">✅ ${bi("موافقة", "Approve")} ▾</summary><div class="lv-menu">${ANS.ok.map(([k, a, e]) => `<button type="button" data-ans="${esc(r.id)}|ok|${k}">${bi(a, e)}</button>`).join("")}<button type="button" data-ans="${esc(r.id)}|ok|other">✍️ ${bi("موافقة مع ملاحظة أكتبها", "Approve with a note I write")}</button></div></details>
  <details class="lv-ans"><summary class="btn ghost">❌ ${bi("اعتذار", "Decline")} ▾</summary><div class="lv-menu">${ANS.no.map(([k, a, e]) => `<button type="button" data-ans="${esc(r.id)}|no|${k}">${bi(a, e)}</button>`).join("")}<button type="button" data-ans="${esc(r.id)}|no|other">✍️ ${bi("سبب آخر أكتبه", "Another reason I write")}</button></div></details>`;
document.addEventListener("click", e => document.querySelectorAll(".lv-ans[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; }));
document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".lv-ans[open]").forEach(d => { d.open = false; }); });
function teacherReqs(u, m) {
  (m.own ? db.collection("liveReq").limit(200) : db.collection("liveReq").where("teacher", "==", m.em).limit(100)).onSnapshot(q => { lastQ = q; draw(); }, e => { $("lv-rq").innerHTML = `<p class="msg err">${why(e)}</p>`; });
  let lastQ = null; function draw() { const q = lastQ; if (!q) return;
    /* one body: a request answered at any desk (the teacher's, the developer's) leaves every open list at once; the answered ones fold under a switch, with who answered */
    const all = q.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => ms(b.at) - ms(a.at)), box = $("lv-rq");
    const open = r => r.status === "pending" || (r.kind === "ask" && r.status === "approved"), nDone = all.filter(r => !open(r)).length;
    const L = window.__lvShowDone ? all : all.filter(open);
    box.innerHTML = L.length ? `<div style="overflow-x:auto"><table class="lv-t"><thead><tr><th>${bi("الشعبة", "Section")}</th><th>${bi("ممثل الشعبة", "Representative")}</th><th>${bi("نوع الطلب", "Request")}</th><th>${bi("العنوان", "Title")}</th><th>${bi("الموعد المقترح", "Proposed time")}</th><th>${bi("تاريخ الطلب", "Sent")}</th><th>${bi("الحالة", "State")}</th><th>${bi("الإجراءات", "Actions")}</th></tr></thead><tbody>
      ${L.map(r => `<tr><td>${esc(r.clsName)}</td><td>${esc(r.byName)}<br><small dir="ltr">${esc(r.by)}</small></td><td>${bi(...RK[r.kind] || ["", ""])}</td><td>${esc(r.title)}${r.note ? `<br><small>${esc(r.note)}</small>` : ""}</td><td>${esc(whenL(r.when))}</td><td data-t="${ms(r.at)}">${when(r.at)}</td><td>${bi(...RS[r.status] || ["", ""])}${r.reply ? `<br><small>${esc(oneL(r.reply))}</small>` : ""}${r.ansBy && r.status !== "pending" ? `<br><small>${bi("أجاب:", "Answered by:")} <span dir="ltr">${esc(r.ansBy === m.em ? tx("أنت", "you") : r.ansBy)}</span>${r.ansAt ? " · " + when(r.ansAt) : ""}</small>` : ""}</td>
        <td class="lv-row">${r.status === "pending" ? ansMenu(r) : ""}
          ${r.kind === "ask" && r.status === "approved" ? `<a class="btn" href="?start=1&title=${encodeURIComponent(r.title)}&cls=${encodeURIComponent(r.cid)}&rq=${encodeURIComponent(r.id)}#start">🔴 ${bi("ابدأ المحاضرة الآن", "Start it now")}</a>` : ""}</td></tr>`).join("")}</tbody></table></div>`
      : `<p style="opacity:.75">${bi("لا توجد طلبات مفتوحة.", "No open requests.")}</p>`;
    if (nDone) box.insertAdjacentHTML("beforeend", `<p><label><input type="checkbox" id="lv-rq-done" ${window.__lvShowDone ? "checked" : ""}> ${bi("عرض الطلبات المُجاب عنها", "Show answered requests")} (${nDone})</label></p>`);
    const cb = $("lv-rq-done"); if (cb) cb.onchange = () => { window.__lvShowDone = cb.checked; draw(); };
    box.onclick = async e => { const b = e.target.closest("[data-ans]"); if (!b) return;
      const [id, v, k] = b.dataset.ans.split("|"), pre = (ANS[v] || []).find(x => x[0] === k);
      let reply = pre ? pre[1] + " | " + pre[2] : (prompt(tx(v === "ok" ? "ملاحظتك إلى ممثل الشعبة:" : "سبب الاعتذار:", v === "ok" ? "Your note to the representative:" : "The reason:")) || "").trim();
      if (!pre && !reply) return; reply = reply.slice(0, 300); b.disabled = true;
      try { await db.collection("liveReq").doc(id).update({status: v === "ok" ? "approved" : "refused", reply, ansBy: m.em, ansAt: FV.serverTimestamp()}); } catch (x) { b.disabled = false; alert(x.code || x); } };
  }
}

// the representative's side: a request form, his requests, and starting an approved lecture of his own
function repForm(m) {
  return `<h2 style="margin-top:0">🙋 ${bi("ممثل الشعبة: محاضرة أونلاين", "Section representative: online lecture")}</h2>
    <label>${bi("الشعبة", "Section")}<select id="rq-c">${m.reps.map(c => `<option value="${esc(c.id)}">${esc(c.name)}${c.sub ? " · " + esc(c.sub) : ""}</option>`).join("")}</select></label>
    <fieldset style="border:0;padding:0;margin:8px 0"><legend><b>${bi("نوع الطلب", "Request")}</b></legend>
      <label class="lv-rad"><input type="radio" name="rq-k" value="ask" checked> ${bi("أطلب من الأستاذ أن يقدّم محاضرة أونلاين", "Ask the teacher to give an online lecture")}</label>
      <label class="lv-rad"><input type="radio" name="rq-k" value="propose"> ${bi("أقدّم محاضرة أونلاين لشعبتي بنفسي بموافقة الأستاذ", "Give an online lecture to my section myself, with the teacher's approval")}</label></fieldset>
    <label>${bi("موضوع المحاضرة", "Topic")}<input type="text" id="rq-t" maxlength="120" placeholder="${tx("مثال: مراجعة التجربة 5 قبل الامتحان", "e.g. Review of experiment 5 before the exam")}"></label>
    <label>${bi("الموعد المقترح", "Proposed time")}<input type="datetime-local" id="rq-w"></label>
    <label id="rq-ml" hidden>${bi("رابط الاجتماع (Google Meet أو Zoom أو Teams)", "Meeting link (Google Meet, Zoom or Teams)")}<input type="text" inputmode="url" id="rq-m" dir="ltr" maxlength="300" placeholder="https://meet.google.com/abc-defg-hij"></label>
    <label>${bi("ملاحظة للأستاذ (اختيارية)", "A note to the teacher (optional)")}<input type="text" id="rq-n" maxlength="500"></label>
    <button class="btn" type="button" id="rq-go" style="margin-top:10px">📨 ${bi("إرسال الطلب إلى الأستاذ", "Send to the teacher")}</button><p id="rq-msg" class="msg" hidden></p>
    <h3>${bi("طلباتي", "My requests")}</h3><div id="rq-mine"><p class="lead">…</p></div>`;
}
function repSide(u, m) {
  document.querySelectorAll("[name=rq-k]").forEach(r => r.onchange = () => { $("rq-ml").hidden = r.value !== "propose" || !r.checked; });
  $("rq-go").onclick = async () => {
    const say = (h, ok) => { const x = $("rq-msg"); x.hidden = false; x.className = "msg" + (ok ? " ok" : " err"); x.innerHTML = h; };
    const c = m.reps.find(x => x.id === $("rq-c").value), kind = (document.querySelector("[name=rq-k]:checked") || {}).value, title = $("rq-t").value.trim(), meet = $("rq-m").value.trim();
    if (!title) return say(bi("اكتب موضوع المحاضرة.", "Type the topic."));
    if (kind === "propose" && meet && !MEET.test(meet)) return say(bi("الرابط يجب أن يكون رابط Google Meet أو Zoom أو Teams.", "The link must be a Google Meet, Zoom or Teams link."));
    const w = $("rq-w").value ? new Date($("rq-w").value).getTime() : 0;
    try { await db.collection("liveReq").add({cid: c.id, clsName: String(c.name).slice(0, 120), teacher: c.teacher, by: m.em, byName: (u.displayName || m.em.split("@")[0]).slice(0, 80), kind, title: title.slice(0, 120), ...(c.did ? {did: c.did} : {}),
        when: w, meet: kind === "propose" ? meet : "", note: $("rq-n").value.trim().slice(0, 500), status: "pending", at: FV.serverTimestamp()});
      say("✅ " + bi("أُرسل الطلب إلى أستاذ الشعبة، وسيصلك رده هنا وفي إشعار على أي صفحة.", "Sent to the section's teacher; his answer comes here and as a notice on any page."), true); $("rq-t").value = ""; $("rq-n").value = ""; }
    catch (e) { say(why(e)); } };
  db.collection("liveReq").where("by", "==", m.em).limit(50).onSnapshot(q => {
    const L = q.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => ms(b.at) - ms(a.at));
    $("rq-mine").innerHTML = L.length ? `<div style="overflow-x:auto"><table class="lv-t"><thead><tr><th>${bi("الشعبة", "Section")}</th><th>${bi("نوع الطلب", "Request")}</th><th>${bi("الموضوع", "Topic")}</th><th>${bi("الموعد المقترح", "Proposed time")}</th><th>${bi("الحالة", "State")}</th><th>${bi("الإجراءات", "Actions")}</th></tr></thead><tbody>
      ${L.map(r => `<tr><td>${esc(r.clsName)}</td><td>${bi(...RK[r.kind] || ["", ""])}</td><td>${esc(r.title)}</td><td>${esc(whenL(r.when))}</td><td>${bi(...RS[r.status] || ["", ""])}${r.reply ? `<br><small>${esc(oneL(r.reply))}</small>` : ""}</td>
        <td class="lv-row">${r.kind === "propose" && r.status === "approved" ? `<button class="btn" type="button" data-st="${esc(r.id)}">🔴 ${bi("ابدأ المحاضرة", "Start the lecture")}</button>` : ""}${r.status === "pending" ? `<button class="btn ghost" type="button" data-del="${esc(r.id)}">${bi("سحب الطلب", "Withdraw")}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`
      : `<p style="opacity:.75">${bi("لم ترسل طلباً بعد.", "No requests yet.")}</p>`;
    $("rq-mine").onclick = async e => { const st = e.target.closest("[data-st]"), del = e.target.closest("[data-del]");
      if (del) { try { await db.collection("liveReq").doc(del.dataset.del).delete(); } catch (x) { alert(x.code || x); } }
      if (st) { const r = L.find(x => x.id === st.dataset.st);
        const d = {code: String(Math.floor(100000 + Math.random() * 900000)), title: r.title.slice(0, 120), host: m.em, hostName: (u.displayName || m.em.split("@")[0]).slice(0, 80), kind: "cls", cls: [r.cid], clsNames: [String(r.clsName).slice(0, 80)],
          did: "", meet: MEET.test(r.meet || "") ? r.meet : "", page: "/vlab/", state: "live", at: FV.serverTimestamp(), until: firebase.firestore.Timestamp.fromMillis(Date.now() + 2 * 3600e3), req: r.id};
        try { const x = await db.collection("live").add(d); MHKLive.host(x.id); if (d.meet) window.open(d.meet, "_blank", "noopener"); location.assign(d.page); } catch (x) { alert(x.code || x); } } };
  }, e => { $("rq-mine").innerHTML = `<p class="msg err">${why(e)}</p>`; });
}

/* who joined one session, who of the invited sections did not, and the questions raised; saved as an Excel sheet or printed */
async function attendance(id) {
  const box = $("lv-att"); box.innerHTML = card("…");
  try { const s = await db.collection("live").doc(id).get(), d = s.data() || {};
    const L = (await db.collection("live").doc(id).collection("joined").get()).docs.map(x => ({uid: x.id, ...x.data()})).sort((a, b) => ms(a.at) - ms(b.at));
    // the invited sections' approved students (or the lab group's members) who never joined
    const seen = new Set(L.map(r => r.uid)), abs = [];
    if (Array.isArray(d.cls) && d.cls.length) await Promise.all(d.cls.slice(0, 10).map(c => db.collection("classes").doc(c).collection("members").where("status", "==", "approved").get()
      .then(q => q.docs.forEach(x => { const v = x.data(); if (!seen.has(x.id) && (!Array.isArray(d.uids) || !d.uids.length || d.uids.includes(x.id))) { seen.add(x.id); abs.push({name: v.name || "", email: v.email || ""}); } })).catch(() => {})));
    abs.sort((a, b) => String(a.name).localeCompare(String(b.name), "ar"));
    const ans = a => String(a || "").split(" | ")[0];
    const rows = L.map(r => `<tr><td>${esc(r.name)}</td><td dir="ltr">${esc(r.email)}</td><td data-t="${ms(r.at)}">${when(r.at)}</td><td>${r.q ? esc(r.q) : "—"}</td><td>${r.a ? esc(ans(r.a)) : (r.hand ? bi("ما زالت مرفوعة", "Still raised") : "—")}</td></tr>`).join("");
    box.innerHTML = card(`<h2 style="margin-top:0">👥 ${bi("الحضور في الجلسة", "Attendance")}: ${esc(d.title || "")}</h2>
      <div class="lv-row" style="margin-bottom:10px"><span class="lv-chip">✅ ${bi("حضر", "Joined")}: <b>${L.length}</b></span>${abs.length ? `<span class="lv-chip">⛔ ${bi("لم يحضر", "Absent")}: <b>${abs.length}</b></span>` : ""}
        <span class="lv-chip">✋ ${bi("أسئلة", "Questions")}: <b>${L.filter(r => r.q).length}</b></span>
        <button class="btn ghost" type="button" id="lv-att-x">📊 ${bi("تنزيل Excel", "Download Excel")}</button><button class="btn ghost" type="button" id="lv-att-p">🖨 ${bi("طباعة", "Print")}</button></div>
      ${L.length ? `<div style="overflow-x:auto"><table class="lv-t"><thead><tr><th>${bi("الاسم", "Name")}</th><th>${bi("البريد الإلكتروني", "Email")}</th><th>${bi("وقت الانضمام", "Joined at")}</th><th>${bi("السؤال", "Question")}</th><th>${bi("ردّ الأستاذ", "Host's answer")}</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p style="opacity:.75">${bi("لم ينضم أحد بعد.", "Nobody has joined yet.")}</p>`}
      ${abs.length ? `<h3>⛔ ${bi("المدعوون الذين لم يحضروا", "Invited but did not join")}</h3><div style="overflow-x:auto"><table class="lv-t"><thead><tr><th>${bi("الاسم", "Name")}</th><th>${bi("البريد الإلكتروني", "Email")}</th></tr></thead><tbody>${abs.map(r => `<tr><td>${esc(r.name)}</td><td dir="ltr">${esc(r.email)}</td></tr>`).join("")}</tbody></table></div>` : ""}`);
    $("lv-att-x").onclick = () => {
      const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""').replace(/^[=+\-@\t\r]/, "'$&") + '"';   // no formulas from names typed by others
      const lines = [["#", "الاسم Name", "البريد Email", "الحالة Status", "وقت الانضمام Joined at", "السؤال Question", "ردّ الأستاذ Answer"]]
        .concat(L.map((r, i) => [i + 1, r.name, r.email, "حضر Joined", new Date(ms(r.at)).toLocaleString("ar-IQ"), r.q || "", ans(r.a)]))
        .concat(abs.map((r, i) => [L.length + i + 1, r.name, r.email, "لم يحضر Absent", "", "", ""]));
      const blob = new Blob(["\ufeff" + lines.map(l => l.map(q).join(",")).join("\r\n")], {type: "text/csv;charset=utf-8"});
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "attendance-" + String(d.title || id).replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40) + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    $("lv-att-p").onclick = () => { document.body.classList.add("lv-printing"); box.classList.add("lv-print"); print(); setTimeout(() => { document.body.classList.remove("lv-printing"); box.classList.remove("lv-print"); }, 500); };
    box.scrollIntoView({behavior: "smooth", block: "start"});
  } catch (e) { box.innerHTML = card(`<p class="msg err">${why(e)}</p>`); }
}
})();
