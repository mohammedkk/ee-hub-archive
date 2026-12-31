/* The teacher's dashboard marks the simulator tasks itself: the points a student's phone sends are only a claim. The same simulator is
   opened out of sight on the answer, every recorded reading is taken again on the wiring it was recorded on, and the points come from that.
   chk on an answer: ok (the same), fix (corrected here), old (sent without the circuits of its readings; safe: the points that
   could be proved here), err (the simulator could not run it). The last two are never marked by themselves: the teacher decides. */
(() => {
const X = window.EXAM, bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`, done = new Map(), line = []; let busy = 0, dead = 0;
// a busy computer may not open the simulator in time: the answer goes back to the end of the line and is given longer. When three in a
// row never opened at all, the simulator cannot be reached and the rest are not kept waiting for it
X.simWaits = [15000, 30000, 45000];
const claim = o => o.k.slice(0, 3).map(x => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0));
function next() {
  if (busy || !line.length) return; busy = 1; const job = line.shift(), {q, o, key, cb, n} = job, f = document.createElement("iframe"); let t = null;
  const end = r => { if (!busy || !f.isConnected) return; clearTimeout(t); f.remove(); busy = 0;
    if (r === undefined) { dead++; if (n < X.simWaits.length - 1 && dead < 3) { line.push({...job, n: n + 1}); return next(); } } else dead = 0;
    done.set(key, !r || !Array.isArray(r.k) || !r.k.every(Number.isFinite) ? {chk: "err", late: r === undefined, cb} : r.un ? {chk: "old", safe: r.k.map((x, i) => Math.min(x, claim(o)[i]))} : r.k.every((x, i) => Math.abs(x - claim(o)[i]) < 0.011) ? {chk: "ok"} : {chk: "fix", k: r.k, was: claim(o), bad: r.bad});
    cb(); next(); };
  f.MHKSIM = {q, state: o, view: 1, judged: r => setTimeout(end, 0, r || null)}; f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
  f.style.cssText = "position:fixed;left:-3000px;top:0;width:1000px;height:700px;border:0;visibility:hidden"; f.src = "/exam/sim.html"; t = setTimeout(end, X.simWaits[n]); document.body.appendChild(f);
}
// answers with the simulator tasks marked here; wait: some are still being marked (cb runs when each is ready)
X.simRecheck = (cfg, seed, ans, cb) => {
  const sim = cfg && cfg.prac && cfg.prac.sim; if (!sim || sim.v !== 2 || !ans) return {ans, wait: 0};
  const out = {...ans}; let wait = 0;
  X.simTasks(sim, seed).forEach(q => { const v = ans[q.id] !== undefined ? ans[q.id] : X.simKept(q.id, ans), o = X.simAns(v); if (!o || o.e !== q.e) return;
    const key = seed + "|" + q.id + "|" + v, r = done.get(key); if (r) { if (r.chk) out[q.id] = JSON.stringify({...o, k: r.k || o.k, chk: r.chk, was: r.was, safe: r.safe}); else wait++; return; }
    wait++; done.set(key, {}); line.push({q, o, key, cb, n: 0}); });
  if (wait) next(); return {ans: out, wait};
};
// run again what could not be checked: by the teacher's button, and by itself when the connection returns
X.simRetry = late => { const L = [...done].filter(([, r]) => r.chk === "err" && (!late || r.late)); dead = 0; L.forEach(([k]) => done.delete(k)); new Set(L.map(([, r]) => r.cb)).forEach(f => f()); return L.length; };
addEventListener("online", () => X.simRetry(1));
// the simulator tasks of a paper that claim points nobody could check
X.simOpen = ans => Object.keys(ans || {}).filter(id => /^sim-\d+$/.test(id)).map(id => ({id, o: X.simAns(ans[id])})).filter(({o}) => o && (o.chk === "old" || o.chk === "err") && claim(o).some(x => x > 0));
// the same answers with only what was proved here; null when nothing could be run at all
X.simProved = ans => { const L = X.simOpen(ans); if (!L.length || L.some(({o}) => !o.safe)) return null; const out = {...ans}; L.forEach(({id, o}) => { out[id] = JSON.stringify({...o, k: o.safe}); }); return out; };
const pts = k => Math.round(k.reduce((s, x) => s + x, 0) * 100) / 100;
X.simChkTag = (o, long) => !o || !o.chk || (o.chk === "ok" && !long) ? "" : o.chk === "ok" ? `<p class="msg ok">🔎 ${bi("أُعيد تنفيذ دائرة الطالب هنا، والدرجة مطابقة.", "The student's circuit was run again here; the points agree.")}</p>`
  : o.chk === "fix" ? (long ? `<p class="msg err">⚠️ ${bi(`أُعيد تنفيذ دائرة الطالب هنا فلم تطابق ما أرسله هاتفه: أرسل ${pts(o.was)} من 3، والمحتسب ${pts(o.k)}. راجع توصيله وقراءاته قبل اعتماد الدرجة.`, `Run again here, the student's circuit does not agree with what the phone sent: it claimed ${pts(o.was)} of 3, and ${pts(o.k)} is counted. Check the wiring and the readings before approving.`)}</p>` : `<small class="tag bad">⚠️ ${bi("لا تطابق إعادة التنفيذ", "Differs when run again")}</small>`)
  : long ? `<p class="msg">ℹ️ ${bi("تعذّر التحقق من درجة هذه المهمة هنا، فالنقاط الظاهرة كما وصلت من هاتف الطالب. راجع توصيله بنفسك قبل اعتمادها.", "The points of this task could not be checked here and are shown as the phone sent them. Look at the wiring yourself before approving.")}</p>${o.chk === "err" ? `<button class="btn ghost" type="button" data-simre style="min-height:44px">🔄 ${bi("إعادة التحقق", "Check again")}</button>` : ""}` : `<small class="tag">ℹ️ ${bi("لم يُتحقق منها", "Not checked")}</small>`;
})();
