/* English typing-speed test (/english/, second tab): the student copies a passage, read on screen or heard sentence by sentence.
   - Topics × three passages (short, medium, long); time of 1, 2 or 3 minutes, or the whole passage.
   - The clock starts at the first key. Net speed = correct characters ÷ 5 per minute (WPM); accuracy = correct ÷ typed.
   - Reading: every letter turns green or red as it is typed. Listening: the page speaks one sentence at a time and the next one
     when the student reaches it; case and punctuation are not counted (they cannot be heard). Pasting is blocked.
   - The result: speed, accuracy, mistakes, a grade, the passage with the mistakes marked, and a history kept on this device.
   Opened by assets/english.js (window.ENType.open), which gives the page's helpers. */
(() => {
"use strict";
const T = [
  {id: "elec", icon: "⚡", ar: "أساسيات الكهرباء", en: "Electricity basics", p: [
    "Electric current is the flow of charge through a conductor. Voltage pushes the current, and resistance slows it down. Ohm's law links the three in one simple equation.",
    "A simple circuit needs a source, a load and a closed path. When the switch is open, no current flows and the lamp stays dark. Close the switch and the lamp lights at once, because the electrons now have a complete loop to follow. Copper is used for wires because it conducts well and costs little.",
    "Power tells us how fast energy is used. It equals voltage multiplied by current, and it is measured in watts. A heater of two thousand watts uses far more energy in an hour than a small lamp of ten watts. Engineers choose cable sizes, fuses and breakers from the current a load draws, so that nothing overheats. Good design keeps losses low and keeps people safe."]},
  {id: "safety", icon: "🦺", ar: "السلامة في المختبر", en: "Lab safety", p: [
    "Always switch off the supply before you change a connection. Keep your hands dry and your bench tidy. Ask the engineer when you are not sure.",
    "Before an experiment, check every lead for damage and make sure the meter is on the right range. Never wear rings or watches near live circuits. If you smell burning or see smoke, cut the power first and then tell the supervisor. Most accidents happen when people rush, so take your time.",
    "A safe laboratory depends on habits, not luck. Students should know where the emergency switch, the fire extinguisher and the first aid box are kept. Wires must never cross walkways, and liquids must stay away from the benches. When a machine is running, nobody should reach into its moving parts. At the end of the session, every supply is switched off and every tool is returned to its place."]},
  {id: "energy", icon: "☀️", ar: "الطاقة المتجددة", en: "Renewable energy", p: [
    "Solar panels turn sunlight into electricity. They work best when they face the sun and stay clean. Iraq has plenty of sunshine all year.",
    "Wind turbines use the force of moving air to spin a generator. A large turbine can supply hundreds of homes, but only when the wind blows. For this reason, renewable power is often paired with batteries that store energy for the night or for calm days. Smart grids help balance supply and demand.",
    "The world is moving from fossil fuels to cleaner sources of energy. Solar and wind farms are now cheaper to build than many new coal plants. Their main weakness is that they depend on the weather, so engineers design storage systems and flexible networks to keep the lights on. Each new project also creates jobs for electrical engineers, from design and installation to maintenance and control."]},
  {id: "comp", icon: "💻", ar: "الحاسوب والبرمجة", en: "Computers & programming", p: [
    "A program is a list of instructions that a computer follows. Good code is clear, short and easy to test. Comments explain why, not what.",
    "Variables store values that a program can change while it runs. A loop repeats a block of code, and a condition decides which path to take. When a program fails, read the error message carefully, because it usually points to the exact line that caused the problem. Testing small parts first saves a lot of time.",
    "Microcontrollers are small computers built into everyday devices such as washing machines, cars and smart meters. They read sensors, make decisions and drive motors or lamps. Students often start with an Arduino board because it is cheap and well documented. After learning the basics, they can build projects that send data over the internet and show it on a phone. Practice is the fastest way to learn."]},
  {id: "comm", icon: "📡", ar: "الاتصالات والإنترنت", en: "Communication & internet", p: [
    "A signal carries information from one place to another. It can travel through a wire, a fibre or the air. Noise makes it harder to read.",
    "Mobile phones send and receive radio waves through nearby towers. Each tower covers an area called a cell, and your call moves from one cell to the next as you travel. Higher frequencies carry more data but reach a shorter distance. That is why fast networks need many small towers close together.",
    "The internet is a huge network of networks that agree on common rules called protocols. When you open a web page, your request is split into small packets that may take different routes before they meet again at the server. Fibre optic cables carry most of this traffic under the sea and across continents, using pulses of light. Without careful engineering, none of it would arrive in the right order."]},
  {id: "mach", icon: "⚙️", ar: "المكائن الكهربائية", en: "Electrical machines", p: [
    "A motor changes electrical energy into motion. A generator does the opposite. Both depend on magnetic fields and coils of wire.",
    "The induction motor is the most common machine in industry. Its stator creates a rotating magnetic field, and the rotor follows it at a speed slightly lower than the field. This difference is called slip. The motor is simple, strong and needs very little maintenance, which is why factories prefer it.",
    "A transformer has no moving parts, yet it is one of the most useful machines in power systems. It raises the voltage for long transmission lines and lowers it again before the power reaches homes. Higher voltage means lower current, and lower current means smaller losses in the cables. Engineers test transformers for efficiency and temperature rise before they are connected to the network."]},
  {id: "uni", icon: "🎓", ar: "الحياة الجامعية", en: "University life", p: [
    "University is a new start for many students. They meet new friends, new teachers and new ideas. Good planning makes the first year easier.",
    "Most engineering students spend part of each week in the laboratory. There they test what they learned in lectures and write a report on every experiment. A clear report has an aim, a method, results and a short discussion. Teachers value honest results more than perfect numbers, so never change your readings.",
    "Success at university is not only about exams. Students who join workshops, help their classmates and read beyond the syllabus often find better jobs later. Time management matters a great deal: a weekly plan with fixed hours for study, rest and family keeps stress under control. Asking questions early, before a small problem becomes a big one, is a sign of a good engineer."]},
  {id: "daily", icon: "☕", ar: "الإنجليزية اليومية", en: "Everyday English", p: [
    "Good morning! How are you today? I am fine, thank you. Would you like a cup of tea before the lecture starts?",
    "Last weekend my family visited my grandparents in the village. We had lunch under the palm trees and talked for hours. In the evening my little brother helped my grandfather feed the sheep, while I fixed the old radio in the kitchen. It was a quiet and happy day.",
    "Learning a language takes patience, but small daily habits make a big difference. Listen to short English videos, write a few sentences about your day, and read the news in simple English. Do not worry about mistakes, because every mistake teaches you something new. After a few months, you will notice that you understand more, speak with more confidence and type much faster than before."]}
];
const LV = [["قصير", "Short"], ["متوسط", "Medium"], ["طويل", "Long"]];
const DUR = [[60, "دقيقة", "1 min"], [120, "دقيقتان", "2 min"], [180, "3 دقائق", "3 min"], [0, "النص كاملاً", "Whole passage"]];
// grades by net speed (words per minute)
const GR = [[70, "ممتاز", "Excellent", "🏆"], [55, "جيد جداً", "Very good", "🥇"], [40, "جيد", "Good", "🥈"], [25, "متوسط", "Average", "🥉"], [15, "مقبول", "Fair", "📘"], [0, "مبتدئ", "Beginner", "🌱"]];
const grade = w => GR.find(g => w >= g[0]);
const plain = s => s.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();   // what can be heard
const sents = s => s.match(/[^.!?]+[.!?]+/g) || [s];

let C, ST, timer = null;
const $ = id => document.getElementById(id);
const stop = () => { if (timer) clearInterval(timer); timer = null; window.speechSynthesis && speechSynthesis.cancel(); };
const cfg = () => { ST.ty = ST.ty || {}; ST.ty.h = Array.isArray(ST.ty.h) ? ST.ty.h : []; return ST.ty; };
const bestOf = (topic, m) => cfg().h.filter(r => (!topic || r.topic === topic) && (!m || r.m === m)).reduce((b, r) => Math.max(b, r.wpm), 0);

/* ---------- choosing a test ---------- */
function setup() {
  stop(); const bi = C.bi, esc = C.esc, y = cfg();
  y.topic = T.some(t => t.id === y.topic) ? y.topic : "elec"; y.mode = y.mode === "l" ? "l" : "r"; y.d = DUR.some(d => d[0] === y.d) ? y.d : 60; y.lv = [0, 1, 2].includes(y.lv) ? y.lv : 1;
  const seg = (k, v, a, e) => `<button type="button" class="en-seg${y[k] === v ? " on" : ""}" data-k="${k}" data-v="${v}">${bi(a, e)}</button>`;
  const best = bestOf("", "");
  C.root.innerHTML = C.tabs("t") + `<div class="ty-hero"><div><b>⌨️ ${bi("قِس سرعة كتابتك بالإنجليزية", "Measure your English typing speed")}</b>
      <p>${bi("اختر موضوعاً وطريقة: اقرأ النص وانسخه، أو استمع إليه واكتب ما تسمع. يبدأ الوقت مع أول حرف، وتظهر لك السرعة والدقة والتقدير في النهاية.", "Choose a topic and a way: read the passage and copy it, or listen and type what you hear. The clock starts with your first key; speed, accuracy and a grade come at the end.")}</p></div>
      ${best ? `<div class="ty-best"><small>${bi("أفضل سرعة لك", "Your best")}</small><b>${best}</b><small>${bi("كلمة/دقيقة", "WPM")}</small></div>` : ""}</div>
    <h3 class="ty-h">1. ${bi("الموضوع", "Topic")}</h3>
    <div class="en-grid ty-topics">${T.map(t => { const b = bestOf(t.id, ""); return `<button type="button" class="en-card${y.topic === t.id ? " on" : ""}" data-topic="${t.id}"><span class="en-ic">${t.icon}</span><b>${bi(esc(t.ar), esc(t.en))}</b><small>${b ? bi(`أفضل سرعة: ${b} كلمة/دقيقة`, `Best: ${b} WPM`) : bi("لم تُختبر بعد", "Not tried yet")}</small></button>`; }).join("")}</div>
    <h3 class="ty-h">2. ${bi("الطريقة والمدة", "Way and time")}</h3>
    <div class="en-set"><span>${bi("الطريقة", "Way")}:</span>${seg("mode", "r", "👁️ قراءة النص ونسخه", "👁️ Read and copy")}${seg("mode", "l", "🎧 الاستماع والكتابة", "🎧 Listen and type")}</div>
    <div class="en-set"><span>${bi("طول النص", "Length")}:</span>${LV.map((l, i) => seg("lv", i, l[0], l[1])).join("")}</div>
    <div class="en-set"><span>${bi("المدة", "Time")}:</span>${DUR.map(d => seg("d", d[0], d[1], d[2])).join("")}</div>
    <p><button type="button" class="tbtn" id="ty-go">▶️ ${bi("ابدأ الاختبار", "Start the test")}</button></p>
    ${y.mode === "l" && !window.speechSynthesis ? `<p class="en-warn">⚠️ ${bi("متصفحك لا يدعم النطق؛ استخدم طريقة القراءة أو افتح الصفحة في Chrome.", "Your browser cannot speak; use reading, or open the page in Chrome.")}</p>` : ""}
    ${history()}`;
  C.bindTabs();
  C.root.querySelectorAll("[data-topic]").forEach(b => b.onclick = () => { y.topic = b.dataset.topic; C.save(ST); setup(); });
  C.root.querySelectorAll(".en-seg").forEach(b => b.onclick = () => { const k = b.dataset.k; y[k] = k === "mode" ? b.dataset.v : +b.dataset.v; C.save(ST); setup(); });
  $("ty-go").onclick = () => run(T.find(t => t.id === y.topic), y.lv, y.mode, y.d);
  bindHistory();
}

/* ---------- the history of results: serial number, filters by way, topic and period, and how many are shown ---------- */
function history() {
  const bi = C.bi, h = cfg().h; if (!h.length) return "";
  return `<h3 class="ty-h">📊 ${bi("سجل نتائجي", "My results")}</h3>
    <div class="ty-f"><select id="ty-fm" aria-label="${C.ar() ? "الطريقة" : "Way"}"><option value="">${C.ar() ? "كل الطرق" : "Every way"}</option><option value="r">${C.ar() ? "القراءة" : "Reading"}</option><option value="l">${C.ar() ? "الاستماع" : "Listening"}</option></select>
      <select id="ty-ft" aria-label="${C.ar() ? "الموضوع" : "Topic"}"><option value="">${C.ar() ? "كل المواضيع" : "Every topic"}</option>${T.map(t => `<option value="${t.id}">${C.esc(C.ar() ? t.ar : t.en)}</option>`).join("")}</select>
      <select id="ty-fp" aria-label="${C.ar() ? "الفترة" : "Period"}">${[["", "كل الأوقات", "All time"], ["1", "آخر 24 ساعة", "Last 24 hours"], ["7", "آخر 7 أيام", "Last 7 days"], ["30", "آخر 30 يوماً", "Last 30 days"], ["o", "أقدم من 30 يوماً", "Older than 30 days"]].map(o => `<option value="${o[0]}">${C.ar() ? o[1] : o[2]}</option>`).join("")}</select>
      <select id="ty-fg" aria-label="${C.ar() ? "التقدير" : "Grade"}"><option value="">${C.ar() ? "كل التقديرات" : "Every grade"}</option>${GR.map(g => `<option value="${g[0]}">${g[3]} ${C.ar() ? g[1] : g[2]}</option>`).join("")}</select>
      <button type="button" class="tbtn ghost" id="ty-fc">✖ ${bi("مسح التصفية", "Clear")}</button> <small id="ty-fn"></small></div>
    <div class="tw"><table class="tbl own-f ty-tbl"><thead><tr><th>#</th><th>${bi("التاريخ", "Date")}</th><th>${bi("الموضوع", "Topic")}</th><th>${bi("الطريقة", "Way")}</th><th>${bi("السرعة (كلمة/دقيقة)", "Speed (WPM)")}</th><th>${bi("الدقة", "Accuracy")}</th><th>${bi("التقدير", "Grade")}</th></tr></thead><tbody id="ty-hb"></tbody></table></div>
    <p><button type="button" class="tbtn ghost" id="ty-clr">🗑️ ${bi("حذف السجل", "Delete the history")}</button></p>`;
}
function bindHistory() {
  if (!$("ty-hb")) return;
  const draw = () => { const m = $("ty-fm").value, t = $("ty-ft").value, p = $("ty-fp").value, g = $("ty-fg").value, now = Date.now(), all = cfg().h.slice().reverse();
    const rows = all.filter(r => (!m || r.m === m) && (!t || r.topic === t) && (!g || grade(r.wpm)[0] === +g)
      && (!p || (p === "o" ? now - r.at > 30 * 864e5 : now - r.at <= +p * 864e5)));
    $("ty-hb").innerHTML = rows.map((r, i) => { const tp = T.find(x => x.id === r.topic) || {}, gr = grade(r.wpm);
      return `<tr><td class="c">${i + 1}</td><td>${new Date(r.at).toLocaleString(C.ar() ? "ar-IQ" : "en-GB", {dateStyle: "short", timeStyle: "short"})}</td><td>${tp.icon || ""} ${C.esc(C.ar() ? tp.ar || "" : tp.en || "")}</td>
        <td>${r.m === "l" ? "🎧 " + (C.ar() ? "استماع" : "Listening") : "👁️ " + (C.ar() ? "قراءة" : "Reading")}</td><td><b>${r.wpm}</b></td><td>${r.acc}%</td><td>${gr[3]} ${C.ar() ? gr[1] : gr[2]}</td></tr>`; }).join("")
      || `<tr><td colspan="7" class="muted">${C.ar() ? "لا نتائج بهذه التصفية." : "No results with these filters."}</td></tr>`;
    $("ty-fn").textContent = C.ar() ? `يُعرض ${rows.length} من ${all.length}` : `Showing ${rows.length} of ${all.length}`; };
  ["ty-fm", "ty-ft", "ty-fp", "ty-fg"].forEach(id => $(id).onchange = draw);
  $("ty-fc").onclick = () => { ["ty-fm", "ty-ft", "ty-fp", "ty-fg"].forEach(id => $(id).value = ""); draw(); };
  $("ty-clr").onclick = () => { if (!confirm(C.ar() ? "حذف كل نتائج اختبار السرعة من هذا الجهاز؟" : "Delete every typing result on this device?")) return; cfg().h = []; C.save(ST); setup(); };
  draw();
}

/* ---------- the test ---------- */
function run(tp, lv, mode, dur) {
  stop(); const bi = C.bi, esc = C.esc, raw = tp.p[lv], listen = mode === "l";
  const target = listen ? plain(raw) : raw, S = sents(raw);
  // where each spoken sentence ends in the target, to speak the next one when the student reaches it
  const ends = []; { let acc = ""; S.forEach(s => { acc += (acc ? " " : "") + s.trim(); ends.push((listen ? plain(acc) : acc).length); }); }
  let t0 = 0, typed = "", keys = 0, slips = 0, cur = 0, over = false;
  C.root.innerHTML = `<div class="en-top"><button type="button" class="tbtn ghost" id="ty-back">→ ${bi("الاختبارات", "Tests")}</button>
      <b>${tp.icon} ${bi(esc(tp.ar), esc(tp.en))} · ${listen ? "🎧 " + bi("الاستماع", "Listening") : "👁️ " + bi("القراءة", "Reading")}</b></div>
    <div class="ty-live"><span>⏱️ <b id="ty-time">${dur ? fmt(dur) : "0:00"}</b></span><span>🚀 <b id="ty-wpm">0</b> ${bi("كلمة/دقيقة", "WPM")}</span><span>🎯 <b id="ty-acc">100</b>%</span>
      ${listen ? `<span>🗣️ ${bi("الجملة", "Sentence")} <b id="ty-sn">1</b> / ${S.length}</span>` : ""}</div>
    <div class="en-bar big"><i id="ty-prog" style="width:0%"></i></div>
    ${listen ? `<div class="ty-ctl"><button type="button" class="tbtn" id="ty-rep">🔊 ${bi("أعِد الجملة", "Repeat the sentence")}</button><button type="button" class="tbtn ghost" id="ty-slow">🐢 ${bi("ببطء", "Slowly")}</button>
        <small class="muted">${bi("الحروف الكبيرة وعلامات الترقيم لا تُحسب في الاستماع. Enter يعيد الجملة.", "Capitals and punctuation do not count when listening. Enter repeats the sentence.")}</small></div>`
      : `<div class="ty-text" id="ty-text" dir="ltr">${[...target].map((c, i) => `<span data-i="${i}">${esc(c)}</span>`).join("")}</div>`}
    <textarea id="ty-in" class="ty-in" dir="ltr" rows="4" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Type here" placeholder="${listen ? "Type what you hear…" : "Start typing here…"}"></textarea>
    <p class="muted">${bi(dur ? "يبدأ الوقت مع أول حرف، وينتهي الاختبار عند انتهاء الوقت أو النص." : "يبدأ الوقت مع أول حرف، وينتهي الاختبار حين تكمل النص.", dur ? "The clock starts with your first key; the test ends when time or the passage runs out." : "The clock starts with your first key; the test ends when you finish the passage.")}
      <button type="button" class="tbtn ghost" id="ty-end">⏹️ ${bi("إنهاء الآن", "Finish now")}</button></p>`;
  const inp = $("ty-in"), spans = listen ? [] : [...C.root.querySelectorAll("#ty-text span")];
  const say = (rate) => { const s = S[cur]; if (s) C.speak(s.trim(), rate); };
  const secs = () => t0 ? (Date.now() - t0) / 1000 : 0;
  const stats = () => { let ok = 0; for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) ok++;
    const m = Math.max(secs(), 1) / 60; return {ok, wpm: Math.round(ok / 5 / m), gross: Math.round(typed.length / 5 / m), acc: typed.length ? Math.round(ok / typed.length * 100) : 100, err: typed.length - ok, sec: Math.round(secs())}; };
  const tickUI = () => { const s = stats(); $("ty-wpm").textContent = t0 ? s.wpm : 0; $("ty-acc").textContent = s.acc;
    $("ty-time").textContent = fmt(dur ? Math.max(0, dur - Math.floor(secs())) : Math.floor(secs())); $("ty-prog").style.width = Math.min(100, typed.length / target.length * 100) + "%";
    if (dur && secs() >= dur) finish(); };
  const paint = () => { if (listen) return; spans.forEach((sp, i) => { sp.className = i < typed.length ? (typed[i] === target[i] ? "ok" : "bad") : i === typed.length ? "cur" : ""; });
    const c = spans[typed.length]; if (c && c.scrollIntoView) { const box = $("ty-text"); if (c.offsetTop > box.scrollTop + box.clientHeight - 30 || c.offsetTop < box.scrollTop) box.scrollTop = c.offsetTop - 30; } };
  inp.addEventListener("paste", e => e.preventDefault()); inp.addEventListener("drop", e => e.preventDefault());
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); if (listen) say(); } });
  inp.addEventListener("input", () => { if (over) return;
    let v = inp.value.replace(/\n/g, " "); if (listen) v = v.toLowerCase(); if (v.length > target.length) v = v.slice(0, target.length);
    if (!t0 && v.length) { t0 = Date.now(); timer = setInterval(tickUI, 250); }
    if (v.length > typed.length) { for (let i = typed.length; i < v.length; i++) { keys++; if (v[i] !== target[i]) slips++; } }   // mistakes made, even if corrected later
    typed = v; if (inp.value !== v && !listen) inp.value = v;
    if (listen && cur < S.length - 1 && typed.length >= ends[cur] - 2) { cur++; $("ty-sn").textContent = cur + 1; say(); }
    paint(); tickUI(); if (typed.length >= target.length) finish(); });
  $("ty-back").onclick = () => setup();
  $("ty-end").onclick = () => t0 ? finish() : setup();
  if (listen) { $("ty-rep").onclick = () => { say(); inp.focus(); }; $("ty-slow").onclick = () => { say(0.6); inp.focus(); }; }
  paint(); inp.focus(); C.root.scrollIntoView({block: "start"}); if (listen) setTimeout(() => say(), 300);

  function finish() { if (over) return; over = true; stop(); const s = stats(), g = grade(s.wpm), y = cfg();
    const prev = bestOf(tp.id, mode), rec = s.wpm > prev && prev > 0;
    const real = s.wpm <= 200;   // faster than any person types: pasted or typed by a program, so it is not kept
    if (typed.length >= 5 && real) { y.h.push({at: Date.now(), topic: tp.id, m: mode, lv, d: dur, wpm: s.wpm, acc: s.acc, err: s.err}); if (y.h.length > 60) y.h = y.h.slice(-60); C.save(ST); }
    const mark = [...target].map((c, i) => i >= typed.length ? `<span class="rest">${esc(c)}</span>` : typed[i] === c ? `<span class="ok">${esc(c)}</span>` : `<span class="bad" title="${esc(typed[i])}">${esc(c)}</span>`).join("");
    const tip = s.acc < 90 ? bi("الدقة أقل من 90%: أبطئ قليلاً وركّز على صحة الحروف، فالسرعة تأتي بعد الدقة.", "Accuracy is under 90%: slow down a little and aim for correct letters; speed comes after accuracy.")
      : s.wpm < 25 ? bi("ضع أصابعك على صف البداية (ASDF JKL;) وحاول ألا تنظر إلى لوحة المفاتيح.", "Keep your fingers on the home row (ASDF JKL;) and try not to look at the keyboard.")
      : s.wpm < 55 ? bi("أداء جيد. جرّب نصاً أطول أو طريقة الاستماع لتقوية التركيز.", "Good work. Try a longer passage or the listening way to build focus.")
      : bi("ممتاز! جرّب الاستماع بسرعة نطق سريعة لتحدٍّ أكبر.", "Excellent! Try listening at a fast speaking speed for a bigger challenge.");
    C.root.innerHTML = `<div class="en-top"><button type="button" class="tbtn ghost" id="ty-back">→ ${bi("الاختبارات", "Tests")}</button><b>${tp.icon} ${bi(esc(tp.ar), esc(tp.en))}</b></div>
      <div class="ty-res"><div class="ty-big"><span>${g[3]}</span><b>${s.wpm}</b><small>${bi("كلمة في الدقيقة", "words per minute")}</small><em>${bi(g[1], g[2])}</em></div>
        <div class="ty-kpi">
          <div><small>${bi("الدقة", "Accuracy")}</small><b>${s.acc}%</b></div>
          <div><small>${bi("السرعة الإجمالية", "Gross speed")}</small><b>${s.gross}</b></div>
          <div><small>${bi("أخطاء باقية", "Errors left")}</small><b>${s.err}</b></div>
          <div><small>${bi("أخطاء أثناء الكتابة", "Slips while typing")}</small><b>${slips}</b></div>
          <div><small>${bi("الوقت", "Time")}</small><b>${fmt(s.sec)}</b></div>
          <div><small>${bi("الحروف المكتوبة", "Characters typed")}</small><b>${typed.length} / ${target.length}</b></div></div></div>
      ${real ? "" : `<p class="en-warn">⚠️ ${bi("هذه السرعة أعلى مما يكتبه إنسان، فلم تُحفظ في سجلك.", "This speed is beyond human typing, so it was not saved.")}</p>`}
      ${rec && real ? `<p class="en-good">🎉 ${bi(`رقم قياسي جديد لك في هذا الموضوع! (السابق ${prev})`, `A new record for you on this topic! (was ${prev})`)}</p>` : ""}
      <p class="msg">💡 ${tip}</p>
      <h3 class="ty-h">${bi("النص وأخطاؤك", "The passage and your mistakes")}</h3><div class="ty-text ty-done" dir="ltr">${mark}</div>
      ${listen ? `<p class="muted" dir="ltr" style="text-align:left">${esc(raw)}</p>` : ""}
      <p class="ty-ctl"><button type="button" class="tbtn" id="ty-again">🔁 ${bi("أعِد الاختبار", "Try again")}</button><button type="button" class="tbtn ghost" id="ty-next">➡️ ${bi("نص آخر", "Another passage")}</button><button type="button" class="tbtn ghost" id="ty-home">📊 ${bi("الاختبارات والسجل", "Tests and history")}</button></p>`;
    $("ty-back").onclick = $("ty-home").onclick = () => setup(); C.root.scrollIntoView({block: "start"});
    $("ty-again").onclick = () => run(tp, lv, mode, dur);
    $("ty-next").onclick = () => run(tp, (lv + 1) % tp.p.length, mode, dur);
  }
}
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

window.ENType = {open(ctx) { C = ctx; ST = ctx.st(); setup(); }, topics: T, plain, grade};
})();
