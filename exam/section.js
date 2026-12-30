/* The class section dashboard (لوحة الشعبة الدراسية): one screen per section for its teacher and the developer.
   Reads what the portal already keeps (exam project): classes/{cid} and its members, lectures (+ in/{uid}, prep/{uid}),
   examResults/{uid}/r (classId = cid), reports/{uid}; and from the site project the lab time of each student
   (labtime/{email} and its labs). Writes: lab groups and the roster in classes/{cid}/meta/roster (labGroups {uid: board},
   roster [{u, n, g, lv}], names only; read by the section's approved members, who see their classmates on My page), attendance corrections in
   lectures/{lid}/in/{uid}, and report grades in reports/{uid} {exps: {"fund:3": {s, m, w}}}; test marks (exam/secmarks.js), the lecture
   timetable (classes/{cid}.sched), and the section's work group (classes/{cid}.gid).
   Link: /exam/section.html#c=<class id>. Students and other teachers get a notice instead. */
(() => {
"use strict";
const X = window.EXAM, $ = id => document.getElementById(id), bi = X.bi, esc = X.esc;
const ar = () => document.documentElement.dataset.lang !== "en", tx = (a, e) => (ar() ? a : e), low = s => String(s || "").trim().toLowerCase();
const root = $("sec-root"), cid = new URLSearchParams(location.hash.slice(1)).get("c") || "";
const LABS = window.LAB_EXPS || [], SN = () => window.SiteNav;
const ms = t => (t && t.toMillis ? t.toMillis() : t && t.seconds ? t.seconds * 1000 : 0);
const card = (h, id) => `<section class="card"${id ? ` id="${id}"` : ""}>${h}</section>`;
const ST = {p: ["حاضر", "Present", "✅"], l: ["متأخر", "Late", "🕒"], x: ["معذور", "Excused", "📄"], a: ["غائب", "Absent", "❌"]};
const RS = {"": ["لم يسلّم", "Not handed in"], s: ["سلّم", "Handed in"], g: ["مُقيَّم", "Graded"]};
const SIMKEY = {fund: "vlab-fund", dig: "vlab-del003"};
const expKey = e => e.lab + ":" + e.i;
const expName = e => { const L = LABS.find(l => l[0] === e.lab), x = L && L[3] && L[3][e.i - 1]; return x ? tx(x[0], x[1] || x[0]) : `${e.lab} ${e.i}`; };
addEventListener("hashchange", () => location.reload());

if (typeof EXA === "undefined") { root.innerHTML = card(`<p class="msg err">${bi("تعذّر الاتصال بالخادم. تأكد من الإنترنت ثم أعد فتح الصفحة.", "Could not reach the server.")}</p>`); return; }
const db = EXA.firestore(), FV = firebase.firestore.FieldValue, site = () => firebase.firestore();
const deny = (who) => card(`<p class="msg err" style="margin:0">🚫 ${bi(`هذه اللوحة غير مخصّصة لك. أنت حالياً بصفة «${who[0]}»، ولا تملك الصلاحيات اللازمة؛ فلوحة الشعبة لأستاذ الشعبة وللمطوّر وحدهما. سُجّلت هذه المحاولة.`, `This panel is not for you. You are currently ${who[1]} and do not have the needed permissions; the section dashboard is for the section's teacher and the developer alone. This attempt has been logged.`)}</p><p><a class="btn" href="/exam/me.html">${bi("صفحتي", "My page")}</a></p>`);

EXA.auth().onAuthStateChanged(async u => {
  root.innerHTML = "";
  if (!u) return X.authBox($("sec-auth"), bi("سجّل الدخول بحساب الأستاذ لفتح لوحة الشعبة.", "Sign in with the teacher account to open the section dashboard."));
  $("sec-auth").innerHTML = "";
  const em = low(u.email), owner = X.isAdmin(u);
  const teach = owner || await db.collection("teachers").doc(em).get().then(d => d.exists).catch(() => false);
  if (!teach) { const stu = await db.collection("approved").doc(em).get().then(d => d.exists).catch(() => false);
    try { window.MHKA && MHKA.send("intrude", "/exam/section.html"); } catch (e) {}
    root.innerHTML = deny(stu ? ["طالب موثّق", "a verified student"] : ["مستخدم غير موثّق", "an unverified user"]); return; }
  if (!cid) return pickClass(em, owner);
  let C; try { const d = await db.collection("classes").doc(cid).get(); if (!d.exists) throw {code: "not-found"}; C = {id: d.id, ...d.data()}; }
  catch (e) { root.innerHTML = card(`<p class="msg err">${bi("لم أجد هذه الشعبة.", "Section not found.")}</p>`); return; }
  if (!owner && low(C.ownerEmail) !== em) { root.innerHTML = deny(["أستاذ (لشعبة غير هذه)", "a teacher of another section"]); return; }
  if (distDue()) { root.innerHTML = card(`<p>${bi("جارٍ مطابقة الطلبة مع شعبهم…", "Matching students with their sections…")}</p>`); await distribute(em, owner).then(d => { PLACED = d.done; }).catch(() => {}); }
  board(C, u, owner);
});

// no section chosen: the teacher's own sections (the developer: every section)
async function pickClass(em, owner) {
  root.innerHTML = card(`<p>${bi("جارٍ تحميل الشعب…", "Loading sections…")}</p>`);
  const q = owner ? await db.collection("classes").get() : await db.collection("classes").where("ownerEmail", "==", em).get();
  if (window.MHKCodes) MHKCodes.keep(db, q.docs.map(d => ({id: d.id, ...d.data()})));
  const L = q.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => String(a.subjectName || a.name).localeCompare(String(b.subjectName || b.name)));
  root.innerHTML = card(`<h2 style="margin-top:0">${bi("اختر الشعبة", "Choose a section")}</h2>${L.length ? L.map(c => `<p style="margin:6px 0"><a class="btn ghost" href="#c=${esc(c.id)}">📊 ${esc(label(c))}${owner ? ` <small class="muted">· ${esc(tname(c))}</small>` : ""}</a></p>`).join("") : `<p class="muted">${bi("لا توجد شعب بعد. أنشئها من «المقررات الدراسية والشُّعب» في لوحة الأستاذ.", "No sections yet. Create them from Courses and sections in the teacher dashboard.")}</p>`}`) + (L.length ? `<section class="card" id="sd-box"></section>` : "");
  if (L.length) drawDist(em, owner);
}

/* ---------- each student in the section their own profile names (exam/secdist.js) ----------
   Runs by itself once a day when the teacher opens a section, and by the button. A student is added only when the profile states the same
   year, section and study; what is missing, different or refused before is listed for the teacher and never changed here. */
let PLACED = [];
const DIST = "mhk-secdist", distDue = () => { try { return Date.now() - +(localStorage.getItem(DIST) || 0) > 864e5; } catch (e) { return false; } };
async function distribute(em, owner, only) {
  const [cq, pq] = await Promise.all([(owner ? db.collection("classes") : db.collection("classes").where("ownerEmail", "==", em)).get(), db.collection("profiles").where("role", "==", "stu").get()]);
  const K = cq.docs.map(d => ({id: d.id, ...d.data(), members: {}})), P = pq.docs.map(d => ({id: d.id, ...d.data()})), by = Object.fromEntries(K.map(c => [c.id, c])), done = [], unv = new Set();
  await Promise.all(K.map(c => db.collection("classes").doc(c.id).collection("members").get().then(q => q.docs.forEach(d => { c.members[d.id] = d.data().status; }))));
  if (!only && !window.MHKV) { const jobs = SECDIST.audit(P, K).filter(o => o.k === "ready").flatMap(o => o.to.filter(id => !by[id].members[o.p.id]).map(id => [o, by[id]])); let i = 0;
    await Promise.all(Array.from({length: 5}, async () => { while (i < jobs.length) { const [o, c] = jobs[i++]; try { await db.collection("classes").doc(c.id).collection("members").doc(o.p.id).set({uid: o.p.id, email: low(o.p.email), name: String(o.p.name || "").slice(0, 80), status: "approved", at: FV.serverTimestamp()}); c.members[o.p.id] = "approved"; done.push({name: o.p.name, cid: c.id, uid: o.p.id}); } catch (e) { if (e.code === "permission-denied") unv.add(o.p.id); else throw e; } } }));
    try { localStorage.setItem(DIST, String(Date.now())); localStorage.setItem(DIST + "-unv", JSON.stringify([...unv])); } catch (e) {} }
  else try { JSON.parse(localStorage.getItem(DIST + "-unv") || "[]").forEach(x => unv.add(x)); } catch (e) {}
  return {A: SECDIST.audit(P, K), by, done, unv};
}
const DK = {in: ["✅ في شعبته", "✅ In the right section"], ready: ["➡️ جاهز للإضافة", "➡️ Ready to add"], unv: ["🪪 حسابه غير موثّق بعد", "🪪 Account not verified yet"], pend: ["⏳ طلب انضمام ينتظر قرارك", "⏳ Asked to join, waits for you"], wrong: ["⚠️ مسجّل في شعبة غير المذكورة في ملفه", "⚠️ In another section than the profile's"], miss: ["✏️ بيانات ناقصة في ملفه", "✏️ Profile incomplete"], none: ["❔ لا توجد لديك هذه الشعبة", "❔ You have no such section"], rej: ["🚫 سبق أن رفضته", "🚫 You refused them before"]};
async function drawDist(em, owner, run) {
  const el = $("sd-box"); el.innerHTML = `<h2 style="margin-top:0">🧭 ${bi("توزيع الطلبة على شعبهم", "Students and their sections")}</h2><p>⏳ ${bi("جارٍ مطابقة ملفات الطلبة مع الشُّعب…", "Matching profiles with sections…")}</p>`;
  let D; try { D = await distribute(em, owner, !run && !distDue()); } catch (e) { el.innerHTML = `<p class="msg err">${esc(e.code || e)}</p>`; return; }
  const NE = {stage: ["المرحلة", "Year"], section: ["الشعبة", "Section"], shift: ["الدراسة (صباحي/مسائي)", "Study"]}, st = o => o.k === "ready" && D.unv.has(o.p.id) ? "unv" : o.k, sh = id => { const c = D.by[id]; return [c.stage && tx("المرحلة ", "Year ") + c.stage, c.section && tx("شعبة ", "Section ") + c.section, c.shift].filter(Boolean).join(" · "); }, n = k => D.A.filter(o => st(o) === k).length, ord = Object.keys(DK), A = D.A.slice().sort((a, b) => (st(a) === "in") - (st(b) === "in") || ord.indexOf(st(a)) - ord.indexOf(st(b)) || String(a.p.name).localeCompare(String(b.p.name), "ar"));
  el.innerHTML = `<h2 style="margin-top:0">🧭 ${bi("توزيع الطلبة على شعبهم", "Students and their sections")}</h2><p class="muted">${bi("يُضاف الطالب تلقائياً إلى الشعبة التي كتبها في ملفه إذا طابقت المرحلة والشعبة والدراسة. من نقصت بياناته أو اختلفت يظهر هنا لتراجعه.", "A student joins the section named in their profile when the year, section and study all agree. Anyone with missing or different details is listed here.")}</p>
    ${D.done.length ? `<p class="sec-w">✅ ${bi(`أُضيف الآن ${D.done.length} طالباً إلى شعبهم.`, `${D.done.length} students added to their sections now.`)}</p>` : ""}<div class="kpis">${ord.filter(n).map(k => `<div class="kpi"><b>${n(k)}</b>${bi(...DK[k])}</div>`).join("")}</div>
    <div class="tw"><table><thead><tr><th>#</th><th>${bi("الطالب", "Student")}</th><th>${bi("الحالة", "State")}</th><th>${bi("المرحلة في ملفه", "Year in profile")}</th><th>${bi("الشعبة في ملفه", "Section in profile")}</th><th>${bi("الدراسة", "Study")}</th><th>${bi("الناقص", "Missing")}</th><th>${bi("شعبته الآن", "Section now")}</th><th></th></tr></thead><tbody>${A.map((o, i) => `<tr><td>${i + 1}</td><td>${esc(o.p.name || o.p.email)}</td><td>${bi(...DK[st(o)])}</td><td>${esc(o.r.stage || o.p.stage || "—")}</td><td>${esc(o.r.section || "—")}</td><td>${esc(o.r.shift || "—")}</td><td>${o.need.map(k => bi(...NE[k])).join("، ") || "—"}</td><td>${o.at.map(id => esc(sh(id))).join("<br>") || "—"}</td><td><a class="btn ghost" style="min-height:30px;padding:2px 10px" href="/exam/me.html#u=${esc(o.p.id)}">${bi("الملف", "Profile")}</a></td></tr>`).join("")}</tbody></table></div>
    <p><button class="btn" type="button" id="sd-go">🔄 ${bi("مطابقة وتوزيع الآن", "Match and add now")}</button> <button class="btn ghost" type="button" id="sd-csv">⬇️ ${bi("تصدير (Excel)", "Export (Excel)")}</button></p>`;
  $("sd-go").onclick = () => drawDist(em, owner, true);
  $("sd-csv").onclick = () => X.csv([["#", tx("الطالب", "Student"), tx("البريد", "Email"), tx("الحالة", "State"), tx("المرحلة", "Year"), tx("الشعبة", "Section"), tx("الدراسة", "Study"), tx("الناقص", "Missing")], ...A.map((o, i) => [i + 1, o.p.name, o.p.email, tx(...DK[st(o)]), o.r.stage || o.p.stage, o.r.section, o.r.shift, o.need.map(k => tx(...NE[k])).join("، ")])], "students-sections.csv");
}
const tname = c => String(c.teacher || c.ownerEmail || "").replace(/^\s*(ال)?[اأ]ستاذ\s*:?\s*/, "");
const label = c => [c.subjectName || c.name, c.stage && tx("المرحلة ", "Year ") + c.stage, c.section && tx("شعبة ", "Section ") + c.section, c.shift].filter(Boolean).join(" · ");

async function board(C, u, owner) {
  root.innerHTML = card(`<p>${bi("جارٍ جمع بيانات الشعبة…", "Gathering the section's data…")}</p>`);
  const cref = db.collection("classes").doc(cid);
  // members and their profiles
  const mq = await cref.collection("members").get(), M = mq.docs.map(d => ({id: d.id, ...d.data()}));
  const ok = M.filter(m => m.status === "approved"), pend = M.filter(m => m.status === "pending");
  const P = {}; await Promise.all(ok.map(m => db.collection("profiles").doc(m.id).get().then(d => { P[m.id] = d.data() || {}; }).catch(() => { P[m.id] = {}; })));
  const nm = m => (P[m.id] && P[m.id].name) || m.name || m.email || m.id;
  ok.sort((a, b) => nm(a).localeCompare(nm(b), "ar"));
  // lectures with their attendance and preparation records
  const lq = await cref.collection("lectures").get().catch(() => ({docs: []}));
  const L = lq.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : ms(a.startAt) - ms(b.startAt)));
  await Promise.all(L.map(async l => { const [i, p] = await Promise.all([cref.collection("lectures").doc(l.id).collection("in").get().catch(() => ({docs: []})), cref.collection("lectures").doc(l.id).collection("prep").get().catch(() => ({docs: []}))]);
    l.in = Object.fromEntries(i.docs.map(d => [d.id, d.data()])); l.prep = Object.fromEntries(p.docs.map(d => [d.id, d.data()])); }));
  // granted leave (the coordinator) counts as excused by itself, and the coordinator gets the count of absences
  if (window.CRD) await CRD.syncClass(db, u, C, ok.map(m => ({uid: m.id, email: m.email || (P[m.id] || {}).email, name: nm(m), at: m.at})), L).catch(() => 0);
  // reports, marks, lab time
  const R = {}, MK = {}, LT = {};
  await Promise.all(ok.map(async m => {
    R[m.id] = await cref.collection("reports").doc(m.id).get().then(d => (d.data() || {}).exps || {}).catch(() => ({}));
    MK[m.id] = await db.collection("examResults").doc(m.id).collection("r").where("classId", "==", cid).get().then(q => q.docs.map(d => d.data())).catch(() => []);
    const e2 = low(m.email || (P[m.id] || {}).email);
    if (e2) { const [cardD, labs] = await Promise.all([site().collection("labtime").doc(e2).get().then(d => d.data() || null).catch(() => null), site().collection("labtime").doc(e2).collection("labs").get().then(q => Object.fromEntries(q.docs.map(d => [d.id, d.data()]))).catch(() => ({}))]);
      LT[m.id] = {card: cardD, labs}; } else LT[m.id] = {card: null, labs: {}};
  }));
  const meta = await cref.collection("meta").doc("roster").get().then(d => d.data() || null).catch(() => null);
  const Mr = meta || {labGroups: C.labGroups || {}, boards: C.boards || 10, roster: C.roster || []};   // earlier copies lived on the class doc
  const S = {C, Mr, ok, pend, P, nm, L, R, MK, LT, owner, u, tab: new URLSearchParams(location.hash.slice(1)).get("t") === "hw" ? "hw" : "stu", oldOnClass: "roster" in C || "labGroups" in C};
  await Promise.all([SECMARKS.drafts(S, cref), cref.collection("meta").doc("extra").get().then(d => { S.extra = (d.data() || {}).m || {}; }).catch(() => {})]);
  // keep the roster students see on My page in step (names and lab groups only)
  syncRoster(S).catch(() => {});
  draw(S);
}

