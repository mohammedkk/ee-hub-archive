/* The student's page for assignments and course surveys (/exam/tasks.html). It reads the student's own sections, their assignments
   (classes/{cid}/tasks), and only this student's submission, photos and grade; and the open surveys. What is being written is kept in this tab
   only (sessionStorage), since lab computers are shared. Teachers work from the section dashboard (exam/secwork.js). */
(() => {
"use strict";
const X = window.EXAM, W = window.WORK, $ = id => document.getElementById(id), bi = X.bi, esc = X.esc, root = $("tk-root");
const ar = () => document.documentElement.dataset.lang !== "en", tx = (a, e) => (ar() ? a : e), low = s => String(s || "").trim().toLowerCase(), card = (h, a) => `<section class="card"${a || ""}>${h}</section>`;
if (typeof EXA === "undefined") { root.innerHTML = card(`<p class="msg err">${bi("تعذّر الاتصال بالخادم. تأكد من الإنترنت ثم أعد فتح الصفحة.", "Could not reach the server. Check the internet, then open the page again.")}</p>`); return; }
const db = EXA.firestore(), FV = firebase.firestore.FieldValue, ms = t => (t && t.toMillis ? t.toMillis() : 0);
const when = t => { const f = l => new Intl.DateTimeFormat(l, {weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Asia/Baghdad"}).format(new Date(t)); return bi(f("ar-IQ"), f("en-GB")); };
const why = e => e && e.code === "permission-denied" ? bi("رفضت قاعدة البيانات العملية: قد يكون موعد التسليم انتهى، أو قُيّم الواجب، أو أُغلق.", "The database refused this: the due time may have passed, or the work was graded or closed.") : e && e.code === "unavailable" ? bi("لا يوجد اتصال بالإنترنت.", "No internet connection.") : esc((e && (e.code || e.message)) || e);
const left = t => { const m = Math.round((t - Date.now()) / 6e4), d = Math.floor(m / 1440), h = Math.floor(m / 60); return m <= 0 ? "" : d >= 2 ? bi(`بقي ${d} ${d > 10 ? "يوماً" : "أيام"}`, `${d} days left`) : h >= 1 ? bi(`بقي ${h} ساعة`, `${h} h left`) : bi(`بقي ${m} دقيقة`, `${m} min left`); };
const ST = {todo: ["#8a5a00", "بانتظار تسليمك", "To hand in"], lateok: ["#b3261e", "فات الموعد، ويُقبل متأخراً", "Past due, still accepted"], missed: ["#b3261e", "فات موعد التسليم", "Past due"], closed: ["#5f6b73", "مغلق", "Closed"], sent: ["#1f7a5a", "سلّمته في الموعد", "Handed in on time"], late: ["#8a5a00", "سلّمته متأخراً", "Handed in late"], graded: ["#0b4f6c", "مُقيَّم", "Graded"]};
let U = null, TK = [], SV = [];

EXA.auth().onAuthStateChanged(async u => {
  $("tk-auth").innerHTML = ""; root.innerHTML = ""; const su = await X.siteUser;
  if (!u || (su && low(su.email) !== low(u.email))) return X.authBox($("tk-auth"), bi("سجّل الدخول بحسابك لترى واجباتك.", "Sign in with your account to see your assignments."));
  if (!(u.emailVerified || (u.providerData || []).some(p => p.providerId === "google.com"))) { root.innerHTML = card(`<p class="msg err" style="margin:0">${X.gateMsg({why: "verify"})}</p>`); return; }
  U = u; root.innerHTML = card(`<p role="status">⏳ ${bi("جارٍ تحميل واجباتك…", "Loading your assignments…")}</p>`);
  try {
    const M = (await db.collectionGroup("members").where("uid", "==", u.uid).get()).docs.filter(d => d.data().status === "approved"); TK = []; SV = [];
    if (!M.length) { const staff = X.isAdmin(u) || await db.collection("teachers").doc(low(u.email)).get().then(d => d.exists).catch(() => false);
      root.innerHTML = card(staff ? `<p>${bi("هذه صفحة الطالب. تنشئ الواجبات والاستبيانات وتقيّمها من لوحة الشعبة الدراسية.", "This is the student's page. You create and grade from the class section dashboard.")}</p><p><a class="btn" href="/exam/section.html">📊 ${bi("لوحة الشعبة الدراسية", "Section dashboard")}</a></p>` : `<p>${bi("لست منضماً إلى أي شعبة بعد، وتظهر الواجبات بعد انضمامك.", "You are not in any section yet; assignments show once you join one.")}</p><p><a class="btn" href="/exam/me.html">${bi("الانضمام إلى شعبة", "Join a section")}</a></p>`); return; }
    let refused = 0;
    await Promise.all(M.map(async m => { const c = m.ref.parent.parent; let C, T, V;
      try { [C, T, V] = await Promise.all([c.get().then(d => d.data() || {}), c.collection("tasks").get(), c.collection("svy").where("open", "==", true).get()]); } catch (e) { if (e.code === "permission-denied") { refused++; return; } throw e; }
      await Promise.all([...T.docs.map(async d => { const [s, k] = await Promise.all([d.ref.collection("sub").doc(u.uid).get(), d.ref.collection("mark").doc(u.uid).get()]), t = d.data(); if (!t.open && !s.exists && !k.exists) return;
          TK.push({id: d.id, ref: d.ref, C, ...t, due: ms(t.due), sub: s.exists ? {...s.data(), at: ms(s.data().at)} : null, mark: k.exists ? k.data() : null}); }),
        ...V.docs.map(async d => { const x = await d.ref.collection("done").doc(u.uid).get(); SV.push({id: d.id, ref: d.ref, C, ...d.data(), done: x.exists}); })]); }));
    if (refused === M.length) throw {code: "permission-denied-all"};
    keepCal(); draw();
  } catch (e) { root.innerHTML = card(`<p class="msg err">${e.code === "permission-denied-all" ? bi("لم تُفتح هذه الصفحة للطلبة بعد.", "This page is not open to students yet.") : why(e)}</p>`); }
});

// due dates not met yet, for the calendar of the home page (assets/calendar.js)
const keepCal = () => { try { localStorage.setItem("mhk-cal-hw", JSON.stringify({em: low(U.email), L: TK.filter(t => t.open && !t.sub && !t.mark && t.due > Date.now()).map(t => W.dueRow(t.title, t.due))})); } catch (e) {} };
const course = C => esc([C.subjectName || C.name, C.teacher].filter(Boolean).join(" · ")), name = () => String((U && U.displayName) || (U && U.email) || "").slice(0, 80);
function draw() {
  const now = Date.now(), rank = {lateok: 0, todo: 1, sent: 2, late: 2, graded: 3, missed: 4, closed: 5}; TK.forEach(t => { t.st = W.state(t, t.sub, t.mark, now); }); TK.sort((a, b) => rank[a.st] - rank[b.st] || (a.st === "todo" ? a.due - b.due : b.due - a.due));
  const sv = SV.filter(s => !s.done);
  root.innerHTML = sv.map(s => card(`<h2 style="margin-top:0">📊 ${esc(s.title)}</h2><p class="muted">${course(s.C)}</p><div class="tk-b"></div>`, ` data-s="${esc(s.id)}"`)).join("") + (SV.length > sv.length ? card(`<p style="margin:0">✅ ${bi("أجبت عن استبيان المادة، شكراً لك.", "You answered the course survey, thank you.")}</p>`) : "")
    + (TK.length ? TK.map(t => card(`<div class="tk-h"><h2>${esc(t.title)}</h2><span class="tk-c" style="background:${ST[t.st][0]}">${bi(ST[t.st][1], ST[t.st][2])}</span></div><p class="muted">${course(t.C)}</p><p>🗓️ ${bi("موعد التسليم", "Due")}: <b>${when(t.due)}</b>${t.st === "todo" ? ` · ${left(t.due)}` : ""}</p>${t.mark ? `<p class="tk-m">${bi("درجتك", "Your mark")}: <b><bdi dir="ltr">${esc(t.mark.m)} / ${esc(t.max)}</bdi></b></p>` : ""}<details${t.st === "todo" || t.st === "lateok" ? " open" : ""}><summary>${t.mark ? bi("تفاصيل الدرجة وملاحظة الأستاذ", "Mark details and the teacher's note") : bi("المطلوب وسلّم التقييم والتسليم", "What to do, rubric and hand-in")}</summary><div class="tk-b"></div></details>`, ` data-t="${esc(t.id)}"`)).join("") : card(`<p style="margin:0">${bi("لا توجد واجبات الآن.", "No assignments now.")}</p>`));
  root.querySelectorAll("[data-t]").forEach(el => one(TK.find(t => t.id === el.dataset.t), el.querySelector(".tk-b"))); root.querySelectorAll("[data-s]").forEach(el => survey(SV.find(s => s.id === el.dataset.s), el.querySelector(".tk-b")));
}

/* ---------- one assignment ---------- */
function one(t, b) {
  const can = !t.mark && t.open && (Date.now() < t.due || t.late), K = `mhk-twd:${U.uid}:${t.id}`, s = t.sub; let P = null, d = null; try { d = JSON.parse(sessionStorage.getItem(K)); } catch (e) {}
  b.innerHTML = `${t.text ? `<div class="tk-x">${esc(t.text)}</div>` : ""}
    <h3>${bi("سلّم التقييم", "Rubric")}</h3><ol class="tk-r">${t.rub.map((c, i) => `<li><b>${esc(c.t)}</b> <span class="tk-n">${t.mark ? `${esc(t.mark.r[i])} / ` : ""}${esc(c.m)}</span>${c.d ? `<br><small>${esc(c.d)}</small>` : ""}</li>`).join("")}</ol>
    ${t.mark && t.mark.note ? `<p class="tk-x">💬 ${bi("ملاحظة الأستاذ", "The teacher's note")}: ${esc(t.mark.note)}</p>` : ""}
    ${s && !can ? `<h3>${bi("ما سلّمته", "What you handed in")}</h3><p class="muted">${when(s.at)}</p>${s.text ? `<div class="tk-x">${esc(s.text)}</div>` : ""}${s.link ? `<p><bdi dir="ltr">${esc(s.link)}</bdi></p>` : ""}${s.np ? `<p>🖼️ ${bi(`عدد الصور: ${s.np}`, `Photos: ${s.np}`)}</p>` : ""}` : ""}
    ${can ? `<h3>${s ? bi("تعديل ما سلّمته", "Change what you handed in") : bi("تسليم الواجب", "Hand in")}</h3>${s ? `<p class="muted">✅ ${bi("سُلّم", "Handed in")}: ${when(s.at)}. ${bi("يمكنك تعديله حتى الموعد أو حتى يُقيَّم.", "You can change it until the due time or until it is graded.")}</p>` : ""}
      <label>${bi("الجواب أو الشرح", "Your answer")}<textarea data-x rows="5" maxlength="6000">${esc(d ? d.x : s ? s.text : "")}</textarea></label>
      <label>${bi("رابط ملف (Google Drive مثلاً)، اختياري", "A link to a file (such as Google Drive), optional")}<input type="url" data-l dir="ltr" maxlength="500" placeholder="https://" value="${esc(d ? d.l : s ? s.link : "")}"></label>
      <label>${bi("صور الحل، 3 صور كحد أقصى، اختياري", "Photos, 3 at most, optional")}<input type="file" data-f accept="image/*" multiple></label><div class="tk-p" data-p>${s && s.np ? `<small>🖼️ ${bi(`صورك المسلَّمة: ${s.np}. اختيار صور جديدة يستبدلها.`, `Photos handed in: ${s.np}. New ones replace them.`)}</small>` : ""}</div>
      <p><button class="btn" type="button" data-go>${s ? bi("حفظ التعديل", "Save the change") : bi("تسليم الواجب", "Hand in")}</button></p>` : ""}<p data-m role="status"></p>`;
  if (!can) return; const q = x => b.querySelector(`[data-${x}]`), say = (h, bad) => { q("m").className = "msg " + (bad ? "err" : "ok"); q("m").innerHTML = h; };
  const keep = () => { try { sessionStorage.setItem(K, JSON.stringify({x: q("x").value, l: q("l").value})); } catch (e) {} }; q("x").oninput = keep; q("l").oninput = keep;
  q("f").onchange = async e => { const F = [...e.target.files]; if (F.length > 3) { e.target.value = ""; return say(bi("اختر 3 صور كحد أقصى.", "Choose 3 photos at most."), 1); } if (!F.length) { P = null; q("p").innerHTML = ""; return; } q("go").disabled = true; q("p").textContent = "⏳";
    try { P = []; for (const f of F) P.push(await shrink(f)); q("p").innerHTML = P.map((x, i) => `<img src="${x}" alt="${esc(tx("صورة", "Photo"))} ${i + 1}">`).join(""); say("", 0); } catch (er) { P = null; e.target.value = ""; q("p").innerHTML = ""; say(bi("تعذّر فتح إحدى الصور. استعمل صورة JPG أو PNG.", "One photo could not be opened. Use JPG or PNG."), 1); } q("go").disabled = false; };
  q("go").onclick = async e => { const g = e.currentTarget, text = q("x").value.trim(), l = W.link(q("l").value), np = P ? P.length : s ? s.np : 0;
    if (l === null) return say(bi("اكتب الرابط كاملاً ويبدأ بـ https://", "Write the full link, starting with https://"), 1); if (!text && !l && !np) return say(bi("اكتب جوابك أو أضف رابطاً أو صورة.", "Write an answer, or add a link or a photo."), 1);
    if (!navigator.onLine) return say(bi("لا يوجد اتصال بالإنترنت. ما كتبته محفوظ في هذه الصفحة، فأعد المحاولة عند عودة النت.", "No connection. What you wrote is kept in this tab; try again when you are back online."), 1);
    g.disabled = true; say("⏳ " + bi("جارٍ التسليم…", "Handing in…"), 0); const w = db.batch(), at = FV.serverTimestamp(), v = {uid: U.uid, name: name(), text, link: l, np}; w.set(t.ref.collection("sub").doc(U.uid), {...v, at}); if (P) w.set(t.ref.collection("pic").doc(U.uid), {p: P, at});
    try { await w.commit(); try { sessionStorage.removeItem(K); } catch (er) {} t.sub = {...v, at: Date.now()}; keepCal(); draw(); const n = root.querySelector(`[data-t="${t.id}"] [data-m]`); if (n) { n.closest("details").open = true; n.className = "msg ok"; n.innerHTML = "✅ " + bi("وصل واجبك إلى الأستاذ.", "Your teacher has your work."); n.scrollIntoView({block: "center"}); } } catch (er) { g.disabled = false; say(why(er), 1); } };
}
// a photo of a page stays readable at 1400 px; three of them stay under 0.7 MB: the free database holds 1 GB for everyone
function shrink(f) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onerror = () => { URL.revokeObjectURL(u); no(); }; im.onload = () => { URL.revokeObjectURL(u); let z = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), q = .78, out = ""; const c = document.createElement("canvas");
  for (let i = 0; i < 9; i++) { c.width = Math.max(1, Math.round(im.naturalWidth * z)); c.height = Math.max(1, Math.round(im.naturalHeight * z)); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); out = c.toDataURL("image/jpeg", q); if (out.length <= 230000) return ok(out); if (q > .5) q -= .1; else z *= .8; }
  no(); }; im.src = u; }); }

