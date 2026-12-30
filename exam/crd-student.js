/* The coordinator (مقرر القسم) and one student's account. window.CRDSTU
   - panel(box, {db, u, p, owner, done}): on the student's own page (/account.html?id=…): the account's name and study details, the student's line
     on the official list (name, status, transfer, warning, link), and a link to set a new password;
   - make(o): a new account for a student. The coordinator never knows a password: the student chooses it from a link sent to the student's email.
   What stays closed to the coordinator, by the rules: email, username, photo, bio, role, student number, private chats and the password.
   Every change names its line in the register of operations (depts/{did}/log) and the student is told. Rules: firestore.exam.rules. */
(() => {
"use strict";
const C = window.CRD, X = window.EXAM, S = window.CRDSTU = {}, bi = X.bi, esc = X.esc, low = s => String(s || "").trim().toLowerCase();
const ar = () => document.documentElement.dataset.lang !== "en", tx = (a, e) => (ar() ? a : e), FS = firebase.firestore, now = () => FS.FieldValue.serverTimestamp();
const F = ["name", "univ", "college", "dept", "spec", "stage", "section", "shift"], AR = {name: ["الاسم", "Name"], univ: ["الجامعة", "University"], college: ["الكلية", "College"], dept: ["القسم", "Department"], spec: ["التخصص", "Specialisation"], stage: ["المرحلة", "Year"], section: ["الشعبة", "Section"], shift: ["الدراسة", "Study"]};
const why = e => /permission-denied/.test((e && e.code) || "") ? bi("رُفض الإجراء: خارج صلاحياتك، أو الحساب خارج قسمك.", "Refused: beyond your permissions, or the account is outside your department.") : esc((e && (e.message || e.code)) || String(e));
const line = (D, b, em, by, k, t) => { const r = D.collection("log").doc(); b.set(r, {k, t: String(t).slice(0, 300), by: em, byName: String(by || em).slice(0, 80), at: now()}); return r.id; };
const sel = (id, L, v, no) => `<select id="${id}">${no ? `<option value="">${no}</option>` : ""}${(v && !L.includes(v) ? [v, ...L] : L).map(s => `<option value="${esc(s)}"${s === v ? " selected" : ""}>${esc(s)}</option>`).join("")}</select>`;
const btn = (id, a, e, g) => `<button type="button" class="btn${g ? " ghost" : ""}" id="${id}">${bi(a, e)}</button>`;
const code = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const words = s => String(s || "").replace(/\s+/g, " ").trim();
S.mail = s => /^[^@\s\/]+@[^@\s\/]+\.[^@\s\/]+$/.test(low(s));
// what changes between an account and the form, in words for the register and for the student
S.diff = (p, v) => F.filter(k => k in v && String(p[k] || "") !== v[k]).map(k => ({k, from: String(p[k] || ""), to: v[k]}));

/* The official list's name is the right one: a linked account that carries another name takes it. Only the name changes (and the department,
   when the account names none). o = {db, D, em, by, info, acc: {uid, email}, n, r} → true, or false when the account may not be changed */
S.rename = async o => { if (!o.acc || !o.acc.uid) return false; const ref = o.db.collection("profiles").doc(o.acc.uid), p = await ref.get().then(d => (d.exists ? d.data() : null)).catch(() => null), n = words(o.n).slice(0, 80);
  if (!p || n.length < 2 || words(p.name) === n || !/^(stu|sub)$/.test(p.role || "") || (p.lock || []).includes("name") || low(p.email) !== low(o.acc.email)) return false;
  const b = o.db.batch(), lg = line(o.D, b, o.em, o.by, "acc", `مطابقة اسم الحساب مع القائمة الرسمية: ${p.name || "—"} ← ${n}`), who = o.D.collection("people").doc(low(p.email)), old = await who.get().then(d => (d.data() || {}).msg || []).catch(() => []);
  b.update(ref, {name: n, lg, ...(p.univ ? {} : {univ: o.info.univ}), ...(p.dept ? {} : {dept: o.info.dept})});
  b.set(who, {name: n, ...(o.r ? {stage: o.r.stage, section: o.r.section, shift: o.r.shift} : {}), msg: [...old, {t: `✏️ صار اسمك في حسابك كما في القائمة الرسمية: ${n}. إن كان فيه خطأ فراسل مقرر القسم.`, at: FS.Timestamp.now()}].slice(-20), by: o.em, at: now()}, {merge: true});
  return b.commit().then(() => true, e => (console.warn("rename", e.code || e), false)); };

/* The list decides the year, section and study too: a teacher choosing an exam's students by section reads them from the account. o as in rename,
   o.quiet when the student has been told already. What the developer locked stays. → true, or false when nothing was (or may be) changed */
S.placed = (p, r) => ["stage", "section", "shift"].filter(k => r[k] && r[k] !== "بدون شعبة" && String(p[k] || "") !== r[k] && !(p.lock || []).includes(k));
S.place = async o => { if (!o.acc || !o.acc.uid || !o.r) return false; const ref = o.db.collection("profiles").doc(o.acc.uid), p = await ref.get().then(d => (d.exists ? d.data() : null)).catch(() => null);
  if (!p || !/^(stu|sub)$/.test(p.role || "") || low(p.email) !== low(o.acc.email)) return false; const L = S.placed(p, o.r); if (!L.length) return false;
  const b = o.db.batch(), t = L.map(k => `${AR[k][0]}: ${p[k] || "—"} ← ${o.r[k]}`).join(" · "), lg = line(o.D, b, o.em, o.by, "acc", `مطابقة حساب ${p.name || low(p.email)} مع القائمة الرسمية: ${t}`), who = o.D.collection("people").doc(low(p.email)), old = o.quiet ? null : await who.get().then(d => (d.data() || {}).msg || []).catch(() => []);
  b.update(ref, {...Object.fromEntries(L.map(k => [k, o.r[k]])), lg, ...(p.univ ? {} : {univ: o.info.univ}), ...(p.dept ? {} : {dept: o.info.dept})});
  if (old) b.set(who, {name: String(p.name || low(p.email)).slice(0, 80), stage: o.r.stage, section: o.r.section, shift: o.r.shift, msg: [...old, {t: `📋 صارت بيانات حسابك كما في القائمة الرسمية: ${C.rname(o.r)}. إن كان فيها خطأ فراسل مقرر القسم.`, at: FS.Timestamp.now()}].slice(-20), by: o.em, at: now()}, {merge: true});
  return b.commit().then(() => true, e => (console.warn("place", e.code || e), false)); };

/* ---------- a new account ---------- */
/* The person is made on a second copy of the portal's Firebase app, so the coordinator stays signed in as themself. The random password is
   thrown away at once. o = {db, D, em, by, info, v: {name, email, college, spec, stage, section, shift}, ay} → "new" | "had" (this email already has an account) */
S.make = async o => {
  const v = o.v, e = low(v.email); let app;
  const b = o.db.batch(), lg = line(o.D, b, o.em, o.by, "new", `إنشاء حساب طالب: ${v.name} · ${e}`), rec = {name: v.name, univ: o.info.univ, dept: o.info.dept, stage: v.stage, section: v.section, shift: v.shift, ay: o.ay, by: o.em, via: "new", at: now(), lg};
  ["college", "spec"].forEach(k => { if (v[k]) rec[k] = v[k]; }); b.set(o.db.collection("approved").doc(e), rec);
  try { await b.commit(); } catch (x) { // a second try after the email step failed: the record is there already and is mine
    const d = x.code === "permission-denied" ? await o.db.collection("approved").doc(e).get().catch(() => null) : null; if (!d || !d.exists) throw x; }
  try { app = firebase.apps.find(a => a.name === "crd-new") || firebase.initializeApp(firebase.app().options, "crd-new"); const a = app.auth(); await a.setPersistence(firebase.auth.Auth.Persistence.NONE);
    const pw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(30)))) + "aA1!"; let c;
    try { c = await a.createUserWithEmailAndPassword(e, pw); } catch (x) { if (x.code === "auth/email-already-in-use") return "had"; throw x; }
    await c.user.updateProfile({displayName: v.name}).catch(() => {}); await a.signOut(); await S.link(e); return "new"; } finally { if (app) app.auth().signOut().catch(() => {}); }
};
S.link = e => firebase.auth().sendPasswordResetEmail(low(e), {url: location.origin + "/account.html"});
// the form; o.v fills it, o.lock = a name of the list (year, section and study follow the list), o.ok(v) does the work
S.form = (box, o) => { const v = o.v || {};
  box.innerHTML = `<div class="it" style="display:block;position:relative;padding:14px;border:1px solid var(--line,#c5d0d8);border-radius:12px"><button type="button" class="btn ghost sm" id="cn-x" aria-label="${tx("إغلاق", "Close")}" style="position:absolute;left:8px;top:8px">✕</button><h3 style="margin-top:0;padding-left:52px">➕ ${bi("إنشاء حساب طالب جديد", "Create a new student account")}</h3>
    <p>${bi("يصل الطالب بريد فيه رابط يختار منه كلمة السر بنفسه. لا تعرف أنت كلمة السر، ويكون الحساب موثّقاً ومرتبطاً باسمه في القائمة.", "The student gets an email with a link to choose a password. You never see it. The account is verified and linked to the name on the list.")}</p>
    <div class="row"><label class="grow">${bi("الاسم الرباعي كما في السجلات", "Full name as in the records")}<input type="text" id="cn-n" maxlength="80" value="${esc(v.name || "")}"></label><label class="grow">${bi("البريد الإلكتروني للطالب", "The student's email")}<input type="text" inputmode="email" id="cn-e" dir="ltr" autocomplete="off" maxlength="120"></label></div>
    <div class="row">${o.lock ? `<p style="margin:6px 0"><b>${esc(C.rname(v, !ar()))}</b></p>` : `<label>${bi("المرحلة", "Year")}${sel("cn-stage", C.STAGES, v.stage)}</label><label>${bi("الشعبة", "Section")}${sel("cn-section", C.SECTIONS, v.section)}</label><label>${bi("الدراسة", "Study")}${sel("cn-shift", C.SHIFTS, v.shift)}</label>`}</div>
    <p>${btn("cn-ok", "إنشاء الحساب وإرسال الرابط", "Create and send the link")}</p><p class="msg" id="cn-m" role="status" hidden></p></div>`;
  const $ = id => box.querySelector("#" + id), say = (h, ok) => { const m = $("cn-m"); if (!m) return; m.hidden = false; m.className = "msg " + (ok ? "ok" : "err"); m.innerHTML = h; }; box.scrollIntoView({block: "center"});
  $("cn-x").onclick = () => { box.innerHTML = ""; };
  $("cn-ok").onclick = async ev => { const b = ev.currentTarget, w = {...v, name: words($("cn-n").value), email: low($("cn-e").value)}; if (!o.lock) ["stage", "section", "shift"].forEach(k => { w[k] = $("cn-" + k).value; });
    if (w.name.split(" ").length < 3) return say(bi("اكتب الاسم الثلاثي على الأقل.", "Write at least three names.")); if (!S.mail(w.email)) return say(bi("البريد غير صحيح. تأكد من كتابته.", "The email is not right."));
    if (!confirm(tx(`إنشاء حساب لـ ${w.name} وإرسال رابط كلمة السر إلى:\n${w.email}\n\nتأكد من البريد: من يملكه يدخل الحساب.`, `Create an account for ${w.name} and send the password link to:\n${w.email}\n\nCheck it: whoever owns this email opens the account.`))) return;
    b.disabled = true; say(bi("جارٍ الإنشاء…", "Creating…"), true); try { await o.ok(w, say); } catch (x) { say(why(x)); } b.disabled = false; }; };