/* ---------- derived figures ---------- */
const stOf = (l, uid, m) => { const r = l.in && l.in[uid]; if (r) return r.st || "p"; if (l.status === "open") return ""; if (m && ms(m.at) > (ms(l.closedAt) || ms(l.startAt) || Date.parse(l.date))) return "-"; return l.status === "closed" ? "a" : ""; };
const attOf = (S, m) => { const v = S.L.map(l => stOf(l, m.id, m)).filter(x => x && x !== "-"); const pres = v.filter(x => x === "p" || x === "l" || x === "x").length, abs = v.filter(x => x === "a").length;
  return {n: v.length, pres, abs, pct: v.length ? Math.round(pres / v.length * 100) : null}; };
const expsOf = S => { const m = new Map(); S.L.forEach(l => (l.exps || []).forEach(e => { if (!m.has(expKey(e))) m.set(expKey(e), {...e, on: []}); m.get(expKey(e)).on.push(l); })); return [...m.values()]; };
const marksOf = (S, m) => { const ex = S.MK[m.id].map(r => ({id: "x:" + r.sid, t: (r.title && typeof r.title === "object" ? tx(r.title.ar || r.title.en, r.title.en || r.title.ar) : r.title) || [r.subject, r.type].filter(Boolean).join(" · ") || tx("امتحان", "Exam"), mark: r.mark, w: r.weight, at: ms(r.at), d: ms(r.at) ? new Date(ms(r.at)).toLocaleDateString("en-CA", {timeZone: "Asia/Baghdad"}) : ""}));
  const rp = Object.entries(S.R[m.id] || {}).filter(([, v]) => v && v.s === "g" && v.m != null).map(([k, v]) => { const [lab, i] = k.split(":"); if (lab === "t") return {id: k, t: v.t, k: v.k, d: v.d, mark: v.m, w: v.w || 10, at: Date.parse(v.d) || 0}; const on = S.L.find(l => (l.exps || []).some(e => expKey(e) === k)); return {id: "r:" + k, t: tx("تقرير: ", "Report: ") + expName({lab, i: +i}), d: on ? on.date : "", mark: v.m, w: v.w || 10, at: 9e15}; });
  const all = ex.concat(rp), avg = SECMARKS.average(all, S.C.wts, S.C.drop); return {all, avg}; };
