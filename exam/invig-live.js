/* The exams held in the app that a colleague asked this teacher to invigilate (exam/invigilator.html): who is writing, who is out of the
   exam now, and ending one student's exam with a reason. No answers and no marks: the exam's own teacher holds marks back until the exam
   is over, and the rules close the exam to its invigilators at that moment. Data: exams/{sid} (inv: emails) and its att/{uid}. */
(() => {
"use strict";
const X = window.EXAM, $ = id => document.getElementById(id), bi = X.bi, esc = X.esc, root = $("inv-live"), G = window.GUARD.teacher;
if (!root || typeof EXA === "undefined") return;
const db = EXA.firestore(), ar = () => document.documentElement.dataset.lang !== "en", low = s => String(s || "").trim().toLowerCase(), H = new URLSearchParams(location.hash.slice(1));
let un = [], L = [], cur = H.get("e") || "", ex = null, A = [], em = "", beeped = {}, tick = 0;
const card = h => `<section class="card">${h}</section>`, snd = () => { try { return localStorage.getItem("exam-snd") !== "0"; } catch (e) { return true; } };
const end = e => (e.startAt && e.startAt.toMillis ? e.startAt.toMillis() + (e.dur * 60 + (e.qtx || 0)) * 1000 : Infinity), live = e => e.status === "open" || (e.status === "running" && Date.now() < end(e) + 600000);
EXA.auth().onAuthStateChanged(u => { un.forEach(f => f()); un = []; root.innerHTML = ""; if (!u) return; em = low(u.email);
  un.push(db.collection("exams").where("inv", "array-contains", em).onSnapshot(q => { L = q.docs.map(d => ({id: d.id, ...d.data()})).filter(live);
    if (!L.some(e => e.id === cur)) { const was = cur; cur = L.length ? L[0].id : ""; if (was && !L.length) { off(); root.innerHTML = card(`<p class="msg">${bi("انتهى الامتحان الذي كنت تراقبه، أو لم تعد مراقباً فيه.", "The exam you were invigilating is over, or you are no longer its invigilator.")}</p>`); return; } }
    if (cur) open(); else root.innerHTML = ""; }, () => {})); });
let sub = "", stop = () => {}; const off = () => { stop(); stop = () => {}; clearInterval(tick); sub = ""; };
function open() { ex = L.find(e => e.id === cur); if (sub === cur) return draw(); off(); sub = cur; A = [];
  stop = db.collection("exams").doc(cur).collection("att").onSnapshot(q => { A = q.docs.map(d => d.data()).sort((a, b) => (a.name || "").localeCompare(b.name || "", "ar")); draw(); }, () => {}); tick = setInterval(clock, 1000); draw(); }
function clock() { const t = $("il-t"); if (!t || !ex) return; const s = Math.max(0, Math.round((end(ex) - Date.now()) / 1000)); t.textContent = ex.status !== "running" || !isFinite(s) ? "—" : s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : ar() ? "انتهى الوقت" : "Time over"; }
function state(r) { if (r.done) return `<span class="tag ${r.forced === "teacher" || r.forced === "exits" ? "bad" : "done"}">${r.forced === "teacher" ? bi("أُنهي امتحانه", "Exam ended") : r.forced === "exits" ? bi("سُلّم بسبب الخروج", "Auto: exits") : bi("سلّم", "Submitted")}</span>${r.forced === "teacher" ? `<br><small>${bi(esc(X.endWhy(r)), esc(X.endWhy(r, 1)))}</small>` : ""}`;
  const o = G.outSince(r); return o ? `<span class="tag bad">🚨 ${bi("خارج الامتحان منذ " + G.at(o), "Out since " + G.at(o))}</span>` : r.ids ? `<span class="tag run">${bi("يمتحن", "Writing")}</span>` : `<span class="tag wait">${bi("بانتظار البدء", "Waiting")}</span>`; }
function draw() { if (!ex) return; const t = ex.title || {}, O = A.filter(r => G.outSince(r)); let fresh = false; O.forEach(r => { const k = cur + r.uid, o = G.outSince(r); if (beeped[k] !== o) { beeped[k] = o; fresh = true; } }); if (fresh && snd()) X.beep();
  root.innerHTML = card(`<h2 style="margin-top:0">👁️ ${bi("مراقبة امتحان إلكتروني", "Invigilating an exam in the app")}</h2>
    ${L.length > 1 ? `<label>${bi("الامتحان", "Exam")}<select id="il-p">${L.map(e => `<option value="${esc(e.id)}"${e.id === cur ? " selected" : ""}>${esc((e.subject || (e.title || {}).ar || "") + " · " + e.id)}</option>`).join("")}</select></label>` : ""}
    <p><b>${esc(ex.subject || "")}</b> ${bi(esc(t.ar || ""), esc(t.en || ""))} · ${bi(...X.typeName(ex.type))} · ${bi("الخروج المسموح", "Exits allowed")}: <b>${esc(ex.maxExits ?? "—")}</b> · ${bi("الوقت المتبقي", "Time left")}: <b id="il-t" dir="ltr">—</b></p>
    ${O.length ? `<div class="xout" role="alert"><b>🚨 ${bi(`خارج شاشة الامتحان الآن (${O.length})`, `Out of the exam now (${O.length})`)}</b>: ${O.map(r => esc(r.name)).join("، ")}</div>` : ""}
    <label style="display:flex;flex-direction:row;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="il-s"${snd() ? " checked" : ""} style="width:20px;height:20px;flex:none;min-height:0"><span>🔔 ${bi("تنبيه صوتي عند خروج طالب من شاشة الامتحان", "Sound when a student leaves the exam")}</span></label>
    <div class="tw"><table class="tbl" id="il-tb" style="min-width:0;table-layout:auto"><thead><tr><th>#</th><th>${bi("الطالب", "Student")}</th><th>${bi("الحالة", "Status")}</th><th>${bi("الخروج", "Exits")}</th></tr></thead><tbody>${A.map((r, i) => `<tr data-u="${esc(r.uid)}"><td>${i + 1}</td><td><b>${esc(r.name)}</b>${r.board ? `<br><small>📍 ${esc(r.board)}</small>` : ""}</td><td>${state(r)}${r.done ? "" : `<br><button class="btn red" type="button" data-il="${esc(r.uid)}" style="min-height:40px;padding:4px 12px;margin-top:4px">⛔ ${bi("إنهاء امتحانه", "End this exam")}</button>`}</td><td>${+r.exits || 0}</td></tr>`).join("") || `<tr><td colspan="4">${bi("لم يسجّل أحد بعد.", "Nobody has registered yet.")}</td></tr>`}</tbody></table></div>
    <p class="note">${bi("لا تظهر لك الأجوبة ولا الدرجات. من تنهي امتحانه بالخطأ يستطيع أستاذ المادة إرجاعه من لوحته.", "You do not see answers or marks. If you end an exam by mistake, the course teacher can take it back.")}</p>`); clock();
  const p = $("il-p"); if (p) p.onchange = () => { cur = p.value; open(); }; $("il-s").onchange = e => { try { localStorage.setItem("exam-snd", e.target.checked ? "1" : "0"); } catch (x) {} if (e.target.checked) X.beep(); };
  root.querySelectorAll("[data-il]").forEach(b => b.onclick = () => { const r = A.find(x => x.uid === b.dataset.il), ref = db.collection("exams").doc(cur).collection("att").doc(r.uid); X.endDialog(r.name, ref, em); }); }
})();
