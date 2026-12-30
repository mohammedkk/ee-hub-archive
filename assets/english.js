/* English dictation trainer (/english/): the page speaks a sentence, the student types it letter by letter.
   - Each word shows as blanks, one per letter; a right letter fills its blank, a wrong one flashes red and counts as a mistake.
   - Tap a word to hear it alone and see its Arabic meaning; replay the sentence, or slowly; a hint fills the next letter.
   - When the sentence is complete: its Arabic meaning, then one question on the meaning of its key word.
   - Progress, accuracy and points stay on this device (localStorage). Speech comes from the browser (speechSynthesis).
   Lessons: assets/english-data.js. */
(() => {
"use strict";
const L = window.EN_LESSONS || [], G = window.EN_GLOSS || {}, root = document.getElementById("en-root");
if (!root || !L.length) return;
const bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`, ar = () => document.documentElement.dataset.lang !== "en";
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const KEY = "mhk-english", load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const save = st => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
let ST = load(); ST.l = ST.l || {}; ST.pts = ST.pts || 0; ST.rev = Array.isArray(ST.rev) ? ST.rev : [];
/* the review lesson: sentences finished with a mistake or a hint, until they are typed again without one */
const revLesson = () => { const refs = ST.rev.map(r => { const [id, k] = r.split(":"), X = L.find(x => x.id === id); return X && X.s[+k] ? {r, s: X.s[+k]} : null; }).filter(Boolean);
  return {id: "rev", icon: "🔁", ar: "مراجعة أخطائي", en: "Review my mistakes", s: refs.map(x => x.s), refs: refs.map(x => x.r)}; };
const GOAL = 5, today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const yday = () => { const d = new Date(Date.now() - 864e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/* one finished sentence: counts toward today's goal; reaching the goal keeps the streak of days going */
const tick = () => { const t = today(); if (!ST.day || ST.day.d !== t) ST.day = {d: t, n: 0}; ST.day.n++;
  if (ST.day.n === GOAL) { const s = ST.streak || {}; ST.streak = {last: t, c: s.last === yday() ? (s.c || 0) + 1 : s.last === t ? s.c || 1 : 1}; return true; } return false; };
const streak = () => { const s = ST.streak || {}; return s.last === today() || s.last === yday() ? s.c || 0 : 0; };
const todayN = () => ST.day && ST.day.d === today() ? ST.day.n : 0;
const TOUCH = window.matchMedia && matchMedia("(pointer:coarse)").matches;
const isCh = c => /[a-z0-9']/i.test(c);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- speech ---------- */
/* accent (US or UK) and speed are the student's choice, kept with the progress */
let VOICE = null;
const pickVoice = () => { const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [], a = ST.acc === "GB" ? "GB" : "US", rx = new RegExp(`en[-_]${a}`, "i");
  VOICE = vs.find(v => rx.test(v.lang) && /Google|Samantha|Jenny|Aria|Natural|Daniel|Serena|Libby|Sonia/i.test(v.name)) || vs.find(v => rx.test(v.lang)) || vs.find(v => /en[-_](US|GB)/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; };
const SPEED = {s: 0.8, n: 1, f: 1.15};
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
const speak = (text, rate) => { if (!window.speechSynthesis) return false; speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = ST.acc === "GB" ? "en-GB" : "en-US"; if (VOICE) u.voice = VOICE; u.rate = (rate || 0.92) * (SPEED[ST.sp] || 1); speechSynthesis.speak(u); return true; };

/* ---------- lesson list ---------- */
/* the two parts of the page: dictation lessons, and the typing-speed test (assets/english-type.js) */
const tabs = on => `<div class="en-tabs" role="tablist">${[["d", "🗣️", "الإملاء بالاستماع", "Dictation"], ["t", "⌨️", "اختبار سرعة الكتابة", "Typing speed test"], ["v", "📚", "المفردات الهندسية", "Engineering vocabulary"]].map(([k, i, a, e]) =>
  `<button type="button" role="tab" class="en-tab${on === k ? " on" : ""}" aria-selected="${on === k}" data-tab="${k}">${i} ${bi(a, e)}</button>`).join("")}</div>`;
const bindTabs = () => root.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { ST.tab = b.dataset.tab; save(ST); window.speechSynthesis && speechSynthesis.cancel(); home(); });
const CTX = {root, bi, esc, ar, speak, save, tabs, bindTabs, TOUCH, st: () => ST, home: () => home()};
function home() {
  if (ST.tab === "t" && window.ENType) { window.ENType.open(CTX); return; }
  if (ST.tab === "v" && window.ENVocab) { window.ENVocab.open(CTX); return; }
  const done = id => (ST.l[id] || {}).done || 0;
  const tn = Math.min(todayN(), GOAL), seg = (k, v, a, e) => `<button type="button" class="en-seg${(ST[k] || (k === "acc" ? "US" : "n")) === v ? " on" : ""}" data-k="${k}" data-v="${v}">${bi(a, e)}</button>`;
  root.innerHTML = tabs("d") + `<div class="en-stats"><span><b>⭐ ${ST.pts}</b> ${bi("نقطة", "points")}</span>
      <span title="${ar() ? "أيام متتالية حققت فيها هدف اليوم" : "Days in a row you met the daily goal"}">🔥 ${bi("أيام متتالية", "Day streak")}: <b>${streak()}</b></span>
      <span class="en-goal"><b>🎯 ${tn} / ${GOAL}</b> ${bi("هدف اليوم", "today's goal")}<span class="en-bar"><i style="width:${tn / GOAL * 100}%"></i></span></span></div>
    <div class="en-set"><span>${bi("اللهجة", "Accent")}:</span>${seg("acc", "US", "أمريكية", "American")}${seg("acc", "GB", "بريطانية", "British")}
      <span>${bi("سرعة النطق", "Speed")}:</span>${seg("sp", "s", "بطيئة", "Slow")}${seg("sp", "n", "عادية", "Normal")}${seg("sp", "f", "سريعة", "Fast")}</div>
    <div class="en-grid">${L.map(x => { const d = done(x.id), acc = (ST.l[x.id] || {}).acc;
      return `<button type="button" class="en-card" data-l="${x.id}"><span class="en-ic">${x.icon}</span><b>${bi(esc(x.ar), esc(x.en))}</b>
        <span class="en-bar"><i style="width:${Math.round(d / x.s.length * 100)}%"></i></span>
        <small>${bi(`${d} من ${x.s.length} جمل`, `${d} of ${x.s.length} sentences`)}${acc != null ? ` · ${bi("الدقة", "accuracy")} ${acc}%` : ""}</small></button>`; }).join("")}</div>
    <div class="en-foot">${ST.rev.length ? `<button type="button" class="tbtn" id="en-rev">🔁 ${bi(`مراجعة أخطائي (${ST.rev.length})`, `Review my mistakes (${ST.rev.length})`)}</button>` : ""}
      ${ST.pts || Object.keys(ST.l).length ? `<button type="button" class="tbtn ghost" id="en-reset">↺ ${bi("تصفير التقدّم", "Reset progress")}</button>` : ""}</div>
    ${window.speechSynthesis ? "" : `<p class="en-warn">⚠️ ${bi("متصفحك لا يدعم النطق الصوتي؛ افتح الصفحة في Chrome أو Safari.", "Your browser cannot speak; open the page in Chrome or Safari.")}</p>`}`;
  bindTabs();
  root.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { const X = L.find(x => x.id === b.dataset.l), d = done(X.id); lesson(X, d >= X.s.length ? 0 : d); });
  root.querySelectorAll(".en-seg").forEach(b => b.onclick = () => { ST[b.dataset.k] = b.dataset.v; save(ST); pickVoice(); speak("Hello, let's practise English."); home(); });
  const rv = document.getElementById("en-rev"); if (rv) rv.onclick = () => { const X = revLesson(); if (X.s.length) lesson(X, 0); else { ST.rev = []; save(ST); home(); } };
  const rs = document.getElementById("en-reset"); if (rs) rs.onclick = () => { if (!confirm(ar() ? "تصفير كل التقدّم والنقاط على هذا الجهاز؟" : "Reset all progress and points on this device?")) return; ST = {l: {}, pts: 0, rev: []}; save(ST); home(); };
}

/* ---------- one sentence ---------- */
/* the sentence as blanks: each word (with its punctuation) is one unbreakable group, so a line never splits a word */
const sentHtml = chars => { let h = "", g = "";
  chars.forEach((c, i) => { if (c === " ") { if (g) h += `<span class="en-w">${g}</span>`; g = ""; h += " "; }
    else g += isCh(c) ? `<span class="en-c" data-i="${i}">\u00a0</span>` : `<span class="en-p" data-i="${i}">${esc(c)}</span>`; });
  return h + (g ? `<span class="en-w">${g}</span>` : ""); };
function lesson(X, k) {
  const [en, arT, key, opts] = X.s[k];
  const chars = [...en], need = chars.map((c, i) => isCh(c) ? i : -1).filter(i => i >= 0);
  let pos = 0, right = 0, wrong = 0, hints = 0, finished = false;
  const words = []; { let w = null; chars.forEach((c, i) => { if (isCh(c)) { if (!w) { w = {from: i, txt: ""}; words.push(w); } w.txt += c; w.to = i; } else w = null; }); }
  root.innerHTML = `<div class="en-top"><button type="button" class="tbtn ghost" id="en-back">→ ${bi("الدروس", "Lessons")}</button>
      <b>${X.icon} ${bi(esc(X.ar), esc(X.en))}</b><span class="en-n">${k + 1} / ${X.s.length}</span></div>
    <div class="en-bar big"><i style="width:${Math.round(k / X.s.length * 100)}%"></i></div>
    <div class="en-sent${chars.length > 44 ? " long" : ""}" id="en-sent" dir="ltr">${sentHtml(chars)}</div>
    <p class="en-help">${bi("استمع ثم اكتب الجملة كاملة. اضغط على أي كلمة لتسمعها وحدها وترى معناها.", "Listen, then type the whole sentence. Tap any word to hear it alone and see its meaning.")}${TOUCH ? "" : `<br><small>⌨️ ${bi("Enter: إعادة الاستماع · Shift+Enter: ببطء · بعد الجملة: 1–4 للإجابة ثم Enter", "Enter: listen again · Shift+Enter: slowly · after the sentence: 1–4 to answer, then Enter")}</small>`}</p>
    <input id="en-in" class="en-in" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text" aria-label="Type the sentence">
    <div class="en-tools">
      <button type="button" class="tbtn" id="en-play">🔊 ${bi("استمع", "Listen")}</button>
      <button type="button" class="tbtn ghost" id="en-slow">🐢 ${bi("ببطء", "Slowly")}</button>
      <button type="button" class="tbtn ghost" id="en-hint">💡 ${bi("تلميح", "Hint")}</button>
      <button type="button" class="tbtn ghost" id="en-tr">🌐 ${bi("الترجمة", "Translation")}</button>
      <span class="en-score" id="en-score"></span></div>
    <p class="en-tr" id="en-trx" hidden>${esc(arT)}</p>
    <div class="en-tip" id="en-tip" hidden aria-live="polite"></div>
    <div id="en-after" aria-live="polite"></div>
    <div class="en-nav"><button type="button" class="tbtn ghost" id="en-prev"${k ? "" : " disabled"}>→ ${bi("السابقة", "Previous")}</button>
      <button type="button" class="tbtn ghost" id="en-skip">${bi("التالية", "Next")} ←</button></div>`;
  const $ = id => document.getElementById(id), inp = $("en-in");
  const score = () => { const t = right + wrong; $("en-score").textContent = `✅ ${t ? Math.round(right / t * 100) : 100}% · ⭐ ${ST.pts}`; };
  const cell = i => root.querySelector(`.en-c[data-i="${i}"]`);
  const mark = () => { root.querySelectorAll(".en-c").forEach(s => s.classList.toggle("cur", +s.dataset.i === need[pos])); };
  const put = (i, how) => { const s = cell(i); s.textContent = chars[i]; if (s.classList.contains("bad")) { s.classList.remove("bad"); how += " was"; } s.classList.add(...how.split(" ")); };
  const done = () => {
    finished = true; inp.blur(); inp.disabled = true; speak(en);
    const acc = Math.round(right / Math.max(1, right + wrong) * 100), Ls = ST.l[X.id] = ST.l[X.id] || {};
    if (X.refs) { if (!wrong && !hints) ST.rev = ST.rev.filter(r => r !== X.refs[k]); delete ST.l.rev; }
    else { Ls.done = Math.max(Ls.done || 0, k + 1); Ls.acc = Ls.acc == null ? acc : Math.round((Ls.acc + acc) / 2);
      const ref = X.id + ":" + k; if ((wrong || hints) && !ST.rev.includes(ref)) ST.rev.push(ref); }
    const goal = tick(); save(ST);
    if (goal) $("en-trx").insertAdjacentHTML("afterend", `<p class="en-good">🎯 ${bi(`حققت هدف اليوم (${GOAL} جمل)! 🔥 أيام متتالية: ${streak()}.`, `Daily goal reached (${GOAL} sentences)! 🔥 ${streak()}-day streak.`)}</p>`);
    $("en-sent").classList.add("ok"); $("en-trx").hidden = false;
    if (X.refs && !wrong && !hints) $("en-trx").insertAdjacentHTML("afterend", `<p class="en-good">✅ ${bi("أحسنت! خرجت هذه الجملة من قائمة المراجعة.", "Well done! This sentence left the review list.")}</p>`);
    const ch = shuffle(opts);
    $("en-after").innerHTML = `<p class="en-q">${bi(`ما معنى الكلمة «<b dir="ltr">${esc(key)}</b>» في هذه الجملة؟`, `What does «<b>${esc(key)}</b>» mean in this sentence?`)}</p>
      <div class="en-opts">${ch.map((o, i) => `<button type="button" class="en-o" data-o="${esc(o)}"><small>${i + 1}</small> ${esc(o)}</button>`).join("")}</div>`;
    $("en-after").querySelectorAll("[data-o]").forEach(b => b.onclick = () => {
      const ok = b.dataset.o === opts[0]; if ($("en-after").dataset.ans) return; $("en-after").dataset.ans = 1;
      $("en-after").querySelectorAll("[data-o]").forEach(x => x.classList.add(x.dataset.o === opts[0] ? "yes" : x === b ? "no" : "off"));
      if (ok) ST.pts += 10; save(ST); score();
      const nx = document.createElement("button"); nx.className = "tbtn"; nx.type = "button";
      nx.innerHTML = k + 1 < X.s.length ? `${bi("الجملة التالية", "Next sentence")} ←` : `🎉 ${bi("أنهيت الدرس: عودة إلى الدروس", "Lesson finished: back to lessons")}`;
      nx.onclick = () => k + 1 < X.s.length ? lesson(X, k + 1) : home(); $("en-after").append(nx); nx.focus();
    });
  };
  const type = c => {
    if (finished || pos >= need.length) return;
    const i = need[pos];
    if (c.toLowerCase() === chars[i].toLowerCase()) { put(i, "ok"); right++; ST.pts += 1; pos++; save(ST); }
    else { wrong++; try { navigator.vibrate && navigator.vibrate(35); } catch (e) {} const s = cell(i); s.classList.remove("bad"); void s.offsetWidth; s.classList.add("bad"); s.textContent = c; setTimeout(() => { if (!s.classList.contains("ok")) s.textContent = "\u00a0"; }, 450); }
    mark(); score(); if (pos >= need.length) done();
  };
  inp.addEventListener("input", () => { const v = inp.value; inp.value = ""; [...v].forEach(c => { if (isCh(c)) type(c); }); });
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); speak(en, e.shiftKey ? 0.6 : 0); } });
  /* after the sentence: 1–4 answer the question, Enter goes on */
  const keys = e => { if (!finished || !root.contains($("en-after")) || /input|textarea/i.test((e.target.tagName || ""))) return;
    const n = +e.key; if (n >= 1 && n <= 4) { const b = $("en-after").querySelectorAll("[data-o]")[n - 1]; if (b) { e.preventDefault(); b.click(); } } };
  document.removeEventListener("keydown", window.__enKeys || (() => {})); window.__enKeys = keys; document.addEventListener("keydown", keys);
  $("en-sent").onclick = e => {
    const t = e.target.closest("[data-i]"); if (!t) { inp.focus(); return; }
    const w = words.find(w => +t.dataset.i >= w.from && +t.dataset.i <= w.to); inp.focus(); if (!w) return;
    speak(w.txt, 0.8); const m = G[w.txt.toLowerCase()];
    $("en-tip").hidden = false; $("en-tip").innerHTML = `🔊 <b dir="ltr">${pos > need.indexOf(w.to) || finished ? esc(w.txt) : "…"}</b> ${m ? `— ${esc(m)}` : `<small>${bi("(كلمة مساعدة)", "(function word)")}</small>`}`;
  };
  $("en-play").onclick = () => { speak(en); inp.focus(); };
  $("en-slow").onclick = () => { speak(en, 0.6); inp.focus(); };
  $("en-hint").onclick = () => { if (finished || pos >= need.length) return; put(need[pos], "hint"); hints++; ST.pts = Math.max(0, ST.pts - 2); pos++; mark(); score(); if (pos >= need.length) done(); inp.focus(); };
  $("en-tr").onclick = () => { $("en-trx").hidden = !$("en-trx").hidden; };
  $("en-back").onclick = () => { window.speechSynthesis && speechSynthesis.cancel(); home(); };
  $("en-prev").onclick = () => k && lesson(X, k - 1);
  $("en-skip").onclick = () => k + 1 < X.s.length ? lesson(X, k + 1) : home();
  mark(); score(); setTimeout(() => { speak(en); inp.focus(); }, 250);
}
if (/[?&#]t(yping)?\b/.test(location.search + location.hash)) ST.tab = "t";
if (/[?&#]v(ocab)?\b/.test(location.search + location.hash)) ST.tab = "v";
const certId = new URLSearchParams(location.search).get("cert");
if (certId && window.ENType) window.ENType.verify(CTX, certId); else home();
})();