const labMin = (S, m) => { const c = S.LT[m.id].card; return c ? (c.lab || 0) : Math.round(Object.values(S.LT[m.id].labs).reduce((a, x) => a + (x.total || 0), 0) / 60); };
const expTime = (S, m, e) => { const k = SIMKEY[e.lab], L = k && S.LT[m.id].labs[k], x = L && L.exps && L.exps["e" + e.i]; return x ? Math.round((x.t || 0) / 60) : 0; };
const prepDone = (S, m, e) => e.on.some(l => { const d = l.prep[m.id]; return d && d.done && d.done[e.lab + "_" + e.i]; });
const prepCell = (S, m, e) => { const P = window.PRELAB; if (!P) return prepDone(S, m, e) ? "✅" : "○"; const D = e.on.map(l => l.prep[m.id]).filter(Boolean), st = D.map(d => P.state(e.lab, e.i, d)), s = ["ready", "done", "help", "part"].find(x => st.includes(x)) || "none"; return bi(...P.LABEL[s]); };
const lvName = (S, m) => { const p = S.P[m.id] || {}, n = esc(S.nm(m)); return SN() && SN().nameHTML && p.lv >= 2 ? SN().nameHTML(S.nm(m), "stu", Math.min(+p.lv, 5), n) : n; };
const groups = S => S.Mr.labGroups || {};

