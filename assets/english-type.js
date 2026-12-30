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
/* the exam project keeps the certificates (typingCerts in firestore.exam.rules), so anyone can check one by its code */
const EXAMCFG = {apiKey: "AIzaSyC3b99ygVIeJUlly9amj1MCodZhj5eA4iA", authDomain: "exam-test2026.firebaseapp.com", projectId: "exam-test2026", storageBucket: "exam-test2026.firebasestorage.app", messagingSenderId: "150655928165", appId: "1:150655928165:web:cfb84e17d973b42aac038c"};
const exApp = () => { const fb = window.firebase; if (!fb || !fb.firestore) return null; try { return fb.app("exam"); } catch (e) { try { return fb.initializeApp(EXAMCFG, "exam"); } catch (x) { return null; } } };
const authUser = ex => new Promise(res => { if (!ex) return res(null); const a = ex.auth(); if (a.currentUser) return res(a.currentUser); const off = a.onAuthStateChanged(u => { off(); res(u); }); setTimeout(() => res(a.currentUser), 4000); });
const newId = () => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint8Array(10); crypto.getRandomValues(b); return [...b].map(x => A[x % A.length]).join(""); };
const VURL = id => `https://mohammedkk.github.io/english/?cert=${id}`;
// a QR code of the checking link, drawn by a small library loaded only when a certificate is printed
const qr = url => new Promise(res => { const draw = () => { try { const q = window.qrcode(0, "M"); q.addData(url); q.make(); res(q.createSvgTag({cellSize: 3, margin: 0, scalable: true})); } catch (e) { res(""); } };
  if (window.qrcode) return draw(); const sc = document.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"; sc.onload = draw; sc.onerror = () => res(""); document.head.append(sc); setTimeout(() => res(""), 6000); });
const $ = id => document.getElementById(id);
const stop = () => { if (timer) clearInterval(timer); timer = null; window.speechSynthesis && speechSynthesis.cancel(); };
const cfg = () => { ST.ty = ST.ty || {}; ST.ty.h = Array.isArray(ST.ty.h) ? ST.ty.h : []; return ST.ty; };
/* every key the student was asked to type, and how often it went wrong, across all tests: the weakest keys get their own drill */
const keyStat = (c, bad) => { c = String(c).toLowerCase(); if (!/[a-z0-9',.?!]/.test(c)) return; const k = cfg().k = cfg().k || {}, e = k[c] = k[c] || [0, 0]; e[0]++; if (bad) e[1]++; };
const weak = () => Object.entries(cfg().k || {}).filter(([, e]) => e[0] >= 6 && e[1] >= 2).map(([c, e]) => [c, Math.round(e[1] / e[0] * 100)]).filter(x => x[1] >= 8).sort((a, b) => b[1] - a[1]).slice(0, 6);
// a drill of real words from the passages that hold the weakest keys, about 30 words
const drill = keys => { const words = [...new Set(T.flatMap(t => t.p.join(" ").toLowerCase().match(/[a-z']+/g) || []))].filter(w => w.length > 2 && keys.some(k => w.includes(k)));
  const out = []; for (let i = 0; i < 30 && words.length; i++) out.push(words[Math.floor(Math.random() * words.length)]); return out.join(" ") + "."; };
const OWN = {id: "own", icon: "✍️", ar: "نصّي الخاص", en: "My own text"};
const tpOf = id => T.find(t => t.id === id) || (id === "weak" ? {id: "weak", icon: "🎯", ar: "تدريب الحروف الضعيفة", en: "Weak keys drill"} : id === "own" ? OWN : {icon: "", ar: "", en: ""});
// a passage the student brings (a paragraph from a lecture or an article), cleaned to plain typeable English, up to 1200 characters
const clean = t => String(t || "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/[^\x20-\x7e\n]/g, "").replace(/\s+/g, " ").trim().slice(0, 1200);
const bestOf = (topic, m) => cfg().h.filter(r => (!topic || r.topic === topic) && (!m || r.m === m)).reduce((b, r) => Math.max(b, r.wpm), 0);

/* ---------- choosing a test ---------- */
function setup() {
  stop(); const bi = C.bi, esc = C.esc, y = cfg();
  y.topic = T.some(t => t.id === y.topic) || y.topic === "own" ? y.topic : "elec"; if (y.kb !== 0 && y.kb !== 1) y.kb = C.TOUCH ? 0 : 1; y.mode = y.mode === "l" ? "l" : "r"; y.d = DUR.some(d => d[0] === y.d) ? y.d : 60; y.lv = [0, 1, 2].includes(y.lv) ? y.lv : 1;
  const seg = (k, v, a, e) => `<button type="button" class="en-seg${y[k] === v ? " on" : ""}" data-k="${k}" data-v="${v}">${bi(a, e)}</button>`;
  const best = bestOf("", "");
  C.root.innerHTML = C.tabs("t") + `<div class="ty-hero"><div><b>⌨️ ${bi("قِس سرعة كتابتك بالإنجليزية", "Measure your English typing speed")}</b>
      <p>${bi("اختر موضوعاً وطريقة: اقرأ النص وانسخه، أو استمع إليه واكتب ما تسمع. يبدأ الوقت مع أول حرف، وتظهر لك السرعة والدقة والتقدير في النهاية.", "Choose a topic and a way: read the passage and copy it, or listen and type what you hear. The clock starts with your first key; speed, accuracy and a grade come at the end.")}</p></div>
      ${best ? `<div class="ty-best"><small>${bi("أفضل سرعة لك", "Your best")}</small><b>${best}</b><small>${bi("كلمة/دقيقة", "WPM")}</small></div>` : ""}</div>
    <h3 class="ty-h">1. ${bi("الموضوع", "Topic")}</h3>
    <div class="en-grid ty-topics">${T.map(t => { const b = bestOf(t.id, ""); return `<button type="button" class="en-card${y.topic === t.id ? " on" : ""}" data-topic="${t.id}"><span class="en-ic">${t.icon}</span><b>${bi(esc(t.ar), esc(t.en))}</b><small>${b ? bi(`أفضل سرعة: ${b} كلمة/دقيقة`, `Best: ${b} WPM`) : bi("لم تُختبر بعد", "Not tried yet")}</small></button>`; }).join("")}
      <button type="button" class="en-card${y.topic === "own" ? " on" : ""}" data-topic="own"><span class="en-ic">✍️</span><b>${bi("نصّي الخاص", "My own text")}</b><small>${bi("الصق فقرة من محاضرة أو مقال وتدرّب عليها", "Paste a paragraph from a lecture or article")}</small></button></div>
    ${y.topic === "own" ? `<textarea id="ty-own" class="ty-in" dir="ltr" rows="4" maxlength="1500" placeholder="Paste or write an English paragraph here (up to 1200 characters)…">${esc(y.own || "")}</textarea><small class="muted" id="ty-ownn"></small>` : ""}
    <h3 class="ty-h">2. ${bi("الطريقة والمدة", "Way and time")}</h3>
    <div class="en-set"><span>${bi("الطريقة", "Way")}:</span>${seg("mode", "r", "👁️ قراءة النص ونسخه", "👁️ Read and copy")}${seg("mode", "l", "🎧 الاستماع والكتابة", "🎧 Listen and type")}</div>
    <div class="en-set"><span>${bi("طول النص", "Length")}:</span>${LV.map((l, i) => seg("lv", i, l[0], l[1])).join("")}</div>
    <div class="en-set"><span>${bi("المدة", "Time")}:</span>${DUR.map(d => seg("d", d[0], d[1], d[2])).join("")}</div>
    <div class="en-set"><span>${bi("دليل لوحة المفاتيح", "Keyboard guide")}:</span>${seg("kb", 1, "⌨️ يظهر الزر التالي", "⌨️ Show the next key")}${seg("kb", 0, "إخفاء", "Hide")}</div>
    <p><button type="button" class="tbtn" id="ty-go">▶️ ${bi("ابدأ الاختبار", "Start the test")}</button></p>
    ${weakBox()}${chart()}<div id="ty-hon"></div>
    ${y.mode === "l" && !window.speechSynthesis ? `<p class="en-warn">⚠️ ${bi("متصفحك لا يدعم النطق؛ استخدم طريقة القراءة أو افتح الصفحة في Chrome.", "Your browser cannot speak; use reading, or open the page in Chrome.")}</p>` : ""}
    ${history()}`;
  C.bindTabs();
  C.root.querySelectorAll("[data-topic]").forEach(b => b.onclick = () => { y.topic = b.dataset.topic; C.save(ST); setup(); });
  C.root.querySelectorAll(".en-seg").forEach(b => b.onclick = () => { const k = b.dataset.k; y[k] = k === "mode" ? b.dataset.v : +b.dataset.v; C.save(ST); setup(); });
  const own = $("ty-own"); if (own) { const n = () => { $("ty-ownn").textContent = (C.ar() ? "عدد الحروف بعد التنظيف: " : "Characters after cleaning: ") + clean(own.value).length + " / 1200"; }; own.oninput = () => { y.own = own.value.slice(0, 1500); C.save(ST); n(); }; n(); }
  $("ty-go").onclick = () => { if (y.topic === "own") { const t = clean(y.own); if (t.length < 20) { alert(C.ar() ? "اكتب أو الصق نصاً إنجليزياً من 20 حرفاً على الأقل." : "Write or paste an English text of at least 20 characters."); return; } return run({...OWN, p: [t]}, 0, y.mode, y.d); }
    run(T.find(t => t.id === y.topic), y.lv, y.mode, y.d); };
  const wk = $("ty-weak"); if (wk) wk.onclick = () => { const k = weak().map(x => x[0]); run({...tpOf("weak"), p: [drill(k)]}, 0, "r", 0); };
  bindHistory(); honour();
}

/* the honour board: the best certificates of those who chose to show their name, one line a person (their best), for signed-in people */
async function honour() { const box = $("ty-hon"), bi = C.bi, esc = C.esc; if (!box) return; const ex = exApp(), u = await authUser(ex); if (!$("ty-hon")) return;
  const head = `<h3 class="ty-h">🏆 ${bi("لوحة شرف اختبار السرعة", "Typing test honour board")}</h3>`;
  if (!u) { box.innerHTML = head + `<p class="muted">${bi("سجّل الدخول لترى لوحة الشرف. يظهر فيها من نال شهادة موثّقة واختار عرض اسمه.", "Sign in to see the honour board: certified students who chose to show their name.")}</p>`; return; }
  let L = []; try { const q = await ex.firestore().collection("typingCerts").where("pub", "==", true).orderBy("wpm", "desc").limit(20).get(); L = q.docs.map(d => d.data()); } catch (e) { box.innerHTML = ""; return; }
  const seen = new Set(); L = L.filter(c => !seen.has(c.uid) && seen.add(c.uid));
  if (!L.length) { box.innerHTML = head + `<p class="muted">${bi("لا أحد في اللوحة بعد. انل شهادة موثّقة واختر عرض اسمك لتكون الأول!", "Nobody yet. Earn a certified result and choose to show your name to be the first!")}</p>`; return; }
  box.innerHTML = head + `<div class="ty-f"><select id="ty-hm"><option value="">${C.ar() ? "كل الطرق" : "Every way"}</option><option value="r">${C.ar() ? "القراءة" : "Reading"}</option><option value="l">${C.ar() ? "الاستماع" : "Listening"}</option></select>
      <select id="ty-hp">${[["", "كل الأوقات", "All time"], ["7", "آخر 7 أيام", "Last 7 days"], ["30", "آخر 30 يوماً", "Last 30 days"], ["90", "آخر 3 أشهر", "Last 3 months"]].map(o => `<option value="${o[0]}">${C.ar() ? o[1] : o[2]}</option>`).join("")}</select>
      <select id="ty-hg"><option value="">${C.ar() ? "كل التقديرات" : "Every grade"}</option>${GR.map(g => `<option value="${g[0]}">${g[3]} ${C.ar() ? g[1] : g[2]}</option>`).join("")}</select>
      <button type="button" class="tbtn ghost" id="ty-hc">✖ ${bi("مسح التصفية", "Clear")}</button> <small id="ty-hn"></small></div>
    <div class="tw"><table class="tbl own-f ty-tbl"><thead><tr><th>#</th><th>${bi("الاسم", "Name")}</th><th>${bi("السرعة (كلمة/دقيقة)", "Speed (WPM)")}</th><th>${bi("الدقة", "Accuracy")}</th><th>${bi("التقدير", "Grade")}</th><th>${bi("الموضوع والطريقة", "Topic and way")}</th><th>${bi("التاريخ", "Date")}</th></tr></thead><tbody id="ty-hb2"></tbody></table></div>`;
  const draw = () => { const m = $("ty-hm").value, p = +$("ty-hp").value, g = $("ty-hg").value, now = Date.now();
    const R = L.filter(c => (!m || c.mode === m) && (!g || grade(c.wpm)[0] === +g) && (!p || (c.at && c.at.toMillis && now - c.at.toMillis() <= p * 864e5)));
    $("ty-hb2").innerHTML = R.map((c, i) => { const tp = tpOf(c.topic), gr = grade(c.wpm), mine = c.uid === u.uid;
      return `<tr${mine ? ' class="ty-me"' : ""}><td class="c">${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td><td>${esc(c.name)}${mine ? ` <small>(${C.ar() ? "أنت" : "you"})</small>` : ""}</td><td><b>${c.wpm}</b></td><td>${c.acc}%</td><td>${gr[3]} ${C.ar() ? gr[1] : gr[2]}</td>
        <td>${tp.icon || ""} ${esc(C.ar() ? tp.ar || "" : tp.en || "")} · ${c.mode === "l" ? "🎧" : "👁️"}</td><td>${c.at && c.at.toDate ? c.at.toDate().toLocaleDateString(C.ar() ? "ar-IQ" : "en-GB") : ""}</td></tr>`; }).join("")
      || `<tr><td colspan="7" class="muted">${C.ar() ? "لا نتائج بهذه التصفية." : "No results with these filters."}</td></tr>`;
    $("ty-hn").textContent = C.ar() ? `يُعرض ${R.length} من ${L.length}` : `Showing ${R.length} of ${L.length}`; };
  ["ty-hm", "ty-hp", "ty-hg"].forEach(id => $(id).onchange = draw); $("ty-hc").onclick = () => { ["ty-hm", "ty-hp", "ty-hg"].forEach(id => $(id).value = ""); draw(); }; draw(); }

/* the weakest keys, with a drill made of them */
function weakBox() { const w = weak(), bi = C.bi; if (!w.length) return "";
  return `<div class="ty-weak"><b>🎯 ${bi("الحروف التي تخطئ فيها أكثر", "The keys you miss most")}</b><div>${w.map(([c, r]) => `<span class="ty-key">${C.esc(c)}<small>${r}%</small></span>`).join("")}</div>
    <button type="button" class="tbtn" id="ty-weak">${bi("تدريب على هذه الحروف", "Drill these keys")}</button></div>`; }
/* the speed of the last twenty results, as a line */
function chart() { const h = cfg().h.slice(-20), bi = C.bi; if (h.length < 2) return "";
  const W = 600, H = 120, mx = Math.max(40, ...h.map(r => r.wpm)) * 1.1, x = i => 20 + i * (W - 40) / (h.length - 1), yv = v => H - 18 - v / mx * (H - 36);
  const pts = h.map((r, i) => `${x(i).toFixed(1)},${yv(r.wpm).toFixed(1)}`).join(" ");
  return `<h3 class="ty-h">📈 ${bi("تطوّر سرعتك (آخر النتائج)", "Your speed over time (latest results)")}</h3>
    <svg class="ty-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${C.ar() ? "منحني السرعة" : "Speed chart"}"><polyline points="20,${H - 18} ${W - 20},${H - 18}" class="ax"/>
      <polygon points="${x(0)},${H - 18} ${pts} ${x(h.length - 1)},${H - 18}" class="ar"/><polyline points="${pts}" class="ln"/>
      ${h.map((r, i) => `<circle cx="${x(i).toFixed(1)}" cy="${yv(r.wpm).toFixed(1)}" r="3.5"><title>${r.wpm} WPM · ${r.acc}%</title></circle>`).join("")}
      <text x="${x(h.length - 1)}" y="${yv(h[h.length - 1].wpm) - 8}" text-anchor="middle">${h[h.length - 1].wpm}</text></svg>`; }

/* ---------- the history of results: serial number, filters by way, topic and period, and how many are shown ---------- */
function history() {
  const bi = C.bi, h = cfg().h; if (!h.length) return "";
  return `<h3 class="ty-h">📊 ${bi("سجل نتائجي", "My results")}</h3>
    <div class="ty-f"><select id="ty-fm" aria-label="${C.ar() ? "الطريقة" : "Way"}"><option value="">${C.ar() ? "كل الطرق" : "Every way"}</option><option value="r">${C.ar() ? "القراءة" : "Reading"}</option><option value="l">${C.ar() ? "الاستماع" : "Listening"}</option></select>
      <select id="ty-ft" aria-label="${C.ar() ? "الموضوع" : "Topic"}"><option value="">${C.ar() ? "كل المواضيع" : "Every topic"}</option>${T.concat([tpOf("weak"), OWN]).map(t => `<option value="${t.id}">${C.esc(C.ar() ? t.ar : t.en)}</option>`).join("")}</select>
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
    $("ty-hb").innerHTML = rows.map((r, i) => { const tp = tpOf(r.topic), gr = grade(r.wpm);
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
    ${!listen && cfg().kb === 1 && !C.TOUCH ? kbHtml() : ""}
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
  const paint = () => { if (listen) return; kbShow(typed.length < target.length ? target[typed.length] : null, C.ar()); spans.forEach((sp, i) => { sp.className = i < typed.length ? (typed[i] === target[i] ? "ok" : "bad") : i === typed.length ? "cur" : ""; });
    const c = spans[typed.length]; if (c && c.scrollIntoView) { const box = $("ty-text"); if (c.offsetTop > box.scrollTop + box.clientHeight - 30 || c.offsetTop < box.scrollTop) box.scrollTop = c.offsetTop - 30; } };
  inp.addEventListener("paste", e => e.preventDefault()); inp.addEventListener("drop", e => e.preventDefault());
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); if (listen) say(); } });
  inp.addEventListener("input", () => { if (over) return;
    let v = inp.value.replace(/\n/g, " "); if (listen) v = v.toLowerCase(); if (v.length > target.length) v = v.slice(0, target.length);
    if (!t0 && v.length) { t0 = Date.now(); timer = setInterval(tickUI, 250); }
    if (v.length > typed.length) { for (let i = typed.length; i < v.length; i++) { keys++; const bad = v[i] !== target[i]; if (bad) slips++; keyStat(target[i], bad); } }   // mistakes made, even if corrected later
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
      ${real && dur >= 60 && s.sec >= 45 && s.wpm >= 15 && s.acc >= 85 ? `<div class="ty-certask">🎓 <b>${bi("تستحق شهادة سرعة الكتابة", "You earned a typing speed certificate")}</b>
        <span id="ty-cn" class="muted" style="flex-basis:100%"></span><input id="ty-nm" maxlength="60" placeholder="${C.ar() ? "اسمك الثلاثي كما تريده في الشهادة" : "Your full name for the certificate"}" value="${esc(cfg().nm || "")}"><label class="ty-pub" id="ty-publ" hidden><input type="checkbox" id="ty-pub"> ${bi("اعرض اسمي ونتيجتي في لوحة الشرف", "Show my name and result on the honour board")}</label><button type="button" class="tbtn" id="ty-cert">🖨️ ${bi("اطبع الشهادة أو احفظها PDF", "Print or save as PDF")}</button></div>`
        : real ? `<p class="muted">🎓 ${bi("الشهادة تُمنح في الاختبار المحدد بوقت (دقيقة أو أكثر) لمدة 45 ثانية على الأقل بسرعة 15 كلمة/دقيقة ودقة 85% فأكثر.", "The certificate is given for a timed test (1 minute or more) of at least 45 seconds at 15 WPM and 85% accuracy or better.")}</p>` : ""}
      <h3 class="ty-h">${bi("النص وأخطاؤك", "The passage and your mistakes")}</h3><div class="ty-text ty-done" dir="ltr">${mark}</div>
      ${listen ? `<p class="muted" dir="ltr" style="text-align:left">${esc(raw)}</p>` : ""}
      <p class="ty-ctl"><button type="button" class="tbtn" id="ty-again">🔁 ${bi("أعِد الاختبار", "Try again")}</button><button type="button" class="tbtn ghost" id="ty-next">➡️ ${bi("نص آخر", "Another passage")}</button><button type="button" class="tbtn ghost" id="ty-home">📊 ${bi("الاختبارات والسجل", "Tests and history")}</button>${real ? `<button type="button" class="tbtn ghost" id="ty-share">📤 ${bi("شارك نتيجتك", "Share your result")}</button>` : ""}</p>`;
    $("ty-back").onclick = $("ty-home").onclick = () => setup(); C.root.scrollIntoView({block: "start"});
    $("ty-again").onclick = () => run(tp, lv, mode, dur);
    const ce = $("ty-cert"); let who = null;   // {uid, name} when signed in with a name on the profile: the certificate is kept and can be checked
    if (ce) { (async () => { const ex = exApp(), u = await authUser(ex); if (!u) { $("ty-cn").innerHTML = bi("💡 <a href=\"/account.html\">سجّل الدخول</a> لتحصل على شهادة موثّقة باسم حسابك يمكن لأي جهة التحقق منها برمز QR.", "💡 <a href=\"/account.html\">Sign in</a> for a certificate under your account's name that anyone can check by QR code."); return; }
        try { const p = await ex.firestore().collection("profiles").doc(u.uid).get(), nm = p.exists && String(p.data().name || "").trim();
          if (nm && nm.length >= 5) { who = {uid: u.uid, name: nm}; $("ty-nm").value = nm; $("ty-nm").readOnly = true; $("ty-publ").hidden = false; $("ty-cn").innerHTML = bi("✅ تُصدر الشهادة موثّقة باسم حسابك، برمز تحقق وQR.", "✅ The certificate is issued under your account's name, with a check code and QR."); } } catch (e) {} })();
      ce.onclick = async () => { const nm = $("ty-nm").value.trim(); if (nm.split(/\s+/).length < 2) { $("ty-nm").focus(); alert(C.ar() ? "اكتب اسمك الثلاثي أولاً." : "Write your full name first."); return; }
        cfg().nm = nm; C.save(ST); ce.disabled = true; let id = "";
        if (who) { const ex = exApp(); try { id = newId(); await ex.firestore().collection("typingCerts").doc(id).set({uid: who.uid, name: who.name, wpm: s.wpm, acc: s.acc, grade: g[2], topic: tp.id.slice(0, 12), mode, dur, pub: !!$("ty-pub").checked, at: firebase.firestore.FieldValue.serverTimestamp()}); } catch (e) { id = ""; console.warn(e); } }
        await cert({nm: who && id ? who.name : nm, s, g, tp, mode, dur, id}); ce.disabled = false; }; }
    const sh = $("ty-share"); if (sh) sh.onclick = async () => { const url = "https://mohammedkk.github.io/english/?t", t = C.ar()
        ? `⌨️ سرعتي في الكتابة بالإنجليزية: ${s.wpm} كلمة في الدقيقة بدقة ${s.acc}% (${g[1]}). جرّب اختبار السرعة في بوابة الهندسة الكهربائية:`
        : `⌨️ My English typing speed: ${s.wpm} WPM at ${s.acc}% accuracy (${g[2]}). Try the typing test on the Electrical Engineering portal:`;
      try { if (navigator.share) { await navigator.share({text: t, url}); return; } } catch (e) { if (e && e.name === "AbortError") return; }
      window.open("https://wa.me/?text=" + encodeURIComponent(t + " " + url), "_blank", "noopener"); };
    $("ty-next").onclick = () => tp.id === "weak" ? run({...tp, p: [drill(weak().map(x => x[0]).concat(["e"]))]}, 0, mode, dur) : run(tp, (lv + 1) % tp.p.length, mode, dur);
  }
}
/* the on-screen keyboard: the next key lights up, coloured by the finger that should press it (touch typing) */
const ROWS = ["1234567890-=", "qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,./"];
const FING = {}; [["1qaz", 0], ["2wsx", 1], ["3edc", 2], ["45rtfgvb", 3], ["67yuhjnm", 4], ["8ik,", 5], ["9ol.", 6], ["0-=p[];'/", 7]].forEach(([k, f]) => [...k].forEach(c => FING[c] = f));
const FN = [["خنصر اليسرى", "left little finger"], ["بنصر اليسرى", "left ring finger"], ["وسطى اليسرى", "left middle finger"], ["سبابة اليسرى", "left index finger"], ["سبابة اليمنى", "right index finger"], ["وسطى اليمنى", "right middle finger"], ["بنصر اليمنى", "right ring finger"], ["خنصر اليمنى", "right little finger"]];
const SHIFT = {"?": "/", "!": "1", ":": ";", '"': "'", "(": "9", ")": "0"};
const kbHtml = () => `<div class="ty-kb" id="ty-kb" dir="ltr" aria-hidden="true">${ROWS.map((r, i) => `<div class="r r${i}">${i === 3 ? `<span class="k w" data-k="shift">Shift</span>` : ""}${[...r].map(c => `<span class="k f${FING[c]}" data-k="${c}">${c === "'" ? "'" : c.toUpperCase()}</span>`).join("")}</div>`).join("")}<div class="r"><span class="k sp f8" data-k=" ">space</span></div><div class="ty-fn" id="ty-fn2"></div></div>`;
const kbShow = (c, ar) => { const kb = document.getElementById("ty-kb"); if (!kb) return; kb.querySelectorAll(".on").forEach(e => e.classList.remove("on"));
  if (c == null) return; const base = SHIFT[c] || c.toLowerCase(), shift = !!SHIFT[c] || (c !== c.toLowerCase());
  const el = kb.querySelector(`[data-k="${base === '"' ? "'" : base.replace(/["\\]/g, "\\$&")}"]`); if (el) el.classList.add("on"); if (shift) kb.querySelector('[data-k="shift"]').classList.add("on");
  const f = base === " " ? null : FING[base]; document.getElementById("ty-fn2").textContent = f == null ? (ar ? "الإبهام: زر المسافة" : "Thumb: space bar") : (ar ? "الإصبع: " + FN[f][0] : "Finger: " + FN[f][1]) + (shift ? (ar ? " مع Shift" : " with Shift") : ""); };
/* the certificate: drawn into the page and printed alone (the print rules hide everything else); saving as PDF is the browser's own */
async function cert({nm, s, g, tp, mode, dur, id}) { const esc = C.esc, d = new Date(), code = id || "—", svg = id ? await qr(VURL(id)) : "";
  let box = document.getElementById("ty-certp"); if (!box) { box = document.createElement("div"); box.id = "ty-certp"; document.body.append(box); }
  box.innerHTML = `<div class="tc"><div class="tc-in"><div class="tc-top">⚡ بوابة الهندسة الكهربائية · Electrical Engineering Portal</div>
    <h2>شهادة سرعة الكتابة باللغة الإنجليزية</h2><h3>English Typing Speed Certificate</h3>
    <p class="tc-l">تشهد البوابة بأنّ · This certifies that</p><div class="tc-nm">${esc(nm)}</div>
    <p class="tc-l">أتمّ اختبار سرعة الكتابة بالنتيجة الآتية · completed the typing speed test with</p>
    <div class="tc-row"><div><b>${s.wpm}</b><small>كلمة/دقيقة · WPM</small></div><div><b>${s.acc}%</b><small>الدقة · Accuracy</small></div><div><b>${g[3]} ${g[1]}</b><small>${g[2]}</small></div></div>
    <div class="tc-l"><div>الموضوع: ${esc(tp.ar)} — الطريقة: ${mode === "l" ? "الاستماع والكتابة" : "قراءة النص ونسخه"} — مدة الاختبار: ${["", "دقيقة واحدة", "دقيقتان", "ثلاث دقائق"][dur / 60] || dur / 60 + " دقائق"}</div>
      <div dir="ltr">Topic: ${esc(tp.en)} — Way: ${mode === "l" ? "listen and type" : "read and copy"} — Test time: ${dur / 60} min</div></div>
    <div class="tc-foot"><span>${d.toLocaleDateString("ar-IQ", {dateStyle: "long"})} · ${d.toLocaleDateString("en-GB", {dateStyle: "long"})}</span>
      ${id ? `<span class="tc-v">${svg ? `<span class="tc-qr">${svg}</span>` : ""}<span>رمز التحقق · Check code <b dir="ltr">${id}</b><br><span dir="ltr">${VURL(id).replace("https://", "")}</span></span></span>` : `<span>غير موثّقة: صدرت دون تسجيل الدخول · Not verified: issued without signing in</span>`}<span>mohammedkk.github.io/english</span></div></div></div>`;
  document.body.classList.add("ty-printing"); const done = () => { document.body.classList.remove("ty-printing"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done); setTimeout(() => { window.print(); setTimeout(done, 1500); }, 100); }
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/* checking a certificate: /english/?cert=CODE shows what the database holds for that code */
async function verify(ctx, id) { C = ctx; ST = ctx.st(); const bi = C.bi, esc = C.esc; id = String(id || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  C.root.innerHTML = `<div class="ty-ver"><h2>🔎 ${bi("التحقق من شهادة سرعة الكتابة", "Check a typing speed certificate")}</h2><p class="muted">${bi("رمز الشهادة", "Certificate code")}: <b dir="ltr">${esc(id)}</b></p><div id="ty-vr">⏳ ${bi("جارٍ التحقق…", "Checking…")}</div></div>`;
  const out = h => { $("ty-vr").innerHTML = h + `<p><a class="tbtn ghost" href="/english/?t">⌨️ ${bi("جرّب اختبار السرعة بنفسك", "Try the typing test yourself")}</a></p>`; };
  if (!/^[A-Z0-9]{10}$/.test(id)) return out(`<p class="en-warn">❌ ${bi("رمز غير صحيح.", "Not a valid code.")}</p>`);
  const ex = exApp(); if (!ex) return out(`<p class="en-warn">${bi("تعذّر الاتصال بقاعدة البيانات.", "Could not reach the database.")}</p>`);
  try { const r = await ex.firestore().collection("typingCerts").doc(id).get();
    if (!r.exists) return out(`<p class="en-warn">❌ ${bi("لا توجد شهادة بهذا الرمز، فالشهادة غير صحيحة أو محذوفة.", "No certificate has this code: it is not genuine, or it was deleted.")}</p>`);
    const c = r.data(), tp = tpOf(c.topic), gr = grade(c.wpm), at = c.at && c.at.toDate ? c.at.toDate() : null;
    out(`<div class="ty-vok"><b>✅ ${bi("شهادة صحيحة صادرة عن بوابة الهندسة الكهربائية", "A genuine certificate issued by the Electrical Engineering Portal")}</b>
      <dl class="ty-dl">${[
        [bi("الاسم", "Name"), esc(c.name)], [bi("السرعة", "Speed"), `${c.wpm} ${bi("كلمة/دقيقة", "WPM")}`], [bi("الدقة", "Accuracy"), c.acc + "%"], [bi("التقدير", "Grade"), `${gr[3]} ${bi(gr[1], gr[2])}`],
        [bi("الموضوع", "Topic"), `${tp.icon || ""} ${bi(esc(tp.ar || c.topic), esc(tp.en || c.topic))}`], [bi("الطريقة والمدة", "Way and time"), `${c.mode === "l" ? bi("الاستماع والكتابة", "Listen and type") : bi("قراءة النص ونسخه", "Read and copy")} · ${c.dur / 60} ${bi("دقيقة", "min")}`],
        [bi("تاريخ الإصدار", "Issued"), at ? at.toLocaleString(C.ar() ? "ar-IQ" : "en-GB", {dateStyle: "long", timeStyle: "short"}) : "—"]].map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join("")}</dl></div>`);
  } catch (e) { out(`<p class="en-warn">${bi("تعذّر التحقق الآن، حاول بعد قليل.", "Could not check now; try again shortly.")}</p>`); } }

window.ENType = {open(ctx) { C = ctx; ST = ctx.st(); setup(); }, verify, topics: T, plain, grade};
})();
