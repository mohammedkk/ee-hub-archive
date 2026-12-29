/* /exam/live.html: join a live session by its code or QR (?c=123456), start one (teacher: his sections; department coordinator:
   his department; developer: everyone), see the host's sessions and who joined each (#s=<id>). The page-following itself is
   assets/live.js (window.MHKLive), loaded on every page. */
(() => {
const X = window.EXAM, $ = id => document.getElementById(id), bi = X.bi, esc = X.esc, root = $("lv-root");
const ar = () => document.documentElement.dataset.lang !== "en", tx = (a, e) => ar() ? a : e, low = s => String(s || "").trim().toLowerCase();
const Q = new URLSearchParams(location.search), H = () => new URLSearchParams(location.hash.slice(1));
const ms = t => t && t.toMillis ? t.toMillis() : 0, when = t => ms(t) ? new Date(ms(t)).toLocaleString(ar() ? "ar-IQ" : "en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}) : "—";
const card = h => `<div class="card">${h}</div>`;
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
  root.innerHTML = `<div class="lv-grid">
    ${card(`<h2 style="margin-top:0">🎟️ ${bi("الانضمام إلى جلسة", "Join a session")}</h2>
      <p>${bi("اكتب الرمز المكوّن من 6 أرقام الظاهر على شاشة الأستاذ، أو امسح الباركود بكاميرا الموبايل.", "Type the 6-digit code shown on the teacher's screen, or scan the QR with your phone camera.")}</p>
      <div class="lv-row"><input type="text" id="lv-c" class="lv-code" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000" aria-label="code">
      <button class="btn" type="button" id="lv-j">${bi("انضم", "Join")}</button></div><p id="lv-jm" class="msg" hidden></p>
      <h3>${bi("الجلسات المباشرة المتاحة لك الآن", "Live sessions open to you now")}</h3><div id="lv-now"><p class="lead">…</p></div>`)}
    ${host ? card(startForm(m)) : ""}
  </div>
  ${host ? card(`<h2 style="margin-top:0">🗂️ ${bi("جلساتي المباشرة", "My live sessions")}</h2><div id="lv-mine"><p class="lead">…</p></div>`) : ""}
  <div id="lv-att"></div>`;
  const go = async () => { const c = $("lv-c").value.replace(/\D/g, ""), msg = $("lv-jm");
    if (c.length !== 6) { msg.hidden = false; msg.className = "msg err"; msg.innerHTML = bi("الرمز 6 أرقام.", "The code has 6 digits."); return; }
    msg.hidden = false; msg.className = "msg"; msg.textContent = "…";
    try { const r = await MHKLive.byCode(c); if (r.d.meet && MEET.test(r.d.meet)) window.open(r.d.meet, "_blank", "noopener"); await MHKLive.join(r.id, r.d); }
    catch (e) { msg.className = "msg err"; msg.innerHTML = why(e); } };
  $("lv-j").onclick = go; $("lv-c").onkeydown = e => { if (e.key === "Enter") go(); };
  if (/^\d{6}$/.test(Q.get("c") || "")) { $("lv-c").value = Q.get("c"); go(); }
  nowList(m);
  if (host) { wireStart(u, m); mine(u); }
  const s = H().get("s"); if (s) attendance(s);
  addEventListener("hashchange", () => { const k = H().get("s"); if (k) attendance(k); });
}

/* what is live now and meant for me */
function nowList(m) {
  db.collection("live").where("state", "==", "live").limit(20).onSnapshot(q => {
    const L = q.docs.map(d => ({id: d.id, ...d.data()})).filter(d => ms(d.until) > Date.now() && (d.host === m.em || m.own || d.kind === "all" || (d.kind === "dept" && d.did === m.did) || (d.kind === "cls" && (d.cls || []).some(c => m.cls.includes(c)))));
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
      <div id="lv-cls" class="lv-cls"></div></fieldset>
    <label>${bi("رابط الصوت ومشاركة الشاشة (Google Meet أو Zoom أو Teams)", "Voice and screen-sharing link (Google Meet, Zoom or Teams)")}<input type="text" inputmode="url" id="lv-mt" dir="ltr" maxlength="300" placeholder="https://meet.google.com/abc-defg-hij"></label>
    <div class="lv-row" style="margin:4px 0 8px"><a class="btn ghost" href="https://meet.google.com/new" target="_blank" rel="noopener">➕ ${bi("إنشاء اجتماع Google Meet جديد", "Create a new Google Meet")}</a>
      <small>${bi("انسخ رابط الاجتماع من النافذة الجديدة والصقه أعلاه.", "Copy the meeting link from the new window and paste it above.")}</small></div>
    <label>${bi("مدة الجلسة", "Duration")}<select id="lv-du"><option value="1">${tx("ساعة واحدة", "1 hour")}</option><option value="2" selected>${tx("ساعتان", "2 hours")}</option><option value="3">${tx("3 ساعات", "3 hours")}</option><option value="6">${tx("6 ساعات", "6 hours")}</option></select></label>
    <button class="btn" type="button" id="lv-go" style="margin-top:10px">🔴 ${bi("ابدأ الجلسة", "Start the session")}</button><p id="lv-gm" class="msg" hidden></p>`;
}
async function wireStart(u, m) {
  let cls = [];
  if (m.tch || m.own) { try { cls = (await db.collection("classes").where("ownerEmail", "==", m.em).get()).docs.map(d => ({id: d.id, ...d.data()})); } catch (e) {} }
  const showCls = () => { const k = (document.querySelector("[name=lv-k]:checked") || {}).value;
    $("lv-cls").innerHTML = k !== "cls" ? "" : cls.length ? cls.map(c => `<label><input type="checkbox" value="${esc(c.id)}" checked> ${esc(c.name || c.id)}${c.subjectName ? " · " + esc(c.subjectName) : ""}</label>`).join("")
      : `<p class="msg err" style="margin:0">${bi("لا توجد شُعب دراسية لديك بعد. أنشئ الشعبة أولاً من لوحة الأستاذ.", "You have no sections yet. Create one from the teacher's dashboard first.")}</p>`; };
  document.querySelectorAll("[name=lv-k]").forEach(r => r.onchange = showCls); showCls();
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
      clsNames: kind === "cls" ? cls.filter(c => ids.includes(c.id)).map(c => String(c.name || c.id).slice(0, 80)).slice(0, 20) : [], did, meet, page: $("lv-pg").value || "/vlab/",
      state: "live", at: FV.serverTimestamp(), until: firebase.firestore.Timestamp.fromMillis(Date.now() + hrs * 3600e3)};
    $("lv-go").disabled = true; say("…", true);
    try { const r = await db.collection("live").add(d); MHKLive.host(r.id); if (meet) window.open(meet, "_blank", "noopener"); location.assign(d.page); }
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

/* who joined one session */
async function attendance(id) {
  const box = $("lv-att"); box.innerHTML = card("…");
  try { const s = await db.collection("live").doc(id).get(), d = s.data() || {};
    const L = (await db.collection("live").doc(id).collection("joined").get()).docs.map(x => x.data()).sort((a, b) => ms(a.at) - ms(b.at));
    box.innerHTML = card(`<h2 style="margin-top:0">👥 ${bi("الحاضرون في الجلسة", "Who joined")}: ${esc(d.title || "")}</h2>
      ${L.length ? `<div style="overflow-x:auto"><table class="lv-t"><thead><tr><th>${bi("الاسم", "Name")}</th><th>${bi("البريد الإلكتروني", "Email")}</th><th>${bi("وقت الانضمام", "Joined at")}</th></tr></thead><tbody>
      ${L.map(r => `<tr><td>${esc(r.name)}</td><td dir="ltr">${esc(r.email)}</td><td data-t="${ms(r.at)}">${when(r.at)}</td></tr>`).join("")}</tbody></table></div>` : `<p style="opacity:.75">${bi("لم ينضم أحد بعد.", "Nobody has joined yet.")}</p>`}`);
    box.scrollIntoView({behavior: "smooth", block: "start"});
  } catch (e) { box.innerHTML = card(`<p class="msg err">${why(e)}</p>`); }
}
})();