/* ---------- drawing ---------- */
function draw(S) {
  const C = S.C, A = S.ok.map(m => attOf(S, m)), Mx = S.ok.map(m => marksOf(S, m));
  const attPct = (() => { const n = A.reduce((a, x) => a + x.n, 0), p = A.reduce((a, x) => a + x.pres, 0); return n ? Math.round(p / n * 100) : null; })();
  const mAvg = (() => { const v = Mx.map(x => x.avg).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; })();
  const E = expsOf(S), lateRep = S.ok.filter(m => E.some(e => e.on.some(l => l.status === "closed") && !(S.R[m.id] || {})[expKey(e)])).length;
  const hrs = S.ok.length ? Math.round(S.ok.reduce((a, m) => a + labMin(S, m), 0) / S.ok.length / 6) / 10 : 0;
  const many = S.ok.filter((m, i) => A[i].abs >= 3);
  const joinUrl = location.origin + "/account.html?class=" + encodeURIComponent(C.code || "");
  root.innerHTML = card(`
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start">
      <div style="flex:1;min-width:240px"><h2 style="margin:0">${esc(label(C))}</h2>
        <p class="muted" style="margin:4px 0">${bi("الأستاذ", "Teacher")}: ${esc(tname(C))} · ${bi("الطلبة", "Students")}: <b>${S.ok.length}</b> · ${bi("المحاضرات المسجّلة في سجل الحضور", "Lectures in the register")}: <b>${S.L.length}</b> · ${bi("المحاضرات في الجدول", "Lectures in the timetable")}: <b>${dated(C).length}</b></p>${nextLec(C)}
        ${C.code ? `<p style="margin:6px 0">${bi("رمز الانضمام", "Join code")}: <b dir="ltr" style="font-size:18px;letter-spacing:2px">${esc(C.code)}</b> <button class="btn ghost" type="button" id="sc-qr" style="min-height:32px;padding:2px 10px">📷 ${bi("باركود الانضمام", "Join QR")}</button></p><div id="sc-qrbox" hidden style="width:220px;background:#fff;border-radius:10px;padding:6px">${X.qr(joinUrl, 4)}</div>` : ""}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="/exam/my-section.html#c=${esc(cid)}">📢 ${bi("صفحة الشعبة ولوحة الإعلانات", "Section page and notice board")}</a><a class="btn" href="/exam/live.html?start=1&cls=${esc(cid)}">🔴 ${bi("بدء محاضرة مباشرة", "Start a live lecture")}</a><a class="btn ghost" href="/exam/attendance.html#class=${esc(cid)}">🗓️ ${bi("سجل الحضور", "Attendance register")}</a><a class="btn ghost" href="/exam/teacher.html">${bi("لوحة الأستاذ", "Teacher dashboard")}</a></div>
    </div>
    ${S.pend.length ? `<div class="sec-w" style="margin-top:10px"><b>⏳ ${bi(`طلبات انضمام تنتظر قرارك (${S.pend.length})`, `Join requests waiting (${S.pend.length})`)}</b>${S.pend.map(m => `<div style="margin:4px 0">${esc(m.name || m.email)} <span dir="ltr" class="muted">${esc(m.email || "")}</span> <button class="btn" type="button" data-acc="${esc(m.id)}" style="min-height:30px;padding:2px 10px">${bi("قبول", "Accept")}</button> <button class="btn ghost" type="button" data-rej="${esc(m.id)}" style="min-height:30px;padding:2px 10px">${bi("رفض", "Refuse")}</button></div>`).join("")}</div>` : ""}
    <div class="kpis">
      <div class="kpi"><b>${attPct == null ? "—" : attPct + "%"}</b>${bi("نسبة الحضور", "Attendance")}</div>
      <div class="kpi"><b>${mAvg == null ? "—" : mAvg + "%"}</b>${bi("معدل الدرجات", "Average mark")}</div>
      <div class="kpi"><b>${lateRep}</b>${bi("طلبة متأخرون بالتقارير", "Students behind on reports")}</div>
      <div class="kpi"><b>${hrs}</b>${bi("متوسط ساعات المختبرات الافتراضية", "Avg. virtual-lab hours")}</div>
    </div>
    ${(() => { const d = PLACED.filter(x => x.cid === cid); return d.length ? `<p class="sec-w">✅ ${bi(`أُضيف إلى الشعبة تلقائياً حسب ملفاتهم: ${esc(d.map(x => x.name).join("، "))}`, `Added from their profiles: ${esc(d.map(x => x.name).join(", "))}`)}</p>` : ""; })()}
    ${(() => { const o = off(S); return o.length ? `<p class="sec-w">⚠️ ${bi(`في ملفاتهم شعبة أو دراسة مختلفة أو ناقصة (${o.length})`, `Profile differs or is incomplete (${o.length})`)}: ${o.map(m => `<a href="/exam/me.html#u=${esc(m.id)}">${esc(S.nm(m))}</a>`).join("، ")} · <a href="/exam/section.html">${bi("كشف توزيع الطلبة", "Students and their sections")}</a></p>` : ""; })()}
    ${many.length ? `<p class="sec-w">⚠️ ${bi("غياب 3 مرات أو أكثر", "Absent 3 times or more")}: ${many.map(m => esc(S.nm(m)) + ` (${attOf(S, m).abs})`).join("، ")}</p>` : ""}
    <div class="tabs" role="group">${[["stu", "الطلبة", "Students"], ["grp", "مجاميع المختبر", "Lab groups"], ["sch", "جدول المحاضرات", "Lecture timetable"], ["att", "الحضور", "Attendance"], ["exp", "التجارب والتقارير", "Experiments & reports"], ["mk", "الدرجات", "Marks"], ["hw", "الواجبات", "Assignments"], ["svy", "استبيان المادة", "Course survey"], ["flw", "متابعة الطلبة", "Students to follow"], ["cht", "محادثة الشعبة ومزاياها", "Section chat and tools"]].map(([k, a, e]) => `<button type="button" class="btn ${S.tab === k ? "" : "ghost"}" data-tab="${k}" aria-current="${S.tab === k}">${bi(a, e)}</button>`).join("")}</div>
    <div id="sc-body"></div><p id="sc-msg" class="muted" role="status"></p>`);
  const qb = $("sc-qr"); if (qb) qb.onclick = () => { $("sc-qrbox").hidden = !$("sc-qrbox").hidden; };
  root.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { if (S.sched && S.sched.dirty() && !confirm(tx("لديك تعديلات غير محفوظة في الجدول. هل تريد تركها؟", "Unsaved timetable changes. Leave them?"))) return; S.tab = b.dataset.tab; draw(S); });
  if (S.sched) { S.sched.off(); S.sched = null; }
  root.querySelectorAll("[data-acc]").forEach(b => b.onclick = () => accept(S, b.dataset.acc, true));
  root.querySelectorAll("[data-rej]").forEach(b => b.onclick = () => accept(S, b.dataset.rej, false));
  ({stu: tabStudents, grp: tabGroups, sch: tabSched, att: tabAtt, exp: tabExp, mk: tabMarks, hw: (S, el) => SECWORK.tasks(S, el, workH(S)), svy: (S, el) => SECWORK.survey(S, el, workH(S)), flw: tabFollow, cht: tabChat})[S.tab](S, $("sc-body"));
}
const workH = S => ({db, FV, cid, say, fail, name: S.nm, label: label(S.C)});
const say = (a, e, bad) => { const m = $("sc-msg"); if (m) { m.textContent = tx(a, e); m.style.color = bad ? "#d9692e" : ""; } };
const fail = e => say("لم يُحفظ: " + (e.code || e), "Not saved: " + (e.code || e), true);

async function accept(S, mid, yes) {
  const m = S.pend.find(x => x.id === mid); if (!m) return;
  try { await db.collection("classes").doc(cid).collection("members").doc(mid).update({status: yes ? "approved" : "rejected"});
    if (yes && m.email) await db.collection("approved").doc(low(m.email)).set({name: m.name || "", email: low(m.email), stage: S.C.stage || "", ay: X.acadYear(), by: low(S.u.email), via: "class", classId: cid, memberUid: mid, at: FV.serverTimestamp()}).then(() => X.roleCard && X.roleCard(db, low(m.email), "stu")).catch(() => {});
    board(S.C, S.u, S.owner); } catch (e) { fail(e); }
}

// 2 · the students
function tabStudents(S, el) {
  const G = groups(S);
  el.innerHTML = `<div class="tw"><table><thead><tr><th>#</th><th>${bi("الطالب", "Student")}</th><th>${bi("المجموعة", "Group")}</th><th>${bi("الحضور", "Attendance")}</th><th>${bi("معدل الدرجات", "Avg. mark")}</th><th>${bi("ساعات المختبرات", "Lab hours")}</th><th>${bi("الوقت الإضافي في الامتحان", "Extra exam time")}</th><th></th></tr></thead><tbody>
    ${S.ok.map((m, i) => { const a = attOf(S, m), k = marksOf(S, m), xt = (S.extra || {})[m.id] || 0; return `<tr><td>${i + 1}</td><td>${lvName(S, m)}${m.asst ? ` <small style="background:#c58a00;color:#fff;border-radius:999px;padding:0 7px">🎖️ ${bi("طالب مساعد", "Assistant")}</small>` : ""}${m.auto ? ` <small class="muted">${bi("(انضم تلقائياً)", "(auto-joined)")}</small>` : ""}</td>
      <td>${G[m.id] ? bi("لوحة " + G[m.id], "Board " + G[m.id]) : "—"}</td><td>${a.pct == null ? "—" : `${a.pct}% <small class="muted">(${a.pres}/${a.n})</small>`}${a.abs >= 3 ? " ⚠️" : ""}</td>
      <td>${k.avg == null ? "—" : k.avg + "%"}</td><td>${(labMin(S, m) / 60).toFixed(1)}</td><td><select data-xt="${esc(m.id)}" aria-label="${esc(tx("الوقت الإضافي في الامتحان", "Extra exam time") + ": " + S.nm(m))}" style="min-width:110px">${[0, 10, 25, 50, 100].map(p => `<option value="${p}"${p === xt ? " selected" : ""}>${p ? p + "%" : tx("بلا إضافة", "None")}</option>`).join("")}</select></td><td><a class="btn ghost" style="min-height:30px;padding:2px 10px" href="/exam/me.html#u=${esc(m.id)}">${bi("الملف", "Profile")}</a> <button class="btn ghost" type="button" data-merit="${esc(m.id)}" style="min-height:30px;padding:2px 10px">⭐ ${bi("نقاط التقييم والترقية", "Points and promotion")}</button></td></tr>`; }).join("") || `<tr><td colspan="8" class="muted">${bi("لا يوجد طلبة مقبولون بعد.", "No accepted students yet.")}</td></tr>`}
    </tbody></table></div>
    <p class="muted">⏱️ ${bi("الوقت الإضافي نسبة من وقت الامتحان، يُضاف تلقائياً إلى الطالب عند دخوله أي امتحان أونلاين لهذه الشعبة ما دامت شاشة مراقبة الامتحان مفتوحة عندك. لا يراه زملاؤه.", "Extra time is a share of the exam's time, added by itself when the student joins an online exam of this section while your exam screen is open. Classmates do not see it.")}</p>
    <p><button class="btn ghost" type="button" id="sc-csv1">⬇️ ${bi("تصدير قائمة الطلبة (Excel)", "Export the list (Excel)")}</button></p>`;
  el.querySelectorAll("[data-xt]").forEach(s => s.onchange = async () => { const old = {...(S.extra || {})}, m = {...old}; if (+s.value) m[s.dataset.xt] = +s.value; else delete m[s.dataset.xt]; s.disabled = true;
    try { await db.collection("classes").doc(cid).collection("meta").doc("extra").set({m, at: FV.serverTimestamp()}); S.extra = m; say("حُفظ الوقت الإضافي.", "Extra time saved."); } catch (e) { s.value = String(old[s.dataset.xt] || 0); fail(e); } s.disabled = false; });
  el.querySelectorAll("[data-merit]").forEach(b => b.onclick = () => { const m = S.ok.find(x => x.id === b.dataset.merit); MHKMerit.open({email: m.email || (S.P[m.id] || {}).email, uid: m.id, name: S.nm(m), cls: label(S.C), by: low(S.C.ownerEmail) === low(S.u.email) ? tname(S.C) : ""}); });
  $("sc-csv1").onclick = () => X.csv([[tx("الاسم", "Name"), tx("البريد", "Email"), tx("المجموعة", "Group"), tx("نسبة الحضور", "Attendance %"), tx("الغياب", "Absences"), tx("معدل الدرجات", "Avg. mark %"), tx("ساعات المختبرات", "Lab hours")],
    ...S.ok.map(m => { const a = attOf(S, m), k = marksOf(S, m); return [S.nm(m), m.email || "", G[m.id] || "", a.pct ?? "", a.abs, k.avg ?? "", (labMin(S, m) / 60).toFixed(1)]; })], `section-${(S.C.code || cid)}-students.csv`);
}

