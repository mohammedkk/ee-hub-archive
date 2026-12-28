/* Smart review (المراجعة الذكية): a self-test question answered wrong comes back after 1, 3, 7, 14 and 30 days. A right answer on its day moves
   it to the next step; a wrong one starts it again; after the last step it is done and leaves the list.
   Kept on the device under the person's uid (mhk-srs:<uid>: {m: {key: [step, day]}, p: changes not sent yet}) and, when signed in, in one record
   users/{uid}/review/q, so it follows the person to another device. One read when a quiz page opens, one write after a quiz.
   The questions are the public self-test quizzes only (scripts/quizzes.json), never the exam banks. assets/bell.js reads the due count. */
(root => {
"use strict";
const STEPS = [1, 3, 7, 14, 30], CAP = 400, BATCH = 10;
const today = () => Math.floor((Date.now() + 108e5) / 864e5);   // the day in Baghdad
const key = t => { let a = 5381, b = 52711; t = String(t); for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36); };
// what becomes of one question after an answer: undefined = no change, 0 = done or never missed, else its new [step, day]
function next(e, ok, d) { if (!ok) return [0, d + STEPS[0]]; if (!e || d < e[1]) return undefined; const s = e[0] + 1; return s >= STEPS.length ? 0 : [s, d + STEPS[s]]; }
const lay = (m, p) => { const o = {...m}; Object.entries(p || {}).forEach(([k, v]) => { if (v) o[k] = v; else delete o[k]; }); return o; };
const cap = m => { const E = Object.entries(m); return E.length <= CAP ? m : Object.fromEntries(E.sort((a, b) => a[1][1] - b[1][1]).slice(0, CAP)); };
const due = (m, d) => Object.keys(m).filter(k => m[k][1] <= d).sort((a, b) => m[a][1] - m[b][1]);
const R = {STEPS, today, key, next, lay, cap, due}; if (typeof module !== "undefined" && module.exports) { module.exports = R; return; }

const bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`, SK = () => "mhk-srs:" + (user ? user.uid : "guest");
let user = null, S = {m: {}, p: {}};
const load = () => { try { const x = JSON.parse(localStorage.getItem(SK()) || "null"); S = x && x.m ? x : {m: {}, p: {}}; } catch (e) { S = {m: {}, p: {}}; } }, save = () => { try { localStorage.setItem(SK(), JSON.stringify(S)); } catch (e) {} };
const ref = () => user && root.firebase && firebase.firestore ? firebase.firestore().collection("users").doc(user.uid).collection("review").doc("q") : null;
const send = async () => { const r = ref(), sent = {...S.p}, who = user; if (!r || !Object.keys(sent).length) return; try { await r.set({m: S.m, at: firebase.firestore.FieldValue.serverTimestamp()}); if (user !== who) return; Object.keys(sent).forEach(k => { if (S.p[k] === sent[k]) delete S.p[k]; }); save(); } catch (e) {} };   // offline or refused: it stays on the device and goes next time
async function pull() { const r = ref(), who = user; if (!r) return; try { const d = await r.get(); if (user !== who) return; if (d.exists) { S.m = cap(lay(d.data().m || {}, S.p)); save(); } draw(); await send(); } catch (e) {} }

const box = document.getElementById("rv"), all = () => { try { return JSON.parse(document.getElementById("quiz-data").textContent); } catch (e) { return []; } };
let bank = null; const byKey = () => bank || (bank = Object.fromEntries(all().map(q => [key(q[0]), q])));
function draw() { if (!box) return; const B = byKey(), d = today(), M = Object.fromEntries(Object.entries(S.m).filter(([k]) => B[k])), D = due(M, d), n = Object.keys(M).length, nx = Math.min(...Object.values(M).map(e => e[1]).filter(x => x > d)), left = nx - d;
  box.innerHTML = `<h2 id="review" style="margin-top:0">🔁 ${bi("المراجعة الذكية لأخطائي", "Smart review of my mistakes")}</h2>` + (!n
    ? `<p>${bi("لا توجد أسئلة للمراجعة. كل سؤال تخطئ فيه في اختبارات هذه الصفحة يعود إليك بعد يوم، ثم 3 أيام، ثم 7، ثم 14، ثم 30 يوماً حتى تتقنه.", "Nothing to review. Each question you miss in these quizzes comes back after 1 day, then 3, 7, 14 and 30 days, until you know it.")}</p>`
    : `<p>${bi(`أسئلة موعد مراجعتها اليوم: <b>${D.length}</b> · كل أسئلة قائمتك: <b>${n}</b>`, `Due today: <b>${D.length}</b> · on your list: <b>${n}</b>`)}${isFinite(nx) ? " · " + bi(left === 1 ? "الموعد التالي غداً" : `الموعد التالي بعد ${left} ${left > 10 ? "يوماً" : "أيام"}`, `next in ${left} day${left > 1 ? "s" : ""}`) : ""}</p>${D.length ? `<p><button class="tbtn" type="button" id="rv-go">${bi(`ابدأ المراجعة (${Math.min(BATCH, D.length)})`, `Start the review (${Math.min(BATCH, D.length)})`)}</button></p>` : `<p class="note">${bi("أنهيت مراجعة اليوم.", "You are done for today.")}</p>`}`)
    + (user ? "" : `<p class="note">${bi("سجّل دخولك لتنتقل قائمتك معك إلى أي جهاز.", "Sign in to keep your list on every device.")}</p>`);
  const b = document.getElementById("rv-go"); if (b) b.onclick = () => { if (root.MHKQuiz) { root.MHKQuiz.run(D.slice(0, BATCH).map(k => B[k])); document.getElementById("quiz-h").scrollIntoView({behavior: "smooth"}); } }; }
document.addEventListener("quizdone", e => { const d = today(); let add = 0, up = 0, fin = 0;
  (e.detail.res || []).forEach(([t, ok]) => { const k = key(t), v = next(S.m[k], ok, d); if (v === undefined) return; if (!ok) add++; else if (v) up++; else fin++; S.p[k] = v; }); if (!add && !up && !fin) return;
  S.m = cap(lay(S.m, S.p)); save(); draw(); send();
  const o = document.getElementById("qzres"); if (o) o.insertAdjacentHTML("beforeend", `<br><small>🔁 ${[add && bi(`أسئلة تعود إليك غداً للمراجعة: ${add}`, `Coming back tomorrow: ${add}`), up && bi(`أسئلة انتقلت إلى موعد أبعد: ${up}`, `Moved further ahead: ${up}`), fin && bi(`أسئلة أتقنتها: ${fin}`, `Mastered: ${fin}`)].filter(Boolean).join(" · ")}${box ? "" : ` · <a href="/quiz.html#review">${bi("قائمة المراجعة", "Review list")}</a>`}</small>`); });
load(); draw();
if (box && location.hash === "#review") box.scrollIntoView();
try { if (root.firebase && firebase.auth && firebase.apps.length) firebase.auth().onAuthStateChanged(u => { user = u; load(); draw(); if (u) pull(); }); } catch (e) {}
})(typeof window !== "undefined" ? window : globalThis);
