/* A new teacher is recognised by name in the published weekly timetables: «هل أنت الأستاذ … الذي يدرّس …؟». window.TTME
   Yes: every course the timetable gives them becomes a course of theirs (subjects/{id}, src: "tt") with its sections (secs), and the
   official lists of those very sections reach them by themselves (exam/autolists.js). No: it is not asked again on this device.
   - ask(): a person requesting the teacher role (exam/role-request.html). The answer only fills in the request: the review stays with the developer.
   - card(): a verified teacher, on My page and on «المقررات الدراسية والشُّعب». A yes given with the request is carried out here once it is approved.
   - proof(): what the timetable says about a request, read by the developer's own page, so nobody can claim it in the request itself.
   A lecture already linked to another account is never offered. Needs exam/crd-core.js (CRD). */
(function (root) {
"use strict";
const T = {}, CR = () => root.CRD, low = s => String(s || "").trim().toLowerCase(), HOUR = 36e5;
const key = (c, stage) => CR().norm(c) + "|" + stage;
// the courses of one person: tts = [{id, stage, section, shift, cells}], slots by study → {label, L: [{k, c, stage, secs, at: [{rid, who, d, tm, h}]}], taken: [emails]}
T.find = (tts, slots, em, name) => { const C = CR(), by = new Map(), taken = new Set(); let label = "";
  tts.forEach(t => { const mine = (t.cells || []).filter(c => { if (!c.c) return false; if (c.te) { if (low(c.te) === em) return true; if (C.isTch({t: c.t}, "", name)) taken.add(low(c.te)); return false; } return C.isTch({t: c.t}, "", name); });
    mine.forEach(c => { if (!label) label = String(c.t || "").split(/\+|،|\n/).find(x => C.isTch({t: x}, "", name)) || ""; });
    C.blocks(mine, (slots || {})[t.shift] || C.dept0.slots[t.shift]).forEach(b => { const k = key(b.c, t.stage), o = by.get(k) || by.set(k, {k, c: String(b.c).trim(), stage: t.stage, secs: [], at: []}).get(k), rid = t.id || C.rid(t); if (!o.secs.includes(rid)) o.secs.push(rid); o.at.push({rid, who: C.rname(t), d: b.d, tm: b.tm, h: b.h || ""}); }); });
  const S = C.STAGES; return {label: label.trim(), taken: [...taken], L: [...by.values()].sort((a, b) => S.indexOf(a.stage) - S.indexOf(b.stage) || a.c.localeCompare(b.c, "ar"))}; };
const yr = s => root.AUTOLISTS ? root.AUTOLISTS.year(s) : String(s || "").trim(), same = (s, o) => CR().norm(s.name) === CR().norm(o.c) && (!yr(s.stage) || yr(s.stage) === o.stage);
// what is not among their courses yet; and the courses taken from the timetable whose sections changed in it since
T.missing = (L, subjects) => L.filter(o => !subjects.some(s => same(s, o)));
T.moved = (L, subjects) => subjects.filter(s => s.src === "tt" && s.id).map(s => { const o = L.find(x => same(s, x)); return o && [...o.secs].sort().join() !== [...(s.secs || [])].sort().join() ? {id: s.id, secs: o.secs} : null; }).filter(Boolean);
T.sid = (em, o) => `tt~${em}~${o.stage}~${CR().norm(o.c).replace(/ /g, "-")}`.replace(/\//g, "-").slice(0, 300);   // one course, one record, however often it is accepted
T.save = async (db, me, L) => { const b = db.batch(), at = root.firebase.firestore.FieldValue.serverTimestamp(); L.forEach(o => b.set(db.collection("subjects").doc(T.sid(me.em, o)), {name: o.c.slice(0, 100), stage: o.stage, dept: String(me.dept || "").slice(0, 100), ownerEmail: me.em, teacher: String(me.name || me.em).slice(0, 80), src: "tt", secs: o.secs.slice(0, 40), at})); await b.commit(); };
T.read = async (db, did) => { const D = db.collection("depts").doc(did), [q, d] = await Promise.all([D.collection("tt").where("pub", "==", true).get(), D.get().then(x => x.data() || {}).catch(() => ({}))]); return {tts: q.docs.map(x => ({id: x.id, ...x.data()})), slots: d.slots}; };

/* ---------- what is drawn ---------- */
const X = () => root.EXAM, en = () => document.documentElement.dataset.lang === "en";
const ls = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
const when = a => { const C = CR(), {esc, bi} = X(); return `${esc(a.who)}: ${bi(C.DAYS[a.d] || "", C.DAYS_EN[a.d] || "")}${a.tm ? ` <bdi dir="ltr">${esc(a.tm.join("–"))}</bdi>` : ""}${a.h ? ` · ${bi("قاعة", "Hall")} ${esc(a.h)}` : ""}`; };
const table = (L, pick) => { const {esc, bi} = X(); return `<div class="tw" style="overflow-x:auto"><table class="tbl"><thead><tr><th>#</th><th>${bi("المقرر الدراسي", "Course")}</th><th>${bi("المرحلة", "Year")}</th><th>${bi("الشُّعب والأوقات", "Sections and times")}</th>${pick ? `<th>${bi("مقرري", "Mine")}</th>` : ""}</tr></thead><tbody>${L.map((o, i) => `<tr><td class="c">${i + 1}</td><td><b>${esc(o.c)}</b></td><td>${esc(o.stage)}</td><td>${o.at.map(when).join("<br>")}</td>${pick ? `<td class="c"><input type="checkbox" data-ti="${i}" checked aria-label="${esc(o.c)}" style="width:22px;height:22px"></td>` : ""}</tr>`).join("")}</tbody></table></div>`; };
// «هل أنت الأستاذ سالم ناصر؟ تدرّس الدوائر (الأولى، الاثنين 8:30) …»
const asks = r => { const {esc, bi} = X(), o = r.L[0], a = o.at[0], C = CR(), n = r.L.length - 1; return `<p>${bi(`هل أنت الأستاذ <b>«${esc(r.label)}»</b>، أستاذ مادة <b>${esc(o.c)}</b> للمرحلة ${esc(o.stage)}، يوم ${C.DAYS[a.d] || ""}`, `Are you <b>“${esc(r.label)}”</b>, who teaches <b>${esc(o.c)}</b> (year ${esc(o.stage)}) on ${C.DAYS_EN[a.d] || ""}`)}${a.tm ? ` <bdi dir="ltr">${esc(a.tm.join("–"))}</bdi>` : ""}${n ? bi(`، ومعها ${n === 1 ? "مقرر آخر" : n === 2 ? "مقرران آخران" : n + " مقررات أخرى"}`, `, and ${n} more course${n > 1 ? "s" : ""}`) : ""}${bi("؟", "?")}</p>`; };
const box = h => `<section class="card" style="border-inline-start:5px solid var(--cu,#d9692e)">${h}</section>`;
const YES = () => X().bi("نعم، أنا هو", "Yes, that is me"), NO = () => X().bi("لا، لست أنا", "No, not me");

// the request page: el, the person's {em, name, inst, dept}; yes(L) fills the form. A timetable the person may not read yet asks nothing.
const seen = {};
T.ask = async (el, db, me, yes, no) => { const C = CR(), did = C.did(me.inst, me.dept), tag = [did, me.name].join("|"); if (el.dataset.tag === tag) return; el.dataset.tag = tag; el.innerHTML = ""; if (no) no();
  if (!did || String(me.name || "").trim().split(/\s+/).length < 2) return; let d; try { d = await (seen[did] = seen[did] || T.read(db, did)); } catch (e) { delete seen[did]; return; } if (el.dataset.tag !== tag) return;
  const r = T.find(d.tts, d.slots, me.em, me.name), {bi} = X(); if (!r.L.length) return;
  el.innerHTML = box(`<h2 style="margin-top:0">${bi("وجدنا اسمك في الجدول الأسبوعي", "Your name is in the weekly timetable")}</h2>${asks(r)}${table(r.L)}<p class="row"><button class="btn" type="button" data-y>${YES()}</button> <button class="btn ghost" type="button" data-n>${NO()}</button></p>`);
  el.querySelector("[data-n]").onclick = () => { el.innerHTML = ""; };
  el.querySelector("[data-y]").onclick = () => { yes(r.L); el.innerHTML = box(`<p class="msg ok" style="margin:0">✅ ${bi("أُضيفت مقرراتك ومراحلك إلى الطلب. بعد الموافقة عليه تُسجَّل المقررات في حسابك وتصلك قوائم شُعبها.", "Your courses and years are in the request. Once it is approved they are registered on your account and their section lists reach you.")}</p>`); }; };

// a verified teacher. o: {db, em, name, dept, did, tts, slots (read already, or not), again: also shown after a «no», done(): after saving}
T.card = async (el, o) => { if (!el || root.MHKV || !o.did) return; const {bi, esc} = X(), K = "mhk-ttme:" + o.em, me = {em: o.em, name: o.name, dept: o.dept};
  let st = ls.get(K, {}), r = null; const fresh = !o.tts && !o.again && st.r && st.w === o.name + "|" + o.did && Date.now() - st.t < HOUR;
  try {
    if (fresh) r = st.r; else { const d = o.tts ? o : await T.read(o.db, o.did); r = T.find(d.tts, d.slots, o.em, o.name); }
    if (!r.L.length) { ls.set(K, {...st, t: Date.now(), w: o.name + "|" + o.did, r}); el.innerHTML = ""; return; }
    const own = (await o.db.collection("subjects").where("ownerEmail", "==", o.em).get()).docs.map(d => ({id: d.id, ...d.data()}));
    st = {...st, t: Date.now(), w: o.name + "|" + o.did, r}; ls.set(K, st);
    const mv = T.moved(r.L, own); if (mv.length) { const b = o.db.batch(); mv.forEach(x => b.update(o.db.collection("subjects").doc(x.id), {secs: x.secs.slice(0, 40)})); await b.commit(); }
    let L = T.missing(r.L, own); const no = new Set(st.no || []), left = L.filter(x => !no.has(x.k));
    const saved = N => { el.innerHTML = box(`<p class="msg ok" style="margin:0">✅ ${bi(`سُجّلت مقرراتك من الجدول الأسبوعي: ${esc(N.map(x => `${x.c} (${x.stage})`).join("، "))}. تصلك قوائم شُعبها تلقائياً في «المقررات الدراسية والشُّعب».`, `Registered from the weekly timetable: ${esc(N.map(x => `${x.c} (${x.stage})`).join(", "))}. Their section lists reach you by themselves under “Courses and sections”.`)} <a href="/exam/teacher.html#tab=mine">${bi("فتح المقررات", "Open")}</a></p>`); if (o.done) o.done(); };
    if (!left.length && !(o.again && L.length)) { el.innerHTML = ""; return; }
    // the yes given with the request, carried out once: after that a new course in the timetable is asked about like any other
    if (!st.rq) { const q = await o.db.collection("teacherRequests").doc(o.em).get().then(d => d.data() || {}, () => null); if (q) { st.rq = 1; ls.set(K, st); if (q.tt === true && !own.some(s => s.src === "tt")) { const N = left.filter(x => (q.ttc || []).includes(x.k)); if (N.length) { await T.save(o.db, me, N); return saved(N); } } } }
    const show = L => { const known = own.some(s => s.src === "tt");
      el.innerHTML = box(`<h2 style="margin-top:0">${known ? bi("مقررات جديدة باسمك في الجدول الأسبوعي", "New courses in your name in the timetable") : bi("وجدنا اسمك في الجدول الأسبوعي", "Your name is in the weekly timetable")}</h2>${asks({...r, L})}${table(L, 1)}<p class="muted">${bi("بعد التأكيد تُسجَّل المقررات المؤشَّرة في حسابك، وتصلك القوائم الرسمية لشُعبها.", "Once confirmed, the ticked courses are registered on your account and the official lists of their sections reach you.")}</p><p class="row"><button class="btn" type="button" data-y>${YES()}</button> <button class="btn ghost" type="button" data-n>${NO()}</button></p><p class="msg err" role="alert" data-e hidden></p>`);
      const drop = D => { const s = ls.get(K, {}); ls.set(K, {...s, no: [...new Set([...(s.no || []), ...D.map(x => x.k)])]}); };
      el.querySelector("[data-n]").onclick = () => { drop(L); el.innerHTML = ""; };
      const y = el.querySelector("[data-y]"), tick = () => [...el.querySelectorAll("[data-ti]")].filter(i => i.checked).map(i => L[+i.dataset.ti]); el.querySelectorAll("[data-ti]").forEach(i => i.onchange = () => { y.disabled = !tick().length; });
      y.onclick = async () => { const N = tick(); if (!N.length) return; y.disabled = true; try { await T.save(o.db, me, N); drop(L.filter(x => !N.includes(x))); saved(N); } catch (e) { y.disabled = false; const m = el.querySelector("[data-e]"); m.hidden = false; m.innerHTML = e.code === "unavailable" ? bi("تعذّر الحفظ بدون اتصال. أعد المحاولة حين يعود الإنترنت.", "Can't save without a connection. Try again when online.") : esc(e.code || String(e)); } }; };
    if (left.length) return show(left);
    el.innerHTML = `<p><button class="btn ghost" type="button" data-s>${bi("البحث عن مقرراتي في الجدول الأسبوعي", "Find my courses in the weekly timetable")}</button></p>`; el.querySelector("[data-s]").onclick = () => show(L);
  } catch (e) { console.warn("ttme", e.code || e); } };

// the developer's inbox: one request against the published timetables of its department
T.proof = async (el, db, em, q) => { const {bi, esc} = X(), did = CR().did(q.inst, q.dept); if (!el || !did) return; let d; try { d = await (seen[did] = seen[did] || T.read(db, did)); } catch (e) { delete seen[did]; return; }
  const r = T.find(d.tts, d.slots, low(em), q.name); if (!d.tts.length) return;
  el.innerHTML = r.L.length ? `<p class="msg ok">✅ ${bi(`الاسم مطابق للجدول الأسبوعي: «${esc(r.label)}». الاسم وحده لا يثبت الهوية، فتأكد من البريد أو الهاتف قبل القبول.`, `The name matches the weekly timetable: “${esc(r.label)}”. A name alone does not prove who it is: check the email or phone first.`)}</p>${table(r.L)}`
    : r.taken.length ? `<p class="msg err">⚠️ ${bi(`محاضرات هذا الاسم في الجدول مرتبطة بحساب آخر: <b dir="ltr">${esc(r.taken.join(", "))}</b>`, `This name's lectures are already linked to another account: <b dir="ltr">${esc(r.taken.join(", "))}</b>`)}</p>`
    : `<p class="note">${bi("لا توجد محاضرات بهذا الاسم في الجداول المنشورة.", "No lectures under this name in the published timetables.")}</p>`; };
root.TTME = T; if (typeof module !== "undefined") module.exports = T;
})(typeof window !== "undefined" ? window : globalThis);