// 3 · lab groups: students spread over the boards (by hand or at once), saved on the class with the names-only roster
function tabGroups(S, el) {
  const G = {...groups(S)}, nb = S.Mr.boards || 10;
  const draw2 = () => {
    const by = {}; S.ok.forEach(m => { const g = G[m.id] || 0; (by[g] = by[g] || []).push(m); });
    el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:end">
        <label>${bi("عدد لوحات المختبر", "Lab boards")} <input type="number" id="sg-nb" min="1" max="30" value="${nb}" style="width:80px"></label>
        <label>${bi("طريقة التوزيع", "How")} <select id="sg-how"><option value="abc">${bi("حسب الاسم", "By name")}</option><option value="rnd">${bi("عشوائي", "Random")}</option></select></label>
        <button class="btn" type="button" id="sg-auto">${bi("وزّع تلقائياً", "Spread at once")}</button>
        <button class="btn" type="button" id="sg-save">💾 ${bi("حفظ المجاميع", "Save groups")}</button></div>
      <p class="muted">${bi("يرى كل طالب في صفحته رقم لوحته وأسماء زملائه في المجموعة والشعبة فقط، دون أي بيانات أخرى.", "Each student sees on My page their board number and the names of their group and section, nothing else.")}</p>
      <div class="grp">${Object.keys(by).sort((a, b) => a - b).map(g => card(`<h3 style="margin:0 0 6px">${+g ? bi("لوحة " + g, "Board " + g) : bi("غير موزّعين", "Not placed")} <small class="muted">(${by[g].length})</small></h3>${by[g].map(m => `<div style="display:flex;gap:6px;align-items:center;margin:3px 0"><span style="flex:1">${lvName(S, m)}</span><select data-g="${esc(m.id)}">${[0, ...Array.from({length: +($("sg-nb") || {}).value || nb}, (_, i) => i + 1)].map(i => `<option value="${i}"${(G[m.id] || 0) === i ? " selected" : ""}>${i || "—"}</option>`).join("")}</select></div>`).join("")}`)).join("")}</div>`;
    el.querySelectorAll("[data-g]").forEach(s => s.onchange = () => { G[s.dataset.g] = +s.value; if (!G[s.dataset.g]) delete G[s.dataset.g]; draw2(); });
    $("sg-auto").onclick = () => { const n = Math.max(1, +$("sg-nb").value || nb), L = S.ok.slice(); if ($("sg-how").value === "rnd") L.sort(() => Math.random() - .5);
      L.forEach((m, i) => { G[m.id] = (i % n) + 1; }); draw2(); };
    $("sg-save").onclick = async () => { const n = Math.max(1, Math.min(30, +$("sg-nb").value || nb));
      try { await saveMeta(S, {labGroups: G, boards: n, roster: rosterOf(S, G)}); say("حُفظت المجاميع، ويراها الطلبة في صفحاتهم.", "Groups saved; students see them on their pages."); }
      catch (e) { fail(e); } };
  };
  draw2();
}
const rosterOf = (S, G) => S.ok.map(m => ({u: m.id, n: String(S.nm(m)).slice(0, 80), g: (G || groups(S))[m.id] || 0, lv: Math.min(+((S.P[m.id] || {}).lv || 0), 5)}));
async function syncRoster(S) {
  const r = rosterOf(S);
  if (JSON.stringify(r) !== JSON.stringify(S.Mr.roster || []) || S.oldOnClass) await saveMeta(S, {roster: r});
}
// the roster document; copies an earlier page kept on the class doc (open to every approved student) are removed
async function saveMeta(S, part) {
  const next = {roster: S.Mr.roster || [], labGroups: S.Mr.labGroups || {}, boards: +S.Mr.boards || 10, ...part};
  await db.collection("classes").doc(cid).collection("meta").doc("roster").set({...next, at: FV.serverTimestamp()});
  S.Mr = next;
  if (S.oldOnClass) { await db.collection("classes").doc(cid).update({roster: FV.delete(), labGroups: FV.delete(), rosterAt: FV.delete()}).catch(() => {}); S.oldOnClass = false; }
}

// 4 · attendance: every lecture a column; the teacher corrects a student's state in a closed lecture
function tabAtt(S, el) {
  const D = dated(S.C), plan = D.length ? `<details${S.L.length ? "" : " open"}><summary style="cursor:pointer;font-weight:700">🗓️ ${bi(`تواريخ المحاضرات في الجدول (${D.length})`, `Lecture dates in the timetable (${D.length})`)}</summary><div class="tw"><table><thead><tr><th>#</th><th>${bi("المحاضرة", "Lecture")}</th><th>${bi("التاريخ", "Date")}</th><th>${bi("القاعة", "Hall")}</th><th>${bi("سجل الحضور", "Register")}</th></tr></thead><tbody>${D.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.t || tx("محاضرة ", "Lecture ") + r.n)}</td><td>${esc(r.d)}</td><td>${esc(r.room || "—")}</td><td>${S.L.some(l => l.date === r.d) ? bi("✅ مسجّلة", "✅ Recorded") : `<a class="btn ghost" style="min-height:30px;padding:2px 10px" href="/exam/attendance.html#class=${esc(cid)}&d=${esc(r.d)}">${bi("فتح السجل", "Open the register")}</a>`}</td></tr>`).join("")}</tbody></table></div></details>` : `<p class="sec-w">🗓️ ${bi("لم تُحدَّد تواريخ المحاضرات بعد. أدخلها من «جدول المحاضرات».", "No lecture dates yet. Enter them under Lecture timetable.")}</p>`;
  if (!S.L.length) { el.innerHTML = plan + `<p class="muted">${bi("لا توجد محاضرات مسجّلة بعد. أنشئها من «سجل الحضور».", "No lectures yet. Create them in the attendance register.")} <a href="/exam/attendance.html#class=${esc(cid)}">${bi("فتح سجل الحضور", "Open the register")}</a></p>`; return; }
  const opt = (v, cur) => `<option value="${v}"${cur === v ? " selected" : ""}>${ST[v][2]} ${tx(ST[v][0], ST[v][1])}</option>`;
  el.innerHTML = plan + `<div class="tw"><table><thead><tr><th>${bi("الطالب", "Student")}</th>${S.L.map(l => `<th title="${esc((l.exps || []).map(expName).join("، "))}">${esc(l.date)}<br><small class="muted">${l.status === "open" ? bi("مفتوحة", "open") : l.status === "plan" ? bi("قادمة", "coming") : ""}</small></th>`).join("")}<th>%</th></tr></thead><tbody>
    ${S.ok.map(m => { const a = attOf(S, m); return `<tr><td>${lvName(S, m)}</td>${S.L.map(l => { const s = stOf(l, m.id, m);
      return `<td>${l.status === "plan" ? "—" : s === "-" ? `<small class="muted">${bi("انضم بعدها", "joined later")}</small>` : `<select data-at="${esc(l.id)}|${esc(m.id)}">${s === "" ? `<option value="" selected>○</option>` : ""}${["p", "l", "x", "a"].map(v => opt(v, s)).join("")}</select>`}</td>`; }).join("")}<td>${a.pct == null ? "—" : a.pct + "%"}${a.abs >= 3 ? " ⚠️" : ""}</td></tr>`; }).join("")}
    </tbody></table></div>
    <p><button class="btn ghost" type="button" id="sc-csv2">⬇️ ${bi("تصدير الحضور (Excel)", "Export attendance (Excel)")}</button></p>`;
  el.querySelectorAll("[data-at]").forEach(s => s.onchange = async () => { const [lid, mid] = s.dataset.at.split("|"), m = S.ok.find(x => x.id === mid), l = S.L.find(x => x.id === lid), ref = db.collection("classes").doc(cid).collection("lectures").doc(lid).collection("in").doc(mid);
    try { if (s.value === "a") { await ref.delete(); delete l.in[mid]; }
      else { const rec = {uid: mid, email: low(m.email), name: String(S.nm(m)).slice(0, 80), at: (l.in[mid] && l.in[mid].at) || FV.serverTimestamp(), by: "t", st: s.value}; await ref.set(rec, {merge: true}); l.in[mid] = {...l.in[mid], ...rec}; }
      say("حُفظت حالة الحضور.", "Attendance saved."); } catch (e) { fail(e); } });
  $("sc-csv2").onclick = () => X.csv([[tx("الطالب", "Student"), ...S.L.map(l => l.date), "%"], ...S.ok.map(m => [S.nm(m), ...S.L.map(l => { const s = stOf(l, m.id, m); return s && ST[s] ? tx(ST[s][0], ST[s][1]) : s === "-" ? "—" : ""; }), attOf(S, m).pct ?? ""])], `section-${S.C.code || cid}-attendance.csv`);
}

// 5 · experiments and reports: per experiment, who worked it in the simulator, their time, the preparation, and the report
function tabExp(S, el) {
  const E = expsOf(S);
  if (!E.length) { el.innerHTML = `<p class="muted">${bi("لم تُسجَّل تجارب في المحاضرات بعد. أضف التجارب عند إنشاء المحاضرة في «سجل الحضور».", "No experiments in the lectures yet. Add them when you create a lecture in the attendance register.")}</p>`; return; }
  const k0 = S.expSel && E.some(e => expKey(e) === S.expSel) ? S.expSel : expKey(E[0]), e = E.find(x => expKey(x) === k0);
  el.innerHTML = `<label>${bi("التجربة", "Experiment")} <select id="se-pick">${E.map(x => `<option value="${esc(expKey(x))}"${expKey(x) === k0 ? " selected" : ""}>${esc(expName(x))} · ${esc(x.on.map(l => l.date).join("، "))}</option>`).join("")}</select></label>
    <label style="margin-inline-start:10px">${bi("الدرجة الكلية للتقرير", "Report out of")} <input type="number" id="se-w" min="1" max="100" value="${S.repW || 10}" style="width:70px"></label>
    <div class="tw" style="margin-top:8px"><table><thead><tr><th>${bi("الطالب", "Student")}</th><th>${bi("الحضور", "Attended")}</th><th>${bi("المهمة التحضيرية", "Preparation")}</th><th>${bi("وقته على المحاكي", "Simulator time")}</th><th>${bi("التقرير", "Report")}</th><th>${bi("الدرجة", "Mark")}</th></tr></thead><tbody>
    ${S.ok.map(m => { const r = (S.R[m.id] || {})[k0] || {}, att = e.on.map(l => stOf(l, m.id, m)).find(s => s === "p" || s === "l" || s === "x"), t = expTime(S, m, e);
      return `<tr><td>${lvName(S, m)}</td><td>${att ? ST[att][2] : "❌"}</td><td>${SIMKEY[e.lab] ? prepCell(S, m, e) : "—"}</td><td>${SIMKEY[e.lab] ? (t ? t + tx(" د", " min") : "—") : "—"}</td>
        <td><select data-rs="${esc(m.id)}">${Object.entries(RS).map(([v, n]) => `<option value="${v}"${(r.s || "") === v ? " selected" : ""}>${tx(n[0], n[1])}</option>`).join("")}</select></td>
        <td><input type="number" data-rm="${esc(m.id)}" min="0" step="0.5" style="width:70px" value="${r.m ?? ""}"> <small class="muted">/ ${r.w || S.repW || 10}</small></td></tr>`; }).join("")}
    </tbody></table></div>
    <p class="muted">${bi("حين تكتب الدرجة يصير التقرير «مُقيَّماً» وتدخل الدرجة في كشف الدرجات، ويراها الطالب في صفحته.", "Typing a mark makes the report Graded; it joins the mark sheet and the student sees it on My page.")}</p>`;
  $("se-pick").onchange = () => { S.expSel = $("se-pick").value; tabExp(S, el); };
  $("se-w").onchange = () => { S.repW = Math.max(1, +$("se-w").value || 10); };
  const save = async (mid, patch) => { const cur = {...((S.R[mid] || {})[k0] || {}), ...patch};
    try { await db.collection("classes").doc(cid).collection("reports").doc(mid).set({exps: {[k0]: cur}, at: FV.serverTimestamp()}, {merge: true});
      (S.R[mid] = S.R[mid] || {})[k0] = cur; say("حُفظ.", "Saved."); } catch (e2) { fail(e2); } };
  el.querySelectorAll("[data-rs]").forEach(s => s.onchange = () => save(s.dataset.rs, {s: s.value}));
  el.querySelectorAll("[data-rm]").forEach(i => i.onchange = () => { const w = S.repW || 10, v = i.value === "" ? null : Math.max(0, Math.min(w, +i.value));
    save(i.dataset.rm, v == null ? {m: null} : {m: v, w, s: "g"}).then(() => tabExp(S, el)); });
}

// the final mark of the course, sent to the department's coordinator (depts/{did}/marks/{class}): out of 100, open to change until
// the coordinator releases the results
async function finalMarks(S, el) {
  if (!window.CRD || low(S.C.ownerEmail) !== low(S.u.email)) return; const {did} = await CRD.mine(db, S.u); if (!did || S.tab !== "mk") return;
  const ref = db.collection("depts").doc(did).collection("marks").doc(cid), old = await ref.get().then(d => d.data()).catch(() => null), lock = old && old.st === "lock", R = (old && old.rows) || {}, box = document.createElement("div"); if (S.tab !== "mk") return;
  box.innerHTML = card(`<details><summary style="cursor:pointer;font-weight:700">🎓 ${bi("نهاية الفصل فقط: إرسال الدرجة النهائية للمقرر الدراسي إلى مقرر القسم", "End of term only: send the course's final marks to the department's coordinator")}</summary><p class="muted">${lock ? "🔒 " + bi("اعتمد المقرر هذه الدرجات وأُعلنت النتائج، فلا تُعدَّل. للتصحيح راجع المقرر.", "The results are released, so these are closed. See the coordinator for a correction.") : bi("اكتب درجة كل طالب من 100. تستطيع التعديل وإعادة الإرسال حتى تُعلن النتائج. لا يراها الطلبة قبل الإعلان.", "Out of 100. You can change and send again until the results are released; students do not see them before.")}${old && old.at ? ` · ${bi("آخر إرسال:", "Last sent:")} ${new Date(ms(old.at)).toLocaleString(ar() ? "ar-IQ" : "en-GB", {dateStyle: "short", timeStyle: "short"})}` : ""}</p>
    <div class="tw"><table><thead><tr><th>#</th><th>${bi("الطالب", "Student")}</th><th>${bi("معدل الاختبارات أعلاه", "Average of the tests above")}</th><th>${bi("درجة المقرر النهائية من 100", "Course mark out of 100")}</th></tr></thead><tbody>${S.ok.map((m, i) => { const a = marksOf(S, m).avg; return `<tr><td>${i + 1}</td><td>${lvName(S, m)}</td><td>${a == null ? "—" : a + "%"}</td><td><input type="number" min="0" max="100" step="0.5" data-fm="${esc(m.id)}" value="${(R[m.id] || {}).m ?? ""}" style="width:90px"${lock ? " disabled" : ""}></td></tr>`; }).join("")}</tbody></table></div>
    ${lock ? "" : `<p><button class="btn ghost" type="button" id="fm-av">🧮 ${bi("تعبئة الخانات الفارغة من المعدل", "Fill empty cells from the average")}</button> <button class="btn" type="button" id="fm-ok">📤 ${bi("إرسال إلى مقرر القسم", "Send to the coordinator")}</button></p>`}</details>`); el.appendChild(box);
  const av = box.querySelector("#fm-av"); if (av) av.onclick = () => S.ok.forEach(m => { const i = box.querySelector(`[data-fm="${CSS.escape(m.id)}"]`), a = marksOf(S, m).avg; if (i.value === "" && a != null) i.value = a; });
  const b = box.querySelector("#fm-ok"); if (b) b.onclick = async () => { const rows = {}; let none = 0, bad = 0; S.ok.forEach(m => { const v = box.querySelector(`[data-fm="${CSS.escape(m.id)}"]`).value, n = v === "" ? null : +v; if (n === null) none++; else if (!(n >= 0 && n <= 100)) bad++; rows[m.id] = {n: String(S.nm(m)).slice(0, 80), e: low(m.email || (S.P[m.id] || {}).email), m: n}; });
    if (bad) return say("الدرجة بين 0 و100.", "Marks go from 0 to 100.", true); if (none && !confirm(tx(`${none} طالباً بلا درجة. الإرسال مع ذلك؟`, `${none} without a mark. Send anyway?`))) return; b.disabled = true;
    try { await ref.set({subject: S.C.subjectName || S.C.name || "", teacher: tname(S.C), te: low(S.u.email), stage: S.C.stage || "", section: S.C.section || "", shift: S.C.shift || "", ay: X.acadYear(), rows, st: "sent", at: FV.serverTimestamp()}); say("أُرسلت الدرجات إلى مقرر القسم.", "Sent to the coordinator."); } catch (e) { fail(e); } b.disabled = false; };
}
// 6 · marks: every test a column with its kind, title and date (exam/secmarks.js), then the course's final mark for the coordinator
function tabMarks(S, el) {
  const sheet = document.createElement("div"), fin = document.createElement("div"); el.append(sheet, fin);
  SECMARKS.mount(S, sheet, {db, FV, cid, say, fail, marksOf, name: S.nm, nameHTML: lvName, redraw: () => draw(S)}).then(() => S.tab === "mk" && fin.isConnected && finalMarks(S, fin)).catch(e => fail(e));
}

/* 6b · who needs a word from the teacher. Plain rules with their reasons, no hidden score, and nothing is told to the student or anyone else:
   absences, average, reports not handed in, a steep fall between the last two tests, and never having opened the virtual labs. */
const FOLLOW = "mhk-follow:", limits = () => { try { return {abs: 3, avg: 50, rep: 2, fall: 25, ...JSON.parse(localStorage.getItem(FOLLOW) || "{}")}; } catch (e) { return {abs: 3, avg: 50, rep: 2, fall: 25}; } };
function followOf(S, m, T) { const a = attOf(S, m), k = marksOf(S, m), E = expsOf(S).filter(e => e.on.some(l => l.status === "closed" && !(ms(m.at) > ms(l.closedAt)))), miss = E.filter(e => !(S.R[m.id] || {})[expKey(e)]).length, w = [], L = k.all.filter(x => x.w && x.d).sort((x, y) => String(x.d).localeCompare(String(y.d))).slice(-2), f = L.length === 2 ? Math.round((L[0].mark / L[0].w - L[1].mark / L[1].w) * 100) : 0;
  if (a.abs >= T.abs) w.push(["abs", `غاب ${a.abs} من ${a.n} محاضرات`, `Absent ${a.abs} of ${a.n} lectures`]); if (k.avg != null && k.avg < T.avg) w.push(["avg", `معدله ${k.avg}%`, `Average ${k.avg}%`]); if (miss >= T.rep) w.push(["rep", `لم يسلّم ${miss} من التقارير`, `${miss} reports not handed in`]);
  if (f >= T.fall) w.push(["fall", `هبطت درجته ${f}% في آخر اختبار`, `Fell ${f}% in the last test`]); if (w.length && !labMin(S, m)) w.push(["lab", "لم يستعمل المختبرات الافتراضية", "Has not used the virtual labs"]); return w; }
async function tabFollow(S, el) { const T = limits(), R = S.ok.map(m => ({m, w: followOf(S, m, T)})).filter(r => r.w.length).sort((a, b) => b.w.length - a.w.length), any = S.L.length || S.ok.some(m => marksOf(S, m).all.length);
  el.innerHTML = `<p>${bi("طلبة قد يحتاجون كلمة منك، مع السبب. لا يصل إلى الطالب أي شيء من هذه القائمة ولا يراها غيرك، والقرار لك: قد يكون للغياب عذر لا يعرفه الموقع.", "Students who may need a word from you, with the reason. Nothing here reaches the student or anyone else; there may be a reason the site does not know.")}</p>
    <details><summary style="cursor:pointer;font-weight:700">⚙️ ${bi("حدود التنبيه", "Limits")}</summary><div class="row" style="gap:10px;flex-wrap:wrap;margin-top:6px">${[["abs", "عدد الغيابات", "Absences"], ["avg", "المعدل أقل من %", "Average under %"], ["rep", "تقارير غير مسلّمة", "Missing reports"], ["fall", "هبوط الدرجة %", "Fall in marks %"]].map(([k, a, e]) => `<label>${bi(a, e)}<input type="number" min="1" max="100" data-lim="${k}" value="${T[k]}" style="width:90px"></label>`).join("")}</div></details>
    ${R.length ? `<div class="tw"><table><thead><tr><th>#</th><th>${bi("الطالب", "Student")}</th><th>${bi("عدد الأسباب", "Reasons")}</th><th>${bi("السبب", "Why")}</th><th>${bi("المعدل", "Average")}</th><th>${bi("الحضور", "Attendance")}</th><th></th></tr></thead><tbody>${R.map((r, i) => { const a = attOf(S, r.m), k = marksOf(S, r.m); return `<tr><td>${i + 1}</td><td>${lvName(S, r.m)}</td><td>${r.w.length}</td><td>${r.w.map(x => bi(esc(x[1]), esc(x[2]))).join("<br>")}</td><td>${k.avg == null ? "—" : k.avg + "%"}</td><td>${a.pct == null ? "—" : a.pct + "%"}</td><td><a class="btn ghost" style="min-height:30px;padding:2px 10px" href="/account.html?id=${esc(r.m.id)}">💬 ${bi("مراسلته", "Message")}</a></td></tr>`; }).join("")}</tbody></table></div>` : `<p>${any ? "🟢 " + bi("لا أحد تجاوز حدود التنبيه.", "Nobody is over the limits.") : bi("تظهر القائمة بعد تسجيل الحضور أو إدخال الدرجات.", "The list appears once there is attendance or marks.")}</p>`}`;
  el.querySelectorAll("[data-lim]").forEach(i => { i.onchange = () => { const v = {...limits(), [i.dataset.lim]: Math.max(1, +i.value || 1)}; try { localStorage.setItem(FOLLOW, JSON.stringify(v)); } catch (e) {} draw(S); }; }); }

// 7 · the lecture timetable: the same one the work groups have (assets/schedule.js), kept on the class document (sched: {c1, c2})
const rowsIn = C => ["c1", "c2"].flatMap(k => (((C.sched || {})[k] || {}).rows || []).map((r, i) => ({...r, n: i + 1, k}))), dated = C => rowsIn(C).filter(r => r.d).sort((a, b) => (a.d + a.s < b.d + b.s ? -1 : 1));
const off = S => S.ok.filter(m => { const p = S.P[m.id]; if (!p || !p.role || p.role !== "stu") return false; const r = SECDIST.read(p), c = S.C, d = (k, v) => SECDIST[k](v) && SECDIST[k](v) !== r[k]; return d("stage", c.stage) || d("section", c.section) || d("shift", c.shift); });
const dayName = d => new Date(d + "T12:00:00Z").toLocaleDateString(ar() ? "ar-IQ" : "en-GB", {weekday: "long", day: "numeric", month: "long", timeZone: "UTC"});
function nextLec(C) { const now = new Date(Date.now() + 108e5).toISOString().slice(0, 10), r = dated(C).find(x => x.d >= now); return r ? `<p style="margin:4px 0">🔔 ${bi("المحاضرة القادمة", "Next lecture")}: <b>${esc(r.t || tx("محاضرة ", "Lecture ") + r.n)}</b> · ${esc(dayName(r.d))}${r.s ? ` · <bdi dir="ltr">${esc(r.s)}${r.e ? "–" + esc(r.e) : ""}</bdi>` : ""}${r.room ? " · 🏛️ " + esc(r.room) : ""}</p>` : ""; }
async function tabSched(S, el) {
  el.innerHTML = `<div class="tg"></div>`; const su = await X.siteUser.catch(() => null); if (S.tab !== "sch" || !el.isConnected) return;
  if (!su) { el.innerHTML = `<p class="msg err">${bi("سجّل الدخول في البوابة بالحساب نفسه لفتح الجدول.", "Sign in to the portal with the same account to open the timetable.")} <a href="/login.html">${bi("دخول", "Sign in")}</a></p>`; return; }
  const subs = {}, cref = db.collection("classes").doc(cid), docOf = k => ({exists: !!(S.C.sched || {})[k], data: () => (S.C.sched || {})[k]});
  const store = {collection: n => n === "halls" ? site().collection("halls") : n === "schedPub" ? (S.C.gid ? site().collection("schedPub") : {doc: () => ({onSnapshot: f => { setTimeout(() => f({exists: false})); return () => {}; }})})
    : {doc: () => ({collection: () => ({doc: k => ({onSnapshot: f => { subs[k] = f; setTimeout(() => f(docOf(k))); return () => { delete subs[k]; }; }, set: async w => { const v = {rows: w.rows, at: FV.serverTimestamp()}; await cref.update({["sched." + k]: v}); S.C.sched = {...(S.C.sched || {}), [k]: {rows: w.rows}}; if (subs[k]) subs[k](docOf(k)); }})})})}, batch: () => { const J = []; return {set: (r, v) => J.push([r, v]), commit: async () => { for (const [r, v] of J) await r.set(v); }}; }};
  S.sched = MHKSched.mount(el.firstChild, {db: store, FV, gid: S.C.gid || cid, uid: su.uid, name: tname(S.C), title: label(S.C), teacher: tname(S.C), dev: S.owner, mine: low(S.C.ownerEmail) === low(S.u.email), edit: true, sec: true, noqr: !S.C.gid || !window.MHKScan});
}

// 8 · the section's own work group: chat, files, who is online, simulators and group exams. Opened once; every student of the section is
// added to it, and those who join the section later are added when the teacher opens this tab
async function tabChat(S, el) {
  const su = await X.siteUser.catch(() => null); if (S.tab !== "cht") return; const sd = site(), C = S.C, mails = S.ok.map(m => low(m.email || (S.P[m.id] || {}).email)).filter(Boolean);
  const invite = async (g, code) => { const been = new Set(C.ginv || []), L = S.ok.filter(m => !been.has(m.id) && low(m.email || (S.P[m.id] || {}).email)); for (const m of L) { await sd.collection("invites").doc(low(m.email || S.P[m.id].email)).collection("g").doc(g).set({name: glabel, code, byName: tname(C).slice(0, 60), at: FV.serverTimestamp(), add: true}); } if (L.length) { const ids = L.map(m => m.id); await db.collection("classes").doc(cid).update({ginv: FV.arrayUnion(...ids)}); C.ginv = [...been, ...ids]; } return L.length; };
  const glabel = [C.stage && "المرحلة " + C.stage, C.section && "شعبة " + C.section, C.shift, C.subjectName || C.name].filter(Boolean).join(" · ").slice(0, 60), mine = low(C.ownerEmail) === low(S.u.email);
  if (!su) { el.innerHTML = `<p class="msg err">${bi("سجّل الدخول في البوابة بالحساب نفسه.", "Sign in to the portal with the same account.")}</p>`; return; }
  const got = C.gid ? await sd.collection("groups").doc(C.gid).get().then(d => (d.exists ? d.data() : null)).catch(() => undefined) : null; if (S.tab !== "cht") return;
  if (C.gid && got) { let n = 0; if (got.by === su.uid) try { n = await invite(C.gid, got.code); } catch (e) { fail(e); }
    el.innerHTML = `<p>${bi("لهذه الشعبة كل مزايا مجاميع العمل: محادثة وملفات وصور، ومن هو متصل الآن، والمحاكيات، وامتحانات المجموعة.", "This section has everything the work groups have: chat, files and pictures, who is online, simulators and group exams.")}</p>${n ? `<p class="sec-w">✅ ${bi(`أُضيف ${n} من طلبة الشعبة إلى المحادثة.`, `${n} students of the section added.`)}</p>` : ""}<p><a class="btn" href="/team/?open=${encodeURIComponent(C.gid)}">💬 ${bi("فتح محادثة الشعبة ومزاياها", "Open the section's chat and tools")}</a></p>`; return; }
  if (!mine) { el.innerHTML = `<p class="muted">${bi("يفتح أستاذ الشعبة محادثتها.", "The section's teacher opens its chat.")}</p>`; return; }
  el.innerHTML = `<p>${bi("افتح للشعبة محادثة بكل مزايا مجاميع العمل: ملفات وصور، ومن هو متصل الآن، والمحاكيات، وامتحانات المجموعة. يُضاف إليها طلبة الشعبة تلقائياً.", "Open a chat for the section with everything the work groups have. The section's students are added by themselves.")}</p><p><button class="btn" type="button" id="sg-mk">💬 ${bi(`فتح محادثة الشعبة وإضافة ${mails.length} طالباً`, `Open the chat and add ${mails.length} students`)}</button></p>`;
  $("sg-mk").onclick = async e => { const b = e.currentTarget; b.disabled = true; const r = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => "abcdefghjkmnpqrstuvwxyz23456789"[v % 31]).join(""), id = r(16), code = r(10), nm = tname(C).slice(0, 60);
    try { const w = sd.batch(), G = sd.collection("groups").doc(id); w.set(G, {name: glabel, by: su.uid, byName: nm, code, at: FV.serverTimestamp()}); w.set(G.collection("members").doc(su.uid), {name: nm, email: su.email || "", code, lastSeen: FV.serverTimestamp(), at: FV.serverTimestamp()}); await w.commit();
      await sd.collection("users").doc(su.uid).set({groups: FV.arrayUnion(id)}, {merge: true}); await db.collection("classes").doc(cid).update({gid: id, ginv: []}); C.gid = id; C.ginv = []; draw(S); } catch (er) { b.disabled = false; fail(er); } };
}
})();