/* ---------- the survey: no name goes with the answer ---------- */
function survey(s, b) {
  b.innerHTML = `<p class="tk-x">🔒 ${bi("جوابك بلا اسم. يُحفظ أنك شاركت في سجل منفصل لا يراه الأستاذ، ولا يرى الأجوبة إلا بعد إغلاق الاستبيان وبشرط أن يجيب 5 طلبة أو أكثر. لا تكتب ما يدل عليك. لا يمكن تعديل الجواب بعد إرساله.", "Your answer has no name on it. That you took part is kept apart, where the teacher cannot see it, and the teacher sees answers only after the survey is closed with 5 or more. Do not write anything that gives you away. An answer cannot be changed after sending.")}</p>
    ${s.qs.map((k, i) => { const t = W.QS[k] || [k, k]; return `<fieldset class="tk-q"><legend>${i + 1}. ${bi(esc(t[0]), esc(t[1]))}</legend>${W.SCALE.map(x => `<label class="lrow"><input type="radio" name="q-${esc(s.id)}-${i}" value="${x[0]}"> ${bi(x[1], x[2])}</label>`).join("")}</fieldset>`; }).join("")}
    <label>${bi("ما الذي أفادك في هذه المادة؟ (اختياري)", "What helped you in this course? (optional)")}<textarea data-good rows="2" maxlength="600"></textarea></label><label>${bi("ما الذي تقترح تغييره؟ (اختياري)", "What would you change? (optional)")}<textarea data-fix rows="2" maxlength="600"></textarea></label>
    <p><button class="btn" type="button" data-go>${bi("إرسال الجواب", "Send")}</button></p><p data-m role="status"></p>`;
  const q = x => b.querySelector(`[data-${x}]`), say = (h, bad) => { q("m").className = "msg " + (bad ? "err" : "ok"); q("m").innerHTML = h; };
  q("go").onclick = async e => { const g = e.currentTarget, A = s.qs.map((k, i) => { const r = b.querySelector(`input[name="q-${s.id}-${i}"]:checked`); return r ? +r.value : 0; }), miss = A.indexOf(0); if (miss >= 0) { b.querySelectorAll("fieldset")[miss].scrollIntoView({behavior: "smooth", block: "center"}); return say(bi(`بقيت العبارة ${miss + 1} بلا جواب.`, `Statement ${miss + 1} has no answer.`), 1); }
    g.disabled = true; say("⏳", 0); const aid = Array.from(crypto.getRandomValues(new Uint8Array(20)), v => "abcdefghjkmnpqrstuvwxyz23456789"[v % 31]).join("");
    try { await db.runTransaction(async w => { const d = (await w.get(s.ref)).data(); w.set(s.ref.collection("done").doc(U.uid), {ok: true}); w.set(s.ref.collection("ans").doc(aid), {q: A, good: q("good").value.trim(), fix: q("fix").value.trim()}); w.update(s.ref, {n: d.n + 1, last: aid}); }); s.done = true; draw(); scrollTo({top: 0}); }
    catch (er) { g.disabled = false; say(er && er.code === "permission-denied" ? bi("لم يُقبل الجواب: قد يكون الاستبيان أُغلق أو سبق أن أجبت.", "Not accepted: the survey may be closed, or you have already answered.") : why(er), 1); } };
}
})();
