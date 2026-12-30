/* The teacher's dashboard marks the simulator tasks itself: the points a student's phone sends are only a claim. The same simulator is
   opened out of sight on the answer, every recorded reading is taken again on the wiring it was recorded on, and the points come from that.
   chk on an answer: ok (the same), fix (corrected here), old (sent without the circuits of its readings: the claim stands, and the teacher
   is told), err (the simulator could not run it: the same). */
(() => {
const X = window.EXAM, bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`, done = new Map(), line = []; let busy = 0;
const claim = o => o.k.slice(0, 3).map(x => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0));
function next() {
  if (busy || !line.length) return; busy = 1; const {q, o, key, cb} = line.shift(), f = document.createElement("iframe"); let t = null;
  const end = r => { if (!busy || !f.isConnected) return; clearTimeout(t); f.remove(); busy = 0;
    done.set(key, !r || !Array.isArray(r.k) || !r.k.every(Number.isFinite) ? {chk: "err"} : r.un ? {chk: "old"} : r.k.every((x, i) => Math.abs(x - claim(o)[i]) < 0.011) ? {chk: "ok"} : {chk: "fix", k: r.k, was: claim(o), bad: r.bad});
    cb(); next(); };
  f.MHKSIM = {q, state: o, view: 1, judged: r => setTimeout(end, 0, r)}; f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
  f.style.cssText = "position:fixed;left:-3000px;top:0;width:1000px;height:700px;border:0;visibility:hidden"; f.src = "/exam/sim.html"; t = setTimeout(end, 15000, null); document.body.appendChild(f);
}
// answers with the simulator tasks marked here; wait: some are still being marked (cb runs when each is ready)
X.simRecheck = (cfg, seed, ans, cb) => {
  const sim = cfg && cfg.prac && cfg.prac.sim; if (!sim || sim.v !== 2 || !ans) return {ans, wait: 0};
  const out = {...ans}; let wait = 0;
  X.simTasks(sim, seed).forEach(q => { const v = ans[q.id] !== undefined ? ans[q.id] : X.simKept(q.id, ans), o = X.simAns(v); if (!o || o.e !== q.e) return;
    const key = seed + "|" + q.id + "|" + v, r = done.get(key); if (r) { if (r.chk) out[q.id] = JSON.stringify({...o, k: r.k || o.k, chk: r.chk, was: r.was}); else wait++; return; }
    wait++; done.set(key, {}); line.push({q, o, key, cb}); });
  if (wait) next(); return {ans: out, wait};
};
const pts = k => Math.round(k.reduce((s, x) => s + x, 0) * 100) / 100;
X.simChkTag = (o, long) => !o || !o.chk || (o.chk === "ok" && !long) ? "" : o.chk === "ok" ? `<p class="msg ok">🔎 ${bi("أُعيد تنفيذ دائرة الطالب هنا، والدرجة مطابقة.", "The student's circuit was run again here; the points agree.")}</p>`
  : o.chk === "fix" ? (long ? `<p class="msg err">⚠️ ${bi(`أُعيد تنفيذ دائرة الطالب هنا فلم تطابق ما أرسله هاتفه: أرسل ${pts(o.was)} من 3، والمحتسب ${pts(o.k)}. راجع توصيله وقراءاته قبل اعتماد الدرجة.`, `Run again here, the student's circuit does not agree with what the phone sent: it claimed ${pts(o.was)} of 3, and ${pts(o.k)} is counted. Check the wiring and the readings before approving.`)}</p>` : `<small class="tag bad">⚠️ ${bi("لا تطابق إعادة التنفيذ", "Differs when run again")}</small>`)
  : long ? `<p class="msg">ℹ️ ${bi("تعذّر التحقق من درجة هذه المهمة هنا، فبقيت كما وصلت من هاتف الطالب. راجع توصيله بنفسك.", "The points of this task could not be checked here and stand as the phone sent them. Look at the wiring yourself.")}</p>` : `<small class="tag">ℹ️ ${bi("لم يُتحقق منها", "Not checked")}</small>`;
})();
