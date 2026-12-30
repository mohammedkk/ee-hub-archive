/* The simulator tasks on the teacher's side: every task that can come is listed and tried before the exam, exactly as the student gets it
   (nothing is saved), and after the exam the class's work is read by skill: the circuit, the settings, the readings. */
(() => {
const X = window.EXAM, esc = X.esc, bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`, num = x => Math.round(x * 100) / 100;
const box = (cls, html) => { const d = document.createElement("dialog"); d.className = "simt " + cls; d.innerHTML = `<button type="button" class="simt-x" data-x aria-label="إغلاق | Close">✕</button>` + html; document.body.appendChild(d);
  d.querySelector("[data-x]").onclick = () => d.close(); d.addEventListener("close", () => d.remove()); d.showModal(); return d; };
// one task of the list with values of its own, as the exam draws it for a student
const draw = (lab, t, m) => X.simTasks({v: 2, lab, k: 12, m, x: [t.x]}, "try:" + Math.random()).find(q => q.e === t.e);

X.simBrowse = (lab, pool, m) => {
  const S = X.SIM[lab]; if (!S || !pool.length) return;
  const d = box("simt-list", `<h3>🧪 ${bi("مهام المحاكي التي قد تأتي للطالب", "Simulator tasks a student may get")} (${pool.length})</h3>
    <p class="lead">${bi(`${esc(S.name[0])}. يختار النظام المهام لكل طالب من هذه القائمة، وتتغيّر قيم أغلبها أو مفاتيحها من طالب إلى آخر. جرّب أي مهمة كما يراها الطالب، ولا يُحفظ شيء.`, `${esc(S.name[1])}. Each student's tasks are drawn from this list, most with values or switches of their own. Try any of them as the student sees it; nothing is saved.`)}</p>
    <div style="overflow-x:auto" tabindex="0"><table class="tbl"><thead><tr><th>${bi("التجربة", "Exp.")}</th><th>${bi("المهمة", "Task")}</th><th>${bi("تتغيّر بين الطلاب", "Varies")}</th><th>${bi("التجربة العملية", "Try")}</th></tr></thead><tbody>${pool.map((t, i) => { const q = draw(lab, t, m), v = S.lab === "dig" || Object.values(q.set).length && Object.values(t.vary || {}).some(a => a.length > 1);
      return `<tr><td>${esc(t.x)}</td><td style="min-width:240px">${bi(X.rtlHTML(q.t), esc(q.te))}</td><td>${v ? bi("نعم", "Yes") : bi("لا", "No")}</td><td><button type="button" class="btn" data-try="${i}" style="min-height:44px">▶️ ${bi("تجربة", "Try")}</button></td></tr>`; }).join("")}</tbody></table></div>`);
  d.addEventListener("click", e => { const b = e.target.closest("[data-try]"); if (b) X.simTry(draw(lab, pool[+b.dataset.try], m)); });
};
X.simTry = q => {
  const N = X.SIM_K[q.lab], d = box("simt-run", `<div class="simt-bar"><b>🧪 ${bi("تجربة المهمة كما يراها الطالب", "The task as the student sees it")}</b><button type="button" class="btn green" data-mark>📊 ${bi("احسب الدرجة الآن", "Mark it now")}</button></div><div class="simt-res" role="status" hidden></div>`);
  const f = document.createElement("iframe"); f.title = "simulator"; f.MHKSIM = {q, state: null, saved() {}}; f.src = "/exam/sim.html"; d.appendChild(f);
  d.querySelector("[data-mark]").onclick = () => { const xm = f.contentWindow && f.contentWindow.MHKXM, v = xm && xm.finish && xm.finish(), o = X.simAns(v), r = d.querySelector(".simt-res"); r.hidden = false;
    r.innerHTML = o ? `<b>${bi("الدرجة", "Mark")}: <span dir="ltr">${X.gradeOne(q, v)} / ${q.pt}</span></b> ${N.map((n, i) => `<span>${o.k[i] >= 1 ? "✅" : o.k[i] > 0 ? "🟡" : "❌"} ${bi(...n)} <b dir="ltr">${num(+o.k[i] || 0)}</b></span>`).join("")}` : bi("لم يكتمل فتح المحاكي بعد.", "The simulator has not opened yet."); };
};

// papers: [{uid, ans}] marked; for each task: how many had it, did not do it, and the share of the points earned on each skill
X.simSkills = (cfg, sid, papers) => {
  const sim = cfg && cfg.prac && cfg.prac.sim, G = {}; if (!sim || sim.v !== 2 || !X.SIM[sim.lab]) return [];
  papers.forEach(p => { if (!p.uid) return; X.simTasks(sim, sid + ":" + p.uid).forEach(q => { const o = X.simAns((p.ans || {})[q.id]), g = G[q.e] = G[q.e] || {e: q.e, x: q.x, n: 0, none: 0, k: [0, 0, 0], full: 0, lab: q.lab};
    g.n++; if (!o) { g.none++; return; } const k = o.k.slice(0, 3).map(v => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0)); k.forEach((v, i) => { g.k[i] += v; }); if (k.length === 3 && k.every(v => v >= 0.995)) g.full++; }); });
  return Object.values(G).map(g => ({...g, k: g.k.map(v => Math.round(v / g.n * 100)), t: X.SIM[sim.lab].tasks.find(t => t.e === g.e)})).sort((a, b) => (a.k[0] + a.k[1] + a.k[2]) - (b.k[0] + b.k[1] + b.k[2]) || a.x - b.x);
};
const TIP = {fund: [["راجع معهم قراءة المخطط وتتبّع الدائرة من الطرف الموجب إلى السالب.", "Go over reading the diagram and following the circuit from plus to minus."], ["راجع معهم اختيار تدريج الملتيميتر ومدخله، وضبط جهد المجهز قبل تشغيل OUTPUT.", "Go over the multimeter's range and input, and setting the supply before OUTPUT."], ["ذكّرهم بتسجيل القراءة بعد استقرارها وقبل رفع الأسلاك.", "Remind them to record the reading once it settles, before removing cords."]],
  dig: [["راجع معهم ترتيب أطراف الدائرة المتكاملة وتوصيل المداخل والمخارج.", "Go over the IC's pin order and wiring the inputs and outputs."], ["ذكّرهم بتغذية كل دائرة متكاملة: VCC وGND قبل التجربة.", "Remind them to supply every IC: VCC and GND before the test."], ["ذكّرهم بتسجيل كل حالات جدول الحقيقة، لا بعضها.", "Remind them to record every row of the truth table."]]};
const range = t => X.rtlHTML(String(t.ar).replace(/\{(\w+)\}/g, (_, k) => { const v = (t.vary || {})[k]; return v ? (v.length > 1 ? `${Math.min(...v)}–${Math.max(...v)}` : v[0]) : k; }));
X.simSkillsHTML = (L, open) => {
  if (!L.length) return ""; const lab = L[0].lab, N = X.SIM_K[lab], n = L.reduce((s, g) => s + g.n, 0), all = [0, 1, 2].map(i => Math.round(L.reduce((s, g) => s + g.k[i] * g.n, 0) / n)), w = all.indexOf(Math.min(...all)), c = v => `<td dir="ltr" class="simt-c" style="--v:${v}%">${v}%</td>`;
  return `<details${open ? " open" : ""} id="s-skills"><summary>🧪 ${bi("تحليل مهارات المحاكي", "Simulator skills")} (${L.length})</summary>
    <div class="meta" style="margin:8px 0">${N.map((a, i) => `<div><span>${bi(...a)}</span><b dir="ltr">${all[i]}%</b></div>`).join("")}</div>
    ${all[w] < 80 && Math.max(...all) - all[w] < 5 ? `<p class="msg">${bi("نتائج المهارات الثلاث متقاربة، ولا توجد مهارة أضعف من غيرها بوضوح.", "The three skills are close; none is clearly the weakest.")}</p>` : all[w] < 80 ? `<p class="msg">💡 ${bi(`أضعف مهارة عند الطلاب: ${N[w][0]} (${all[w]}%). ${TIP[lab][w][0]}`, `The weakest skill: ${N[w][1]} (${all[w]}%). ${TIP[lab][w][1]}`)}</p>` : `<p class="msg ok">${bi("المهارات الثلاث جيدة عند أغلب الطلاب.", "All three skills are good for most students.")}</p>`}
    <div style="overflow-x:auto" tabindex="0"><table class="tbl"><thead><tr><th>${bi("المهمة", "Task")}</th><th>${bi("التجربة", "Exp.")}</th><th>${bi("الطلاب", "Students")}</th><th>${bi("لم ينفّذوها", "Not done")}</th>${N.map(a => `<th>${bi(...a)}</th>`).join("")}<th>${bi("الدرجة الكاملة", "Full mark")}</th></tr></thead><tbody>${L.map(g => `<tr><td style="min-width:240px">${bi(range(g.t), esc(String(g.t.en).replace(/\{(\w+)\}/g, "$1")))}</td><td>${esc(g.x)}</td><td>${g.n}</td><td>${g.none}</td>${g.k.map(c).join("")}<td>${g.full}</td></tr>`).join("")}</tbody></table></div></details>`;
};
})();