/* ---------- on the student's page ---------- */
S.panel = async (box, o) => { const {db, p} = o, em = low(o.u.email); if (!/^(stu|sub)$/.test(p.role || "") || !p.email || low(p.email) === em) return;
  const g = (c, id) => db.collection(c).doc(id).get().then(d => (d.exists ? d.data() : null)).catch(() => null), me = await g("coordinators", em), mine = C.did(p.univ, p.dept);
  if (!me && !o.owner) return; const did = me ? me.did : mine; if (!did || (mine && mine !== did)) return; const D = db.collection("depts").doc(did), by = me ? me.name : "المطور", info = me || {univ: p.univ, dept: p.dept};
  if (!window.AUTOLISTS) await code("/exam/autolists.js").catch(() => {}); if (!window.ROLLMATCH) await code("/exam/rollmatch.js").catch(() => {});
  let R = {}, T = {}; const map = q => Object.fromEntries(q.docs.map(d => [d.id, {id: d.id, ...d.data()}]));
  const load = async () => { [R, T] = await Promise.all(["rolls", "sent"].map(c => D.collection(c).get().then(map))); };
  try { await load(); } catch (e) { return; } if (!box.isConnected) return;
  const e = low(p.email), all = () => Object.values(R).sort(C.byRoll).flatMap(r => Object.entries(r.st || {}).map(([sid, x]) => ({r, sid, x}))), find = () => all().find(k => low(k.x.e) === e);
  if (!mine && !find() && !o.owner) box.dataset.free = "1";   // an account with no department: linked first, then edited
  const stamp = v => ({...v, by: em, at: now()});
  // the student's own record: a line of news, shown in the bell and in the department's services
  const tell = async (b, t, k) => { const ref = D.collection("people").doc(e), old = await ref.get().then(d => (d.data() || {}).msg || []).catch(() => []); b.set(ref, stamp({name: (k ? k.x.n : p.name || e).slice(0, 80), ...(k ? {stage: k.r.stage, section: k.r.section, shift: k.r.shift} : {}), msg: [...old, {t: t.slice(0, 500), at: FS.Timestamp.now()}].slice(-20)}), {merge: true}); };
  // one list, and the copy its teachers have of it
  const put = (b, lg, r, st, mv) => { const v = {stage: r.stage, section: r.section, shift: r.shift, ay: r.ay || X.acadYear()}; b.set(D.collection("rolls").doc(r.id), stamp({...v, st, mv: mv ?? (r.mv || ""), lg})); const s = T[r.id]; if (s) b.set(D.collection("sent").doc(r.id), stamp({...v, to: s.to, cls: s.cls || [], ...AUTOLISTS.lists(st), lg})); };
  const list = async (k, x, t, news) => { const b = db.batch(), lg = line(D, b, em, by, "roll", `${t} · ${C.rname(k.r)}`), n = {...k, x}; put(b, lg, k.r, {...k.r.st, [k.sid]: x}); await tell(b, news, n); await b.commit(); };
  const LK = () => p.lock || [], sameLine = (k, dif) => k && (dif.length || words(p.name) !== words(k.x.n)) ? `<p class="msg err">⚠️ ${bi("بيانات الحساب تختلف عن القائمة الرسمية", "The account differs from the official list")}: <b>${esc(k.x.n)}</b> · ${esc(C.rname(k.r, !ar()))} ${btn("cs-same", "مطابقة الحساب مع القائمة", "Copy from the list", 1)}</p>` : "";
  const draw = (msg, bad) => { const k = find(), v = f => esc(p[f] || (f === "univ" || f === "dept" ? info[f] : "") || ""), dif = k ? ["stage", "section", "shift"].filter(f => String(p[f] || "") !== k.r[f]) : [];
    box.innerHTML = `<div class="card" style="margin-top:14px;border-inline-start:5px solid #9a5b00"><h2 style="margin-top:0">🛠️ ${bi("إدارة حساب الطالب", "Manage the student's account")} <small>· ${o.owner && !me ? bi("المطور", "Developer") : bi("مقرر القسم", "Coordinator")}</small></h2><p class="msg ${bad ? "err" : "ok"}" id="cs-m" role="status"${msg ? "" : " hidden"}>${msg || ""}</p>
      ${o.owner ? "" : `<h3>1. ${bi("بيانات الحساب", "Account details")}</h3>`}${LK().length && !o.owner ? `<p class="msg">🔒 ${bi("ثبّت المطور", "Set by the developer")}: ${LK().filter(f => AR[f]).map(f => bi(...AR[f])).join("، ")}. ${bi("لا تتغيّر إلا بموافقته. أرسل إليه الطلب من «مشاكل المستخدمين».", "Only the developer changes these; send a request from “Users' problems”.")}</p>` : ""}${o.owner ? sameLine(k, dif) : box.dataset.free && !k ? `<p class="msg err">${bi("هذا الحساب بلا قسم. اربطه باسمه في القائمة الرسمية أولاً (الفقرة 2)، ثم عدّل بياناته.", "This account names no department. Link it to its name on the list first (part 2), then edit it.")}</p>` : `
      <div class="row"><label class="grow">${bi("الاسم", "Name")}<input type="text" id="cs-name" maxlength="80" value="${v("name")}"></label></div>
      <div class="row"><label>${bi("الكلية", "College")}<input type="text" id="cs-college" data-combo="college" maxlength="100" value="${v("college") || esc(info.college || "")}"></label><label>${bi("التخصص", "Specialisation")}<input type="text" id="cs-spec" data-combo="spec" maxlength="100" value="${v("spec")}"></label></div>
      <div class="row">${[["stage", C.STAGES], ["section", C.SECTIONS], ["shift", C.SHIFTS]].map(([f, L]) => `<label>${bi(...AR[f])}${sel("cs-" + f, L, p[f] || "", tx("غير محدد", "Not set"))}</label>`).join("")}</div>
      <p class="muted">${esc(info.dept)} · ${esc(info.univ)}</p>${sameLine(k, dif)}
      <p>${btn("cs-ok", "حفظ بيانات الحساب", "Save the details")}</p>`}
      <h3>2. ${bi("القائمة الرسمية", "Official list")}</h3>${k ? `<p>${bi("مسجّل في", "Listed in")}: <b>${esc(C.rname(k.r, !ar()))}</b> · ${bi("الإنذارات", "Warnings")}: <b>${k.x.w || 0}</b></p>
      <div class="row"><label class="grow">${bi("الاسم في القائمة", "Name on the list")}<input type="text" id="cl-n" maxlength="80" value="${esc(k.x.n)}"></label><label>${bi("الحالة", "Status")}<select id="cl-s">${Object.entries(C.STATUS).map(([a, b]) => `<option value="${a}"${a === (k.x.s || "on") ? " selected" : ""}>${tx(...b)}</option>`).join("")}</select></label></div><p>${btn("cl-ok", "حفظ في القائمة", "Save on the list")} ${btn("cl-off", "فك الربط بالحساب", "Unlink the account", 1)}</p>
      <div class="row"><label>${bi("نقل إلى شعبة", "Move to section")}<select id="cm-to"><option value="">${tx("اختر", "Choose")}</option>${Object.values(R).sort(C.byRoll).filter(q => q.id !== k.r.id && q.stage === k.r.stage).map(q => `<option value="${esc(q.id)}">${esc(C.rname(q, !ar()))}</option>`).join("")}</select></label><label class="grow">${bi("السبب أو رقم الأمر", "Reason or order number")}<input type="text" id="cm-w" maxlength="200"></label></div><p>${btn("cm-ok", "تنفيذ النقل", "Move", 1)}</p>
      <div class="row"><label class="grow">${bi("إنذار أو تنبيه إلى الطالب", "Warning to the student")}<input type="text" id="cw-t" maxlength="400" value="${esc(tx(`إنذار غياب رقم ${(k.x.w || 0) + 1}`, `Absence warning no. ${(k.x.w || 0) + 1}`))}"></label></div><p>${btn("cw-ok", "تسجيل الإنذار وإرساله", "Record and send", 1)}</p>`
      : (() => { const N = all().filter(q => !q.x.e && (q.x.s || "on") === "on").map(q => ({...q, s: window.ROLLMATCH ? ROLLMATCH.score(q.x.n, p).s : 0})).sort((a, b) => b.s - a.s || a.x.n.localeCompare(b.x.n, "ar")); return `<p>${bi("الحساب غير مرتبط باسم في القوائم. الأقرب إلى اسمه في أول القائمة.", "Not linked to a name on the lists. The nearest names come first.")}</p><div class="row"><label class="grow">${bi("الاسم الرسمي", "Official name")}<select id="ck-n"><option value="">${tx("اختر الاسم", "Choose the name")}</option>${N.map(q => `<option value="${esc(q.r.id)}|${q.sid}">${q.s >= .6 ? "🟡 " : ""}${esc(q.x.n)} · ${esc(C.rname(q.r, !ar()))}</option>`).join("")}</select></label></div><p>${btn("ck-ok", "ربط الحساب بالاسم", "Link")}</p>`; })()}
      <h3>3. ${bi("الدخول إلى الحساب", "Signing in")}</h3><p>${bi("إذا نسي الطالب كلمة السر، أرسل إلى بريده رابطاً يختار منه كلمة جديدة.", "If the student forgot the password, send a link to choose a new one.")} <span dir="ltr">${esc(p.email)}</span></p><p>${btn("cp-ok", "إرسال رابط كلمة السر", "Send a password link", 1)}</p>
      <p class="muted">🔒 ${bi("لا يفتح هذا القسم كلمة السر ولا المحادثات الخاصة ولا الرقم الجامعي ولا الدرجات. كل تعديل يُسجّل باسمك ويصل إلى الطالب إشعار به.", "Password, private chats, student number and marks stay closed. Each change is recorded under your name and the student is told.")}</p></div>`;
    if (window.MHKCombo) MHKCombo.wire(box);
    const $ = id => box.querySelector("#" + id), on = (id, f) => { const b = $(id); if (b) b.onclick = async () => { b.disabled = true; try { const m = await f(); if (m) { await load(); draw(m); } } catch (x) { draw(why(x), true); } if (b.isConnected) b.disabled = false; $("cs-m").scrollIntoView({block: "center"}); }; }, warn = (a, b) => { const m = $("cs-m"); m.hidden = false; m.className = "msg err"; m.innerHTML = bi(a, b); return ""; };
    const save = async v => { if (!o.owner) LK().forEach(f => delete v[f]); const L = S.diff(p, v); if (!L.length) return warn("لا يوجد تغيير لحفظه.", "Nothing changed."); const b = db.batch(), txt = L.map(d => `${AR[d.k][0]}: ${d.from || "—"} ← ${d.to || "—"}`).join(" · "), lg = line(D, b, em, by, "acc", `تعديل حساب ${p.name || e}: ${txt}`), u = {lg};
      L.forEach(d => { u[d.k] = d.to || FS.FieldValue.delete(); }); if (o.owner) u.lock = p.lock = [...new Set([...LK(), ...L.map(d => d.k)])]; b.update(db.collection("profiles").doc(p.uid), u); await tell(b, o.owner ? `🔒 عدّل المطور بيانات حسابك وثبّتها: ${txt}. لتغييرها أرسل طلباً من «تعديل الملف».` : `✏️ عدّل مقرر القسم بيانات حسابك: ${txt}. إن كان فيها خطأ فصحّحه من «تعديل الملف» أو راسل المقرر.`, find()); await b.commit(); L.forEach(d => { p[d.k] = d.to; }); if (o.done) o.done(p); return bi("حُفظت بيانات الحساب، ووصل إلى الطالب إشعار بالتعديل.", "Saved, and the student was told."); };
    if (!o.owner) LK().forEach(f => { const i = $("cs-" + f); if (i) i.disabled = true; });
    const base = () => ({univ: mine ? p.univ : info.univ, dept: mine ? p.dept : info.dept});
    on("cs-ok", () => { const v = {...base()}; ["name", "college", "spec", "stage", "section", "shift"].forEach(f => { v[f] = words($("cs-" + f).value); }); if (v.name.length < 2) return warn("اكتب الاسم.", "Write the name."); return save(v); });
    on("cs-same", () => save({...base(), name: words(k.x.n), stage: k.r.stage, section: k.r.section, shift: k.r.shift}));
    on("cl-ok", async () => { const n = words($("cl-n").value), s = $("cl-s").value; if (n.length < 2) return warn("اكتب الاسم.", "Write the name."); if (n === k.x.n && s === (k.x.s || "on")) return warn("لا يوجد تغيير لحفظه.", "Nothing changed."); await list(k, {...k.x, n, s}, `تعديل ${k.x.n}: ${n} · ${C.STATUS[s][0]}`, `📋 حُدّث اسمك أو حالتك في القائمة الرسمية: ${n} · ${C.STATUS[s][0]}.`); return bi("حُفظ في القائمة الرسمية.", "Saved on the official list."); });
    on("cl-off", async () => { if (!confirm(tx("فك ارتباط هذا الحساب بالاسم؟", "Unlink this account?"))) return ""; const b = db.batch(), lg = line(D, b, em, by, "roll", `فك ربط ${k.x.n} · ${C.rname(k.r)}`); put(b, lg, k.r, {...k.r.st, [k.sid]: {...k.x, e: ""}}); b.set(D.collection("people").doc(e), stamp({name: (p.name || e).slice(0, 80), stage: "", section: "", shift: ""}), {merge: true}); await b.commit(); return bi("فُك الربط.", "Unlinked."); });
    on("ck-ok", async () => { const q = $("ck-n").value.split("|"), r = R[q[0]]; if (!r) return warn("اختر الاسم أولاً.", "Choose the name first."); const n = {r, sid: q[1], x: r.st[q[1]]}; if (n.x.e) return warn("هذا الاسم مرتبط بحساب آخر.", "Already linked."); await list(n, {...n.x, e}, `ربط ${n.x.n} بحسابه`, `🔗 رُبط حسابك باسمك في القائمة الرسمية: ${n.x.n} · ${C.rname(r)}.`); return bi("رُبط الحساب باسمه في القائمة.", "Linked."); });
    on("cw-ok", async () => { const t = words($("cw-t").value); if (!t) return warn("اكتب نص الإنذار.", "Write the warning."); if (!confirm(tx(`تسجيل الإنذار وإرساله إلى ${k.x.n}؟`, `Record and send to ${k.x.n}?`))) return ""; await list(k, {...k.x, w: (k.x.w || 0) + 1}, `إنذار إلى ${k.x.n}: ${t}`, "⚠️ " + t); return bi("سُجّل الإنذار ووصل إلى الطالب.", "Recorded and sent."); });
    on("cm-ok", async () => { const to = R[$("cm-to").value], w = words($("cm-w").value); if (!to) return warn("اختر الشعبة أولاً.", "Choose the section first."); if (!confirm(tx(`نقل ${k.x.n} إلى ${C.rname(to)}؟`, `Move ${k.x.n} to ${C.rname(to, 1)}?`))) return "";
      const b = db.batch(), lg = line(D, b, em, by, "move", `نقل ${k.x.n} من ${C.rname(k.r)} إلى ${C.rname(to)}${w ? " · " + w : ""}`), m = D.collection("moves").doc(), st = {...k.r.st}; delete st[k.sid];
      b.set(m, stamp({sid: k.sid, n: k.x.n, from: k.r.id, to: to.id, kind: to.shift !== k.r.shift ? "shift" : "sec", why: w})); put(b, lg, k.r, st, m.id); put(b, lg, to, {...to.st, [k.sid]: k.x}); await tell(b, `🔁 نُقلت إلى: ${C.rname(to)}.`, {...k, r: to}); await b.commit();
      if (await S.place({db, D, em, by, info, acc: {uid: p.uid, email: p.email}, r: to, quiet: true})) { S.placed(p, to).forEach(f => { p[f] = to[f]; }); if (o.done) o.done(p); return bi("نُفّذ النقل، وحُدّثت شعبة الطالب في حسابه.", "Moved, and the account follows."); } return bi("نُفّذ النقل. لم تتغيّر بيانات الحساب لأنها مطابقة أو ثبّتها المطور.", "Moved. The account was left as it is: it matches already or is locked."); });
    on("cp-ok", async () => { if (!confirm(tx(`إرسال رابط كلمة السر إلى ${p.email}؟`, `Send a password link to ${p.email}?`))) return ""; await S.link(p.email); return bi("أُرسل الرابط إلى بريد الطالب.", "Sent to the student's email."); });
  };
  draw();
};
})();
