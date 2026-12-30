/* The simulator on the student's side, apart from the exam itself: a short warm-up in the waiting room (touch, zoom, a cord, a reading),
   so that nobody meets the bench for the first time with the clock running; and, once the teacher has sent the mark, where it came from. */
(() => {
const X = window.EXAM, bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`, LS = {get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
// not a task of the exam: any cord and any reading will do, and nothing is marked, kept or sent
const Q = {
  fund: {lab: "fund", e: "e01a", x: 1, set: {V1: 5}, t: "تدريب قبل الامتحان، بلا درجة: كبّر اللوحة، ثم مُدّ سلكاً بين أي مقبسين، ثم أزله وحده، ثم سجّل أي قراءة.", te: "Practice before the exam, not marked: zoom in, run a cord between any two jacks, remove that cord alone, then record any reading."},
  dig: {lab: "dig", e: "e04", x: 4, set: {}, io: {i: ["S1", "S2", "S3"], o: ["L1", "L2", "L3"]}, t: "تدريب قبل الامتحان، بلا درجة: كبّر اللوحة، ثم مُدّ سلكاً من المفتاح S1 إلى المصباح L1، ثم أزله وحده، ثم سجّل أي حالة.", te: "Practice before the exam, not marked: zoom in, run a cord from switch S1 to lamp L1, remove that cord alone, then record any state."}
};
const zoom = ["كبّر اللوحة بإصبعين أو بزر ＋", "Zoom in with two fingers or ＋"];
// the trainer records only with POWER on and the lamp wired, and its cords are moved with POWER off: the order differs
const STEPS = {
  fund: [["zoom", ...zoom], ["cord", "مُدّ سلكاً: اضغط مقبساً ثم مقبساً آخر", "Run a cord: tap one jack, then another"], ["drop", "أزل السلك: اضغط عليه ثم «إزالة السلك المحدد»، أو «تراجع»", "Remove it: tap it, then “Remove selected cord”, or Undo"], ["rec", "اضغط «سجّل القراءة» في الشريط أسفل الشاشة", "Press “Record reading” in the bar at the bottom"]],
  dig: [["zoom", ...zoom], ["cord", "وصّل المفتاح S1 بالمصباح L1: اضغط مقبساً ثم الآخر", "Wire switch S1 to lamp L1: tap one jack, then the other"], ["rec", "شغّل POWER من الشريط العلوي، ثم اضغط «سجّل الحالة» أسفل الشاشة", "Find POWER in the bar above, switch it on, then press “Record state” at the bottom"], ["drop", "أطفئ POWER ثم أزل السلك: اضغط عليه ثم «إزالة السلك المحدد»، أو «تراجع»", "Switch POWER off and remove the cord: tap it, then “Remove selected cord”, or Undo"]]
};
const key = lab => "exam-warm-" + lab;
X.simWarmed = lab => !!LS.get(key(lab));
// returns a function that closes it (the exam has started)
X.simWarm = (lab, onclose) => {
  const S = X.SIM[lab]; if (!S) return () => {};
  const p = S.lab === "dig" ? "d" : "f", T = STEPS[S.lab], ok = {}; let most = 0, t0 = Date.now(), z0 = null, was = "";
  const d = document.createElement("dialog"); d.className = "simt simt-run"; d.id = "sim-warm";
  d.innerHTML = `<button type="button" class="simt-x" data-x aria-label="إغلاق | Close">✕</button><div class="simt-bar"><b>🧪 ${bi("تدريب على المحاكي، بلا درجة", "Simulator practice, not marked")}</b><button type="button" class="btn green" data-x>${bi("إنهاء التدريب", "Finish practice")}</button></div><p class="simt-steps" role="status"></p>`;
  const f = document.createElement("iframe"); f.title = "simulator"; f.MHKSIM = {q: {...Q[S.lab], id: "warm", pt: 0, warm: 1}, state: null, saved() {}}; f.src = "/exam/sim.html"; d.appendChild(f);
  const list = d.querySelector(".simt-steps"), left = () => T.findIndex(s => !ok[s[0]]), draw = () => { const i = left(), n = T.filter(s => ok[s[0]]).length, h = i < 0 ? `<span class="on">✅ ${bi("أنت جاهز. أغلق التدريب وانتظر بدء الامتحان.", "You are ready. Close the practice and wait for the exam.")}</span>` : `<b dir="ltr">${n}/${T.length}</b> 👉 ${bi(T[i][1], T[i][2])}`; list.dataset.n = n; if (h !== was) list.innerHTML = was = h; };
  const h = setInterval(() => {
    let w = null; try { w = f.contentWindow; } catch (e) {} const api = w && w.MHKXM && w.MHKXM.api;
    if (!api || !api.edit) { if (Date.now() - t0 > 12000) { was = ""; list.innerHTML = `📶 ${bi("لم يُفتح المحاكي على جهازك. تأكد من الإنترنت الآن، قبل بدء الامتحان، ثم أغلق التدريب وافتحه من جديد.", "The simulator did not open. Check your connection now, before the exam, then close this and open it again.")}`; } return; }
    const n = api.edit.cords.length, z = w.document.getElementById(p + "zpc").textContent; if (z0 === null) z0 = z;
    if (z !== z0) ok.zoom = 1; if (n) ok.cord = 1; if (n < most) ok.drop = 1; most = n; if (api.rows() > 0) ok.rec = 1;
    if (left() < 0) LS.set(key(lab), 1); draw();
  }, 250);
  d.querySelectorAll("[data-x]").forEach(b => { b.onclick = () => d.close(); });
  d.addEventListener("close", () => { clearInterval(h); d.remove(); if (onclose) onclose(); });
  draw(); document.body.appendChild(d); d.showModal(); return () => { if (d.open) d.close(); };
};
// a: the student's own paper after its mark was sent. When the marks kept in the answers add up to more than the practical mark on record
// (the work was marked again by the teacher's page), the detail would contradict it and is left out
X.simResult = (sim, seed, a) => {
  if (!sim || sim.v !== 2 || !a || a.mark == null || !a.ans) return "";
  const L = X.simTasks(sim, seed).map(q => { const v = a.ans[q.id] || X.simKept(q.id, a.ans); return {q, o: X.simAns(v), g: v ? X.gradeOne(q, v) : 0}; });
  if (!L.length || (a.sP != null && L.reduce((s, r) => s + r.g, 0) > a.sP + 0.01)) return "";
  return `<details class="simr" open><summary>🧪 ${bi("نتيجتك في المحاكي", "Your simulator result")}</summary>${L.map((r, i) => `<div class="simr-q"><p><b>${i + 1}.</b> ${bi(X.rtlHTML(r.q.t), X.esc(r.q.te))}</p>${r.o ? `<p class="simr-k">${X.SIM_K[r.q.lab].map((n, k) => { const v = Math.min(1, Math.max(0, +r.o.k[k] || 0)); return `<span>${v >= 0.995 ? "✅" : v > 0 ? "🟡" : "❌"} ${bi(...n)}</span>`; }).join("")}</p>${(r.o.cords || []).length || (r.o.rows || []).length ? `<button type="button" class="btn ghost" data-simr="${i}" style="min-height:44px">🔍 ${bi("عرض دائرتي", "Show my circuit")}</button>` : ""}` : `<p>${bi("لم تنفّذ هذه المهمة.", "You did not do this task.")}</p>`}</div>`).join("")}<p class="lead" style="margin:6px 0 0">${bi("✅ كاملة · 🟡 جزء من الدرجة · ❌ بلا درجة. للتدريب افتح <a href=\"/vlab/\">المختبر الافتراضي</a>.", "✅ full · 🟡 part of the mark · ❌ none. To practise, open the <a href=\"/vlab/\">virtual lab</a>.")}</p></details>`;
};
// the student's own circuit, to look at only; the bench takes no touches there
X.simResultOpen = (sim, seed, a, i) => {
  const q = X.simTasks(sim, seed)[i], o = q && X.simAns(a.ans[q.id] || X.simKept(q.id, a.ans)); if (!o) return;
  const s = X.simShown(o), d = document.createElement("dialog"); d.className = "simt simt-run"; d.id = "sim-mine";
  d.innerHTML = `<button type="button" class="simt-x" data-x aria-label="إغلاق | Close">✕</button><div class="simt-bar"><b>🔍 ${bi("دائرتك في الامتحان", "Your circuit in the exam")}</b></div>${s.rec ? `<p class="simt-steps">ℹ️ ${bi("هذه الدائرة التي سجّلت عليها آخر قراءة.", "This is the circuit your last reading was taken on.")}</p>` : ""}`;
  const f = document.createElement("iframe"); f.title = "simulator"; f.MHKSIM = {q, state: s.state, view: 1}; f.src = "/exam/sim.html"; d.appendChild(f);
  d.querySelector("[data-x]").onclick = () => d.close(); d.addEventListener("close", () => d.remove()); document.body.appendChild(d); d.showModal();
};
})();
