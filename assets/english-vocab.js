/* Engineering vocabulary (/english/, third tab): flashcards with spaced repetition and a quick quiz.
   - Eight groups of engineering terms, each with its Arabic meaning and a short example sentence.
   - Flashcards: the English word is spoken; the student turns the card and answers «لا أعرفها / صعبة / أعرفها».
     Each word sits in one of six boxes (Leitner): a known word moves up and comes back later (1, 3, 7, 14, 30 days); a missed word
     goes back to the first box and comes back in the same session. Words due today come first, then new ones, ten a session.
   - Quiz: four choices, from English to Arabic, from Arabic to English, or from the spoken word to its meaning.
   Progress is kept on this device with the rest of the trainer (assets/english.js gives the helpers through window.ENVocab.open). */
(() => {
"use strict";
const G = [
  {id: "basics", icon: "⚡", ar: "أساسيات الكهرباء", en: "Electricity basics", w: [
    ["current", "التيار", "The current in the circuit is two amperes."], ["voltage", "الجهد", "The battery gives a voltage of nine volts."], ["resistance", "المقاومة", "Copper has a low resistance."],
    ["power", "القدرة", "The heater uses a lot of power."], ["energy", "الطاقة", "Solar panels turn light into energy."], ["charge", "الشحنة", "Electrons carry a negative charge."],
    ["conductor", "الموصل", "Aluminium is a good conductor."], ["insulator", "العازل", "Rubber is used as an insulator."], ["frequency", "التردد", "The mains frequency in Iraq is fifty hertz."]]},
  {id: "comp", icon: "🔌", ar: "العناصر الإلكترونية", en: "Components", w: [
    ["resistor", "المقاومة (عنصر)", "Put a resistor in series with the LED."], ["capacitor", "المتسعة", "The capacitor stores charge."], ["inductor", "المحاثة", "An inductor resists changes in current."],
    ["diode", "الثنائي (الدايود)", "The diode lets current flow one way."], ["transistor", "الترانزستور", "The transistor works as a switch."], ["fuse", "المصهر", "The fuse blew when the current was too high."],
    ["relay", "المرحّل", "A relay lets a small current control a large one."], ["switch", "المفتاح", "Turn the switch off before you start."], ["transformer", "المحولة", "The transformer lowers the voltage."]]},
  {id: "meas", icon: "📏", ar: "القياسات", en: "Measurements", w: [
    ["multimeter", "جهاز القياس المتعدد", "Use the multimeter to check the battery."], ["ammeter", "مقياس التيار (الأميتر)", "Connect the ammeter in series."], ["voltmeter", "مقياس الجهد (الفولتميتر)", "The voltmeter goes in parallel."],
    ["oscilloscope", "راسم الإشارة", "The oscilloscope shows a sine wave."], ["reading", "القراءة", "Write down each reading in the table."], ["range", "المدى", "Choose the highest range first."],
    ["accuracy", "الدقة", "This meter has good accuracy."], ["error", "الخطأ", "The error was less than two percent."], ["calibration", "المعايرة", "The meter needs calibration every year."]]},
  {id: "mach", icon: "⚙️", ar: "المكائن الكهربائية", en: "Electrical machines", w: [
    ["motor", "المحرك", "The motor drives the pump."], ["generator", "المولد", "The generator supplies the building at night."], ["stator", "الجزء الثابت", "The stator holds the windings."],
    ["rotor", "الجزء الدوار", "The rotor turns inside the stator."], ["winding", "الملف", "The winding is made of copper wire."], ["torque", "العزم", "A higher load needs more torque."],
    ["speed", "السرعة", "Measure the speed with a tachometer."], ["efficiency", "الكفاءة", "The efficiency of this motor is ninety percent."], ["slip", "الانزلاق", "The slip increases with the load."]]},
  {id: "power", icon: "🏭", ar: "منظومات القدرة", en: "Power systems", w: [
    ["grid", "الشبكة الكهربائية", "The plant feeds power into the grid."], ["load", "الحمل", "The load is highest in summer."], ["transmission", "النقل", "Transmission lines carry high voltage."],
    ["distribution", "التوزيع", "The distribution network reaches every house."], ["substation", "المحطة الثانوية", "The substation lowers the voltage for the city."], ["breaker", "القاطع", "The breaker trips on a short circuit."],
    ["earthing", "التأريض", "Good earthing protects people from shock."], ["phase", "الطور", "A three-phase supply feeds the factory."], ["outage", "الانقطاع", "The storm caused a long outage."]]},
  {id: "electronics", icon: "📟", ar: "الإلكترونيات", en: "Electronics", w: [
    ["amplifier", "المكبّر", "The amplifier raises the signal level."], ["rectifier", "المقوّم", "The rectifier changes AC to DC."], ["filter", "المرشح", "A filter removes the ripple."],
    ["gain", "الكسب", "The gain of this stage is twenty."], ["signal", "الإشارة", "The signal is weak at the input."], ["noise", "الضوضاء", "Shielded cable reduces noise."],
    ["oscillator", "المذبذب", "The oscillator makes a steady tone."], ["circuit", "الدائرة", "Draw the circuit before you build it."], ["solder", "اللحام", "Solder the wires neatly."]]},
  {id: "computing", icon: "💻", ar: "الحوسبة والبرمجة", en: "Computing", w: [
    ["microcontroller", "المتحكم الدقيق", "The microcontroller reads the sensor."], ["sensor", "المتحسس", "The sensor measures the temperature."], ["program", "البرنامج", "Upload the program to the board."],
    ["variable", "المتغير", "Store the reading in a variable."], ["loop", "الحلقة التكرارية", "The loop runs every second."], ["input", "الإدخال", "The button is a digital input."],
    ["output", "الإخراج", "The LED is connected to an output pin."], ["memory", "الذاكرة", "The board has little memory."], ["network", "الشبكة", "The device joins the Wi-Fi network."]]},
  {id: "safety", icon: "🦺", ar: "السلامة والمختبر", en: "Safety and the lab", w: [
    ["hazard", "الخطر", "A wet floor is a hazard near machines."], ["shock", "الصدمة الكهربائية", "Dry hands help prevent a shock."], ["supervisor", "المشرف", "Tell the supervisor about any damage."],
    ["emergency", "الطوارئ", "Press the emergency stop button."], ["procedure", "الإجراء", "Follow the procedure step by step."], ["report", "التقرير", "Write the report after the experiment."],
    ["experiment", "التجربة", "The experiment takes two hours."], ["equipment", "الأجهزة والمعدات", "Return the equipment after use."], ["bench", "منضدة العمل", "Keep your bench clean and tidy."]]}
];
const DAYS = [0, 1, 3, 7, 14, 30];   // when a word in each box comes back
const ALL = G.flatMap(g => g.w.map(w => ({g: g.id, en: w[0], ar: w[1], ex: w[2]})));
let C, ST;
const $ = id => document.getElementById(id);
const V = () => { ST.vo = ST.vo || {}; ST.vo.b = ST.vo.b || {}; return ST.vo; };          // b[word] = [box, due time]
const box = w => (V().b[w] || [-1, 0])[0], due = w => { const e = V().b[w]; return e && e[1] <= Date.now(); };
const known = ids => ALL.filter(x => (!ids || ids.includes(x.g)) && box(x.en) >= 4).length;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function home() {
  window.speechSynthesis && speechSynthesis.cancel(); const bi = C.bi, esc = C.esc, v = V();
  v.sel = Array.isArray(v.sel) && v.sel.length ? v.sel.filter(id => G.some(g => g.id === id)) : G.map(g => g.id);
  const dueN = ALL.filter(x => due(x.en)).length, seen = ALL.filter(x => box(x.en) >= 0).length;
  C.root.innerHTML = C.tabs("v") + `<div class="ty-hero"><div><b>📚 ${bi("المفردات الهندسية بالتكرار المتباعد", "Engineering vocabulary with spaced repetition")}</b>
      <p>${bi("تسمع الكلمة، تتذكّر معناها، ثم تقلب البطاقة. الكلمة التي تعرفها تعود بعد أيام، والتي لا تعرفها تعود اليوم، فتثبت في ذاكرتك بأقل وقت.", "Hear the word, recall its meaning, then turn the card. A word you know comes back days later; one you miss comes back today, so it sticks in the least time.")}</p></div>
      <div class="ty-best"><small>${bi("كلمة أتقنتها", "words mastered")}</small><b>${known()}</b><small>${bi(`من ${ALL.length}`, `of ${ALL.length}`)}</small></div></div>
    <div class="en-stats"><span>🔁 ${bi("للمراجعة اليوم", "Due today")}: <b>${dueN}</b></span><span>👀 ${bi("كلمات بدأتها", "Words started")}: <b>${seen}</b></span><span>🆕 ${bi("جديدة", "New")}: <b>${ALL.length - seen}</b></span></div>
    <h3 class="ty-h">${bi("اختر المجموعات", "Choose the groups")}</h3>
    <div class="en-grid">${G.map(g => { const n = known([g.id]), on = v.sel.includes(g.id); return `<button type="button" class="en-card${on ? " on" : ""}" data-g="${g.id}" aria-pressed="${on}"><span class="en-ic">${g.icon}</span><b>${bi(esc(g.ar), esc(g.en))}</b>
      <span class="en-bar"><i style="width:${n / g.w.length * 100}%"></i></span><small>${bi(`أتقنت ${n} من ${g.w.length}`, `${n} of ${g.w.length} mastered`)}${on ? " ✓" : ""}</small></button>`; }).join("")}</div>
    <p class="ty-ctl"><button type="button" class="tbtn" id="vo-cards">🃏 ${bi("ابدأ البطاقات (10 كلمات)", "Start flashcards (10 words)")}</button>
      <button type="button" class="tbtn ghost" id="vo-q1">❓ ${bi("اختبار: من الإنجليزية إلى العربية", "Quiz: English to Arabic")}</button>
      <button type="button" class="tbtn ghost" id="vo-q2">❓ ${bi("اختبار: من العربية إلى الإنجليزية", "Quiz: Arabic to English")}</button>
      <button type="button" class="tbtn ghost" id="vo-q3">🎧 ${bi("اختبار الاستماع", "Listening quiz")}</button></p>
    ${list()}`;
  C.bindTabs();
  C.root.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { const id = b.dataset.g; v.sel = v.sel.includes(id) ? v.sel.filter(x => x !== id) : v.sel.concat(id); if (!v.sel.length) v.sel = [id]; C.save(ST); home(); });
  $("vo-cards").onclick = () => cards(pick(10)); $("vo-q1").onclick = () => quiz("ea"); $("vo-q2").onclick = () => quiz("ae"); $("vo-q3").onclick = () => quiz("la");
  bindList();
}
// a session: words due first, then new ones, then those seen longest ago, from the chosen groups
function pick(n) { const sel = V().sel, P = ALL.filter(x => sel.includes(x.g));
  const d = shuffle(P.filter(x => due(x.en))), nw = shuffle(P.filter(x => box(x.en) < 0)), rest = P.filter(x => box(x.en) >= 0 && !due(x.en)).sort((a, b) => V().b[a.en][1] - V().b[b.en][1]);
  return d.concat(nw, rest).slice(0, n); }

/* ---------- the word list: serial number, filters by group, box and text ---------- */
function list() { const bi = C.bi;
  return `<h3 class="ty-h">📖 ${bi("قائمة الكلمات", "Word list")}</h3>
    <div class="ty-f"><input id="vo-fs" placeholder="${C.ar() ? "ابحث بالإنجليزية أو العربية" : "Search in English or Arabic"}" style="padding:6px 8px;border-radius:8px">
      <select id="vo-fg"><option value="">${C.ar() ? "كل المجموعات" : "Every group"}</option>${G.map(g => `<option value="${g.id}">${g.icon} ${C.esc(C.ar() ? g.ar : g.en)}</option>`).join("")}</select>
      <select id="vo-fb"><option value="">${C.ar() ? "كل الحالات" : "Every state"}</option><option value="new">${C.ar() ? "🆕 لم تبدأ" : "🆕 Not started"}</option><option value="due">${C.ar() ? "🔁 للمراجعة اليوم" : "🔁 Due today"}</option><option value="learn">${C.ar() ? "📘 قيد التعلّم" : "📘 Learning"}</option><option value="known">${C.ar() ? "✅ أتقنتها" : "✅ Mastered"}</option></select>
      <button type="button" class="tbtn ghost" id="vo-fc">✖ ${bi("مسح التصفية", "Clear")}</button> <small id="vo-fn"></small></div>
    <div class="tw"><table class="tbl own-f"><thead><tr><th>#</th><th>${bi("الكلمة", "Word")}</th><th>${bi("المعنى", "Meaning")}</th><th>${bi("مثال", "Example")}</th><th>${bi("الحالة", "State")}</th></tr></thead><tbody id="vo-lb"></tbody></table></div>`; }
function bindList() {
  const st = x => box(x.en) < 0 ? "new" : due(x.en) ? "due" : box(x.en) >= 4 ? "known" : "learn";
  const lab = {new: ["🆕 لم تبدأ", "🆕 Not started"], due: ["🔁 للمراجعة اليوم", "🔁 Due today"], learn: ["📘 قيد التعلّم", "📘 Learning"], known: ["✅ أتقنتها", "✅ Mastered"]};
  const draw = () => { const q = $("vo-fs").value.trim().toLowerCase(), g = $("vo-fg").value, b = $("vo-fb").value;
    const R = ALL.filter(x => (!g || x.g === g) && (!b || st(x) === b) && (!q || x.en.includes(q) || x.ar.includes(q)));
    $("vo-lb").innerHTML = R.map((x, i) => `<tr><td class="c">${i + 1}</td><td dir="ltr"><button type="button" class="vo-say" data-say="${x.en}" aria-label="Listen">🔊</button> <b>${x.en}</b></td><td>${C.esc(x.ar)}</td><td dir="ltr" class="muted">${C.esc(x.ex)}</td><td>${C.ar() ? lab[st(x)][0] : lab[st(x)][1]}</td></tr>`).join("")
      || `<tr><td colspan="5" class="muted">${C.ar() ? "لا كلمات بهذه التصفية." : "No words with these filters."}</td></tr>`;
    $("vo-fn").textContent = C.ar() ? `يُعرض ${R.length} من ${ALL.length}` : `Showing ${R.length} of ${ALL.length}`;
    C.root.querySelectorAll("[data-say]").forEach(b => b.onclick = () => C.speak(b.dataset.say, 0.85)); };
  $("vo-fs").oninput = draw; $("vo-fg").onchange = draw; $("vo-fb").onchange = draw; $("vo-fc").onclick = () => { $("vo-fs").value = $("vo-fg").value = $("vo-fb").value = ""; draw(); }; draw(); }

/* ---------- flashcards ---------- */
function cards(Q) {
  const bi = C.bi, esc = C.esc, total = Q.length; let k = 0, again = [], good = 0;
  if (!Q.length) return home();
  const show = () => { const x = Q[k]; window.speechSynthesis && speechSynthesis.cancel();
    C.root.innerHTML = `<div class="en-top"><button type="button" class="tbtn ghost" id="vo-back">→ ${bi("المفردات", "Vocabulary")}</button><span class="en-n">${Math.min(k + 1, Q.length)} / ${Q.length}</span></div>
      <div class="en-bar big"><i style="width:${k / Q.length * 100}%"></i></div>
      <div class="vo-card" id="vo-card" tabindex="0" role="button" aria-label="${C.ar() ? "اقلب البطاقة" : "Turn the card"}"><div class="vo-front"><small>${C.esc(C.ar() ? G.find(g => g.id === x.g).ar : G.find(g => g.id === x.g).en)}</small><b dir="ltr">${x.en}</b><span>🔊</span><em>${bi("تذكّر المعنى ثم اضغط لقلب البطاقة", "Recall the meaning, then tap to turn the card")}</em></div>
        <div class="vo-back"><b>${esc(x.ar)}</b><p dir="ltr">${esc(x.ex)}</p></div></div>
      <div class="ty-ctl vo-ans" id="vo-ans" hidden><button type="button" class="tbtn vo-no" data-a="0">✖ ${bi("لا أعرفها", "Didn't know")}</button><button type="button" class="tbtn vo-mid" data-a="1">〰 ${bi("صعبة", "Hard")}</button><button type="button" class="tbtn vo-yes" data-a="2">✔ ${bi("أعرفها", "Knew it")}</button></div>
      <p class="muted">${C.TOUCH ? "" : bi("المسافة: قلب البطاقة · 1 / 2 / 3: الإجابة · S: الاستماع", "Space: turn · 1 / 2 / 3: answer · S: listen")}</p>`;
    const card = $("vo-card"), flip = () => { card.classList.add("flip"); $("vo-ans").hidden = false; C.speak(x.ex, 0.9); };
    card.onclick = flip; $("vo-back").onclick = () => { document.removeEventListener("keydown", keys); home(); };
    C.root.querySelectorAll("[data-a]").forEach(b => b.onclick = () => answer(+b.dataset.a));
    setTimeout(() => C.speak(x.en, 0.85), 150); card.focus({preventScroll: true});
    show.flip = flip; };
  // the box moves: known → up one and back in its days; hard → stays and back tomorrow; missed → first box, again this session
  const answer = a => { const x = Q[k], v = V(), b0 = Math.max(0, box(x.en));
    const b = a === 2 ? Math.min(5, box(x.en) < 0 ? 2 : b0 + 1) : a === 1 ? Math.max(1, b0) : 0;
    v.b[x.en] = [b, Date.now() + (a === 0 ? 0 : (a === 1 ? 1 : DAYS[b])) * 864e5]; if (a === 2) good++;
    if (a === 0 && !again.includes(x)) { again.push(x); Q.push(x); }
    if (C.tick) C.tick(); C.save(ST); k++; if (k < Q.length) show(); else done(); };
  const keys = e => { if (!$("vo-card")) return document.removeEventListener("keydown", keys); if (e.key === " ") { e.preventDefault(); show.flip(); }
    else if (["1", "2", "3"].includes(e.key) && !$("vo-ans").hidden) answer(+e.key - 1); else if (e.key.toLowerCase() === "s") C.speak(Q[k].en, 0.85); };
  document.addEventListener("keydown", keys);
  const done = () => { document.removeEventListener("keydown", keys);
    C.root.innerHTML = `<div class="ty-res"><div class="ty-big"><span>🧠</span><b>${good}</b><small>${bi(`من ${total} عرفتها من المرة الأولى`, `of ${total} known the first time`)}</small></div>
      <div class="ty-kpi"><div><small>${bi("أعدتَ مراجعتها", "Reviewed again")}</small><b>${again.length}</b></div><div><small>${bi("أتقنتها حتى الآن", "Mastered so far")}</small><b>${known()} / ${ALL.length}</b></div>
        <div><small>${bi("للمراجعة اليوم", "Due today")}</small><b>${ALL.filter(x => due(x.en)).length}</b></div></div></div>
      <p class="ty-ctl"><button type="button" class="tbtn" id="vo-more">🃏 ${bi("10 كلمات أخرى", "10 more words")}</button><button type="button" class="tbtn ghost" id="vo-home">📚 ${bi("المفردات", "Vocabulary")}</button></p>`;
    $("vo-more").onclick = () => cards(pick(10)); $("vo-home").onclick = () => home(); };
  show();
}

/* ---------- quiz: ten questions of four choices ---------- */
function quiz(kind) {
  const bi = C.bi, esc = C.esc, sel = V().sel, P = ALL.filter(x => sel.includes(x.g)), Q = shuffle(P.slice()).slice(0, 10); let k = 0, right = 0;
  if (Q.length < 4) return home();
  const show = () => { const x = Q[k], wrong = shuffle(ALL.filter(y => y.en !== x.en && y.g === x.g)).slice(0, 3);
    const opts = shuffle([x].concat(wrong.length === 3 ? wrong : shuffle(ALL.filter(y => y.en !== x.en)).slice(0, 3)));
    const ask = kind === "ae" ? `<b>${esc(x.ar)}</b>` : kind === "la" ? `<button type="button" class="tbtn" id="vo-play">🔊 ${bi("استمع", "Listen")}</button>` : `<b dir="ltr">${x.en}</b>`;
    C.root.innerHTML = `<div class="en-top"><button type="button" class="tbtn ghost" id="vo-back">→ ${bi("المفردات", "Vocabulary")}</button><span class="en-n">${k + 1} / ${Q.length} · ✔ ${right}</span></div>
      <div class="en-bar big"><i style="width:${k / Q.length * 100}%"></i></div>
      <div class="vo-q"><small>${kind === "ae" ? bi("ما الكلمة الإنجليزية؟", "Which English word?") : bi("ما معنى الكلمة؟", "What does it mean?")}</small>${ask}</div>
      <div class="en-opts">${opts.map(o => `<button type="button" class="en-o" data-o="${o.en}"${kind === "ae" ? ' dir="ltr"' : ""}>${kind === "ae" ? o.en : esc(o.ar)}</button>`).join("")}</div><div id="vo-after"></div>`;
    $("vo-back").onclick = () => home(); if (kind !== "ae") setTimeout(() => C.speak(x.en, 0.85), 150); if ($("vo-play")) $("vo-play").onclick = () => C.speak(x.en, 0.85);
    C.root.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { if ($("vo-after").innerHTML) return; const ok = b.dataset.o === x.en; if (ok) right++;
      C.root.querySelectorAll("[data-o]").forEach(o => o.classList.add(o.dataset.o === x.en ? "yes" : o === b ? "no" : "dim"));
      const v = V(), b0 = box(x.en); if (!ok) v.b[x.en] = [0, Date.now()]; else if (b0 < 0) v.b[x.en] = [1, Date.now() + 864e5]; C.save(ST);
      $("vo-after").innerHTML = `<p class="${ok ? "en-good" : "en-warn"}">${ok ? "✅ " + bi("صحيح", "Correct") : "❌ " + bi("الصحيح", "The answer")}: <b dir="ltr">${x.en}</b> = ${esc(x.ar)}</p><p dir="ltr" class="muted">${esc(x.ex)}</p>
        <button type="button" class="tbtn" id="vo-next">${k + 1 < Q.length ? bi("التالي", "Next") + " ←" : bi("النتيجة", "Result")}</button>`;
      $("vo-next").onclick = () => { k++; k < Q.length ? show() : end(); }; $("vo-next").focus(); }); };
  const end = () => { C.root.innerHTML = `<div class="ty-res"><div class="ty-big"><span>${right >= 9 ? "🏆" : right >= 7 ? "🥇" : right >= 5 ? "🥈" : "🌱"}</span><b>${right} / ${Q.length}</b><small>${bi("إجابات صحيحة", "correct answers")}</small></div>
      <div class="ty-kpi"><div><small>${bi("الكلمات الخاطئة", "Missed words")}</small><b>${Q.length - right}</b></div><div><small>${bi("أُضيفت للمراجعة اليوم", "Added to today's review")}</small><b>${Q.length - right}</b></div></div></div>
    <p class="ty-ctl"><button type="button" class="tbtn" id="vo-again">🔁 ${bi("اختبار آخر", "Another quiz")}</button><button type="button" class="tbtn ghost" id="vo-cards2">🃏 ${bi("راجع بالبطاقات", "Review with flashcards")}</button><button type="button" class="tbtn ghost" id="vo-home">📚 ${bi("المفردات", "Vocabulary")}</button></p>`;
    $("vo-again").onclick = () => quiz(kind); $("vo-cards2").onclick = () => cards(pick(10)); $("vo-home").onclick = () => home(); };
  show();
}

window.ENVocab = {open(ctx) { C = ctx; ST = ctx.st(); home(); }, groups: G, all: ALL};
})();
