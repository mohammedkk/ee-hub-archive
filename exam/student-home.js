/* The student's own page (account.html), arranged as a dashboard: a header that says what needs doing today, then seven sections, one on
   screen at a time. Nothing is drawn twice: the cards that exam/me.js, exam/profile.js, assets/account.js, assets/bell.js and
   assets/mylib.js draw keep their ids and their code, and place() only puts each one in its section, whenever it arrives.
   window.MHKHM(key, value): another file tells the header a figure (marks, courses, lectures…). window.MHKHome: on(u, p), off(), show(tab). */
(() => {
const X = window.EXAM, $ = id => document.getElementById(id); if (!X || !$("a-in")) return;
const bi = X.bi, esc = X.esc, ar = () => document.documentElement.dataset.lang !== "en", tx = (a, e) => ar() ? a : e, low = s => String(s || "").trim().toLowerCase();
const D = {}, ls = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
let U = null, P = {}, sh = null, tab = "home", want = "", mark = [], NEWS = null, seenAt = 0, seenNow = false, nf = {k: "", d: 0};
window.MHKHM = (k, v) => { if (JSON.stringify(D[k]) === JSON.stringify(v)) return; D[k] = v; draw(); };
(window.MHKHQ || []).forEach(([k, v]) => D[k] = v);   // figures that arrived before this file (the page keeps them)

const I = {home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', news: '<path d="M4 10v4h3l7 4V6l-7 4zM17.5 9.5a4 4 0 0 1 0 5"/>', cls: '<path d="M4 5.5A2 2 0 0 1 6 4h13v13H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h13"/>',
  marks: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>', labs: '<path d="M2 12h4l2.5-6 4 12 3-9 1.5 3h5"/>', lvl: '<path d="M4 17a8 8 0 1 1 16 0M12 17l4-6"/>', acc: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'};
// section, name, and what goes in it, in order: an id drawn elsewhere, or ":name" for a part drawn here
const T = [["home", "الرئيسية", "Overview", ["me-qrjoin", "mhk-wait", "sc-ex", ":now", ":serv"]], ["news", "الإعلانات والرسائل", "News, messages", [":news", ":mail", "me-chat"]],
  ["cls", "المقررات والشُّعب", "Courses and sections", ["sc-cls", "me-team"]], ["marks", "الدرجات والسجلات", "Marks and records", ["mk-state", ":trend", "sc-sheet", "sc-msgs", ":rec"]],
  ["labs", "المختبرات والمكتبة", "Labs and library", ["prog", "mylib", "my-labtime", "me-sub"]], ["lvl", "المستوى والصلاحيات", "Level and permissions", ["pf-str", "my-level"]],
  ["acc", "الملف والحساب", "Profile and account", ["me-prof", "sc-id", "ahead", "a-phone", "a-quick", "dep-notes"]]];
const SHORT = {home: ["الرئيسية", "Home"], news: ["الإعلانات", "News"], cls: ["المقررات", "Courses"], marks: ["الدرجات", "Marks"], labs: ["المختبر", "Labs"], lvl: ["المستوى", "Level"], acc: ["الملف", "Profile"]};   // on a phone
const find = id => id === "prog" ? ($("a-prog") || {closest: () => null}).closest(".card") : id === "ahead" ? document.querySelector(".ahead") : $(id);
const STATIC = ["me-qrjoin", "me-team", "me-prof", "me-chat", "me-sub", "prog", "mylib", "dep-notes", "ahead"], EXCLS = /^(prog|mylib|ahead|a-phone|a-quick|my-labtime|my-level)$/;   // drawn outside .ex before: they keep their own form style

const today = (n = 0) => new Date(Date.now() + 108e5 + n * 864e5).toISOString().slice(0, 10);
const F = (d, o) => new Intl.DateTimeFormat(ar() ? "ar-IQ-u-nu-latn" : "en-GB", {timeZone: "Asia/Baghdad", ...o}).format(new Date(d)), at = d => Date.parse(d + "T12:00:00+03:00");
const dayWord = d => d === today() ? bi("اليوم", "Today") : d === today(1) ? bi("غداً", "Tomorrow") : esc(F(at(d), {weekday: "long", day: "numeric", month: "long"}));
const card = h => `<section class="card">${h}</section>`, none = (a, e) => `<p class="sh-no">${bi(a, e)}</p>`, more = (t, a, e) => `<button type="button" class="sh-lk" data-go="${t}">${bi(a, e)}</button>`;
const path = u => /^\/(?!\/)[\w\-./#?=&%]*$/.test(u || "") ? u : "";

/* ---------- the parts drawn here ---------- */
// what comes next: published exams (kept on the device by the bell, no extra read) and the lectures of my sections
const coming = () => { const X1 = (ls.get("mhk-dep:" + U.uid, {}) || {}).V || [], L = Object.values(D.lec || {}).flat();
  return X1.map(r => ({ex: 1, d: r.date, s: r.from, e: r.to, t: r.c, p: [r.h && tx("قاعة ", "Hall ") + r.h, r.s && tx("مقعد ", "Seat ") + r.s]})).concat(L.map(r => ({d: r.d, s: r.s || "", e: r.e || "", t: r.sub || r.t, p: [r.sub ? r.t : "", r.room]})))
    .filter(r => r.d && Date.parse(`${r.d}T${r.e || r.s || "23:59"}:00+03:00`) > Date.now()).sort((a, b) => (a.d + a.s).localeCompare(b.d + b.s)); };
const scored = () => (D.marks || []).filter(r => typeof r.mark === "number" && +r.w > 0).map(r => ({...r, pc: Math.max(0, Math.min(100, Math.round(r.mark / r.w * 100)))})), avg = () => { const R = scored(); return R.length ? Math.round(R.reduce((a, r) => a + r.pc, 0) / R.length) : null; };
const newsRow = (n, i, full) => `<li><span class="i">${i + 1}</span><div class="t"><b>${n.at > seenAt ? `<span class="sh-new">${bi("جديد", "New")}</span>` : ""}${esc(n.t)}</b><small>${n.k === "dep" ? bi("إعلان القسم", "Department") : bi("رسالة إليك", "To you")}${n.by ? " · " + esc(n.by) : ""} · ${esc(F(n.at, {dateStyle: "medium"}))}</small>${full && n.x ? `<p class="sh-x">${esc(n.x)}</p>` : ""}${full && path(n.u) ? `<a class="sh-lk" href="${esc(path(n.u))}">${bi("فتح التفاصيل", "Open")}</a>` : ""}</div></li>`;
const PART = {
  now: () => { const C = coming().slice(0, 5), M = (D.marks || []).slice(-3).reverse(), N = NEWS || [];
    return `<div class="sh-2">${card(`<div class="sh-hd"><h2>${bi("مواعيدي القادمة", "Coming up")}</h2><a class="sh-lk" href="/exam/dept.html#tt">${bi("الجدول الكامل", "Full timetable")}</a></div>${C.length ? `<ul class="sh-l">${C.map(r => `<li><span class="sh-d">${esc(F(at(r.d), {weekday: tx("long", "short")}))}<b>${esc(F(at(r.d), {day: "numeric"}))}</b></span><div class="t"><b>${r.ex ? bi("امتحان: ", "Exam: ") : ""}${esc(r.t)}</b><small>${r.d <= today(1) ? dayWord(r.d) : esc(F(at(r.d), {month: "long"}))}${r.s ? ` · <bdi dir="ltr">${esc(r.s)}${r.e ? "–" + esc(r.e) : ""}</bdi>` : ""}${r.p.filter(Boolean).map(x => " · " + esc(x)).join("")}</small></div></li>`).join("")}</ul>` : none("لا مواعيد مسجّلة. تظهر هنا المحاضرات والامتحانات حين ينشرها أستاذك أو قسمك.", "Nothing yet. Lectures and exams appear here once your teacher or department publishes them.")}`)}
      <div class="sh-c">${card(`<div class="sh-hd"><h2>${bi("أحدث الإعلانات", "Latest news")}</h2>${N.length ? more("news", "كل الإعلانات", "All news") : ""}</div>${N.length ? `<ul class="sh-l">${N.slice(0, 3).map((n, i) => newsRow(n, i)).join("")}</ul>` : NEWS ? none("لا إعلانات من قسمك حالياً.", "No announcements now.") : none("جارٍ التحميل…", "Loading…")}`)}
      ${M.length ? card(`<div class="sh-hd"><h2>${bi("أحدث درجاتي", "Latest marks")}</h2>${more("marks", "كشف الدرجات", "Mark sheet")}</div><ul class="sh-l">${M.map((r, i) => `<li><span class="i">${i + 1}</span><div class="t"><b>${esc(r.sub || r.ex)}</b><small>${esc([r.ty, r.t && F(r.t, {dateStyle: "medium"})].filter(Boolean).join(" · "))}</small></div><span class="sh-m"><bdi dir="ltr">${esc(r.mark)}${r.w !== "" ? " / " + esc(r.w) : ""}</bdi></span></li>`).join("")}</ul>`) : ""}</div></div>`; },
  serv: () => { const g = (a, e, L) => card(`<h2>${bi(a, e)}</h2><nav class="sh-sv">${L.map(x => `<a href="${x[0]}">${bi(x[1], x[2])}</a>`).join("")}</nav>`);
    return g("الخدمات الدراسية", "Study services", [["/exam/dept.html#tt", "الجدول الأسبوعي", "Weekly timetable"], ["/exam/dept.html#exams", "جدول الامتحانات والمقاعد", "Exams and seats"], ["/exam/tasks.html", "الواجبات واستبيان المادة", "Assignments and survey"], ["/exam/", "دخول الامتحان بالباركود", "Enter an exam by its QR"], ["/exam/attendance.html", "سجل الحضور", "Attendance"], ["/exam/live.html", "الجلسات المباشرة", "Live sessions"], ["/exam/dept.html#ask", "تقديم طلب إلى القسم", "Send a request"],
      ["/exam/booking.html", "حجز لوحات المختبر", "Lab board booking"], ["/exam/safety.html", "اختبار السلامة المختبرية", "Lab safety test"], ["/vlab/", "المختبرات الافتراضية", "Virtual labs"], ["/library.html", "المكتبة", "Library"], ["/teachers/", "الهيئة التدريسية", "Teaching staff"]]); },
  news: () => { const A = NEWS || [], L = A.filter(n => (!nf.k || n.k === nf.k) && (!nf.d || n.at > Date.now() - nf.d * 864e5)), b = (k, a, e) => `<button type="button" data-nk="${k}" aria-pressed="${nf.k === k}">${bi(a, e)}</button>`;
    return card(`<h2>${bi("الإعلانات", "Announcements")}</h2>${A.length ? `<div class="sh-f">${b("", "الكل", "All")}${b("dep", "إعلانات القسم", "Department")}${b("me", "رسائل إليك", "To you")}<select data-nd aria-label="${tx("المدة", "Period")}">${[[0, "كل المدد", "Any time"], [1, "آخر 24 ساعة", "Last 24 hours"], [7, "آخر 7 أيام", "Last 7 days"], [30, "آخر 30 يوماً", "Last 30 days"]].map(o => `<option value="${o[0]}"${nf.d === o[0] ? " selected" : ""}>${tx(o[1], o[2])}</option>`).join("")}</select><small>${bi(`المعروض ${L.length} من ${A.length}`, `${L.length} of ${A.length}`)}</small></div>${L.length ? `<ul class="sh-l">${L.map((n, i) => newsRow(n, i, 1)).join("")}</ul>` : none("لا إعلان بهذا الاختيار.", "Nothing matches.")}` : NEWS ? none("لا إعلانات حالياً. تظهر هنا إعلانات القسم والرسائل الموجّهة إليك.", "Nothing now. Department announcements and notes to you appear here.") : none("جارٍ التحميل…", "Loading…")}`); },
  mail: () => `<div class="sh-tb"><button type="button" class="btn blue" data-log>${bi("سجل الرسائل الواردة والصادرة", "Received and sent log")}</button><a class="btn ghost" href="/teachers/">${bi("مراسلة أستاذ", "Write to a teacher")}</a></div>`,
  trend: () => { const R = scored().slice(-10), a = avg(); if (!R.length) return ""; const top = Math.max(...scored().map(r => r.pc));
    return card(`<div class="sh-hd"><h2>${bi("مسار درجاتي", "How my marks are going")}</h2><small>${bi(`المعدل ${a}% · أعلى نسبة ${top}%`, `Average ${a}% · best ${top}%`)}</small></div>${R.length > 1 ? `<div class="sh-bars">${R.map(r => `<div title="${esc([r.sub, r.ex, r.date].filter(Boolean).join(" · "))}"><b>${r.pc}%</b><i style="height:calc((100% - 48px)*${r.pc / 100})"></i><span>${esc(r.sub || r.ex)}</span></div>`).join("")}</div>` : none("يظهر الرسم بعد درجتين أو أكثر.", "The chart appears after two marks.")}`); },
  rec: () => card(`<h2>${bi("سجلاتي الأخرى", "My other records")}</h2><nav class="sh-sv">${[["/exam/attendance.html", "سجل الحضور", "Attendance"], ["/exam/tasks.html", "الواجبات وتقييمها", "Assignments"], ["/exam/dept.html", "النتائج والطلبات لدى القسم", "Results and requests"]].map(x => `<a href="${x[0]}">${bi(x[1], x[2])}</a>`).join("")}</nav>`)
};

/* ---------- header ---------- */
// one sentence: the most pressing thing first, with the button that does it
function pressing() {
  const C = coming()[0], miss = +(localStorage.getItem("mhk-miss:" + low(U.email)) || 0), un = D.chat || 0;
  if (D.ex) return [bi("لديك امتحان مفتوح الآن.", "An exam is open for you now."), "home", "عرض الامتحان", "See the exam"];
  if ($("mhk-wait")) return [bi("لديك طلبات أو دعوات بانتظار ردك.", "Requests or invitations are waiting for your answer."), "home", "الرد عليها", "Answer them"];
  if (C && C.ex && C.d <= today(2)) return [`${bi("امتحانك القادم", "Your next exam")}: <b>${esc(C.t)}</b>، ${dayWord(C.d)} <bdi dir="ltr">${esc(C.s)}</bdi>`, "/exam/dept.html#exams", "القاعة والمقعد", "Hall and seat"];
  if (un) return [bi(`لديك ${un === 1 ? "رسالة غير مقروءة" : un === 2 ? "رسالتان غير مقروءتين" : un + (un < 11 ? " رسائل غير مقروءة" : " رسالة غير مقروءة")}.`, `${un} unread message${un > 1 ? "s" : ""}.`), "me-chat", "فتح الرسائل", "Open messages"];
  if (C) return [`${bi(C.ex ? "امتحانك القادم" : "محاضرتك القادمة", C.ex ? "Your next exam" : "Your next lecture")}: <b>${esc(C.t)}</b>، ${dayWord(C.d)}${C.s ? ` <bdi dir="ltr">${esc(C.s)}</bdi>` : ""}`, "/exam/dept.html#tt", "عرض الجدول", "Timetable"];
  if (miss) return [bi("ملفك غير مكتمل. إكماله يربطك بشعبتك وإعلاناتها.", "Your profile is not complete. Completing it links you to your section."), "/account.html#edit", "إكمال الملف", "Complete it"];
  return [bi("لا شيء عاجل اليوم. وقت مناسب لتجربة جديدة في المختبر الافتراضي.", "Nothing urgent today. A good time for a new virtual experiment."), "/vlab/", "بدء تجربة", "Start one"];
}
const nameOf = () => { const c = ls.get("mhk-prof:" + U.uid, null) || (() => { try { return JSON.parse(sessionStorage.getItem("mhk-prof:" + U.uid)); } catch (e) { return null; } })() || {}; return {...c, ...P, name: c.name || P.name || U.displayName || low(U.email).split("@")[0], photo: c.photo || U.photoURL || ""}; };
function dial() {
  const SN = window.SiteNav, L = SN && SN.LEVELS && SN.LEVELS.stu, v = D.lvl; if (!L) return ""; const n = v ? v.n : 0, f = v ? Math.min(1, v.pct / 100) : 0, k = L.length, deg = v ? (n - 1 + (n >= k ? .5 : f)) / k * 180 : 0;
  const pt = (a, r) => [100 - r * Math.cos(a * Math.PI / 180), 96 - r * Math.sin(a * Math.PI / 180)].map(x => x.toFixed(1)).join(" ");
  const arc = (i, x) => `<path d="M${pt(i * 180 / k + 1.5, 78)}A78 78 0 0 1 ${pt((i + 1) * 180 / k - 1.5, 78)}" fill="none" stroke="${x[3]}" stroke-width="12" opacity="${i < n ? 1 : .24}"/>`;
  const tick = Array.from({length: k * 4 + 1}, (_, i) => { const a = i * 180 / (k * 4); return `<path d="M${pt(a, 67)}L${pt(a, i % 4 ? 63 : 58)}" stroke="#10202a" stroke-width="${i % 4 ? .8 : 1.6}"/>`; }).join("");
  return `<svg viewBox="0 0 200 108" aria-hidden="true">${L.map((x, i) => arc(i, x)).join("")}${tick}<g class="sh-nd" style="transform:rotate(${sh && sh.dataset.up ? deg : 0}deg)"><path d="M104 96L36 96" stroke="#b3261e" stroke-width="2.6" stroke-linecap="round"/></g><circle cx="100" cy="96" r="7" fill="#10202a"/></svg>
    <b>${v ? bi(esc(L[n - 1][1]), esc(L[n - 1][2])) : bi("مستواي", "My level")}</b><small>${!v ? "…" : v.left ? bi(`المستوى ${n} من ${k}، باقي ${v.left} للتالي`, `Level ${n} of ${k}, ${v.leftEn} to go`) : bi("بلغت أعلى مستوى", "The top level")}</small>`;
}
const last = {}; const put = (e, h) => { if (e && last[e.id || e.dataset.s] !== h) { last[e.id || e.dataset.s] = h; e.innerHTML = h; } };
function draw() {
  if (!sh) return; const p = nameOf(), w = String(p.name).trim().split(/\s+/), first = /^(عبد|أبو|ابو)$/.test(w[0]) && w[1] ? w[0] + " " + w[1] : w[0], h = +new Intl.DateTimeFormat("en-GB", {hour: "numeric", hour12: false, timeZone: "Asia/Baghdad"}).format(new Date()), am = h >= 4 && h < 12, q = pressing(), m = avg(), lb = D.labs;
  const photo = /^(https:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(p.photo) ? p.photo : "";
  put($("sh-who"), `${photo ? `<img class="sh-av" src="${esc(photo)}" alt="" referrerpolicy="no-referrer">` : `<span class="sh-av" aria-hidden="true">${esc(first.slice(0, 1))}</span>`}<div><h1>${am ? bi("صباح الخير، ", "Good morning, ") : bi("مساء الخير، ", h >= 18 || h < 4 ? "Good evening, " : "Good afternoon, ")}${esc(first)}</h1><p class="sh-ac">${[p.dept, p.stage && tx(/^(خريج|بلا)/.test(p.stage) ? "" : "المرحلة ", "Year: ") + p.stage, p.section && p.section !== "بدون شعبة" && tx("شعبة ", "Section ") + p.section, p.shift].filter(Boolean).map(esc).join(" · ")}</p></div>`);
  sh.classList.toggle("no-ex", !D.ex);   // no exam open: its card gives way to what is coming
  put($("sh-now"), `<p>${q[0]}</p>${q[1][0] === "/" ? `<a class="sh-go" href="${q[1]}">${bi(q[2], q[3])}</a>` : `<button type="button" class="sh-go" data-go="${q[1]}">${bi(q[2], q[3])}</button>`}`);
  put($("sh-dial"), dial()); if (D.lvl && !sh.dataset.up) { sh.dataset.up = 1; setTimeout(() => put($("sh-dial"), dial()), 0); const n = $("sh-dial").querySelector(".sh-nd"); if (n) { delete last["sh-dial"]; const t = dial().match(/rotate\(([\d.]+)deg/); void n.getBoundingClientRect(); n.style.transform = `rotate(${t ? t[1] : 0}deg)`; last["sh-dial"] = dial(); } }
  const f = (t, a, e, v) => `<button type="button" data-go="${t}"><span>${bi(a, e)}</span><b><bdi dir="ltr">${v}</bdi></b></button>`;
  put($("sh-fig"), f("cls", "المقررات المسجَّلة", "Courses", D.cls ?? "–") + f("marks", "معدل درجاتي", "Average mark", m === null ? "–" : m + "%") + f("labs", "التجارب المنجزة", "Experiments done", lb ? `${lb.got} / ${lb.tot}` : "–") + f("me-chat", "رسائل غير مقروءة", "Unread messages", D.chat ?? 0));
  Object.keys(PART).forEach(k => put(sh.querySelector(`[data-s=":${k}"]`), PART[k]()));
  const nw = (tab === "news" || seenNow ? 0 : (NEWS || []).filter(n => n.at > seenAt).length) + (D.chat || 0), B = {home: (D.ex || 0) + ($("mhk-wait") ? 1 : 0), news: nw};
  T.forEach(([k]) => { const e = $("sh-n-" + k), v = String(B[k] || ""); if (e.textContent !== v) e.textContent = v; });
}

/* ---------- sections ---------- */
function place() {
  if (!sh) return;
  T.forEach(t => t[3].forEach(id => { if (id[0] === ":") return; const s = sh.querySelector(`[data-s="${id}"]`), e = find(id); if (!e || e.parentNode === s) return;
    if (STATIC.includes(id) && !mark.some(m => m[0] === e)) { const c = document.createComment(id); e.before(c); mark.push([e, c]); }
    if (!EXCLS.test(id)) e.classList.add("ex"); s.append(e); }));
  // the headings of the page's own cards read as plain titles here: the picture before the words is dropped
  sh.querySelectorAll("h2").forEach(h => { const n = h.firstChild; if (n && n.nodeType === 3 && /^[^\p{L}\p{N}]*\p{Extended_Pictographic}[^\p{L}\p{N}]*$/u.test(n.data)) n.data = ""; });
  if (want) { const e = $(want), p = e && e.closest(".sh-p"); if (p) { want = ""; show(p.dataset.p); setTimeout(() => e.scrollIntoView({block: "start"}), 350); } }
  draw();
}
const obs = new MutationObserver(place);
function show(k, user) {
  if (!sh || !T.some(t => t[0] === k)) return; tab = k;
  sh.dataset.on = k; sh.querySelectorAll(".sh-p").forEach(p => p.hidden = p.dataset.p !== k);
  sh.querySelectorAll(".sh-nav button").forEach(b => { const y = b.dataset.tab === k; b.setAttribute("aria-selected", y); b.tabIndex = y ? 0 : -1; const n = b.parentElement; if (y && n.scrollWidth > n.clientWidth) n.scrollTo({left: b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2, behavior: "smooth"}); });
  if (user) { history.replaceState(null, "", location.pathname + location.search + (k === "home" ? "" : "#t=" + k)); const m = sh.querySelector(".sh-main"), y = m.getBoundingClientRect().top; if (y < 0 || y > innerHeight * .6) m.scrollIntoView({block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth"}); }
  if (k === "news" && NEWS) { ls.set("mhk-news-seen:" + U.uid, Date.now()); seenNow = true; } draw();   // the «new» signs stay for this visit
}
function mount(u) {
  if (sh) return; U = u; seenNow = false; seenAt = +ls.get("mhk-news-seen:" + u.uid, 0) || Date.now() - 7 * 864e5;
  sh = document.createElement("div"); sh.id = "sh";
  sh.innerHTML = `<header class="sh-top"><div><div class="sh-who" id="sh-who"></div><div class="sh-now" id="sh-now" aria-live="polite"></div></div><button type="button" class="sh-dial" id="sh-dial" data-go="lvl"></button></header>
    <div class="sh-fig" id="sh-fig"></div>
    <div class="sh-main"><div class="sh-nav" role="tablist" aria-label="${tx("أقسام صفحتي", "Sections of my page")}">${T.map(([k, a, e]) => `<button type="button" role="tab" id="sh-t-${k}" data-tab="${k}" aria-controls="sh-p-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg><span class="l">${bi(a, e)}</span><span class="s">${bi(...SHORT[k])}</span><span class="sh-n" id="sh-n-${k}"></span></button>`).join("")}</div>
    <div>${T.map(([k, , , S]) => `<div class="sh-p" role="tabpanel" id="sh-p-${k}" data-p="${k}" aria-labelledby="sh-t-${k}" hidden>${S.map(s => `<div class="sh-slot" data-s="${s}"></div>`).join("")}</div>`).join("")}</div></div>`;
  $("a-in").prepend(sh); document.body.classList.add("sh-on");
  sh.addEventListener("click", e => { const g = e.target.closest("[data-go],.sh-nav [data-tab],[data-nk],[data-log]"); if (!g) return;
    if (g.dataset.nk !== undefined) { nf.k = g.dataset.nk; draw(); } else if (g.dataset.log !== undefined) { const b = $("lg-btn"); if (b) b.click(); } else if (g.dataset.go === "me-chat") { show("news", 1); $("me-chat").scrollIntoView({block: "start"}); } else show(g.dataset.go || g.dataset.tab, 1); });
  sh.addEventListener("change", e => { if (e.target.matches("[data-nd]")) { nf.d = +e.target.value; draw(); } });
  sh.querySelector(".sh-nav").addEventListener("keydown", e => { const n = {ArrowDown: 1, ArrowUp: -1, ArrowLeft: ar() ? 1 : -1, ArrowRight: ar() ? -1 : 1}[e.key]; if (!n) return; e.preventDefault(); const i = T.findIndex(t => t[0] === tab), k = T[(i + n + T.length) % T.length][0]; show(k, 1); $("sh-t-" + k).focus({preventScroll: true}); });
  const h = location.hash.slice(1), t = (/^t=(\w+)$/.exec(h) || [])[1]; want = /^[\w-]+$/.test(h) && !/^(edit|scan|role|view|student)$/.test(h) ? h : "";
  show(T.some(x => x[0] === t) ? t : "home"); place(); obs.observe(document.querySelector("main"), {childList: true, subtree: true});
}
// back to the plain page: another account signed in, or the role changed
function off() {
  if (!sh) return; obs.disconnect(); const S = sh; sh = null;
  mark.forEach(([e, c]) => c.replaceWith(e)); mark = []; ["a-phone", "a-quick", "my-labtime", "my-level", "mhk-wait"].forEach(id => { const e = $(id); if (e && S.contains(e)) $("a-in").append(e); });
  S.remove(); document.body.classList.remove("sh-on"); Object.keys(D).forEach(k => delete D[k]); Object.keys(last).forEach(k => delete last[k]); NEWS = null; P = {}; U = null;
}

/* ---------- announcements: the department's, and the notes sent to me; read again after half an hour at the soonest (the daily free quota) ---------- */
async function news() {
  const u = U, K = "mhk-news:" + u.uid, c = ls.get(K, null); if (c) { NEWS = c.L; draw(); if (Date.now() - c.t < 30 * 60e3) return; }
  const db = EXA.firestore(), em = low(u.email), ms = t => t && t.toMillis ? t.toMillis() : 0, p = nameOf(), L = [];
  try {
    if (!window.CRD) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/exam/crd-core.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    const did = window.CRD.did(p.univ, p.dept), R = did && db.collection("depts").doc(did);
    const [a, o, n] = await Promise.all([R ? R.collection("ann").orderBy("at", "desc").limit(15).get() : {docs: []}, R ? R.collection("people").doc(em).get().then(d => d.data() || {}).catch(() => ({})) : {}, db.collection("notices").doc(u.uid).collection("n").orderBy("at", "desc").limit(15).get()]);
    const me = o.stage ? o : p;
    a.docs.forEach(d => { const x = d.data(); if ((x.to === "all" || x.to === "stu") && ["stage", "section", "shift"].every(k => !x[k] || x[k] === me[k])) L.push({k: "dep", t: String(x.title || ""), x: String(x.text || ""), by: String(x.byName || ""), u: x.url || "", at: ms(x.at)}); });
    n.docs.forEach(d => { const x = d.data(); L.push({k: "me", t: String(x.title || ""), x: String(x.text || ""), by: String(x.from || ""), at: ms(x.at)}); });
    (o.msg || []).slice(-10).forEach(x => L.push({k: "me", t: tx("من مقرر القسم", "From the coordinator"), x: String(x.t || ""), by: "", at: ms(x.at)}));
    if (U !== u) return; NEWS = L.sort((x, y) => y.at - x.at); ls.set(K, {t: Date.now(), L: NEWS});
  } catch (e) { console.warn("news", e.code || e); if (U === u) NEWS = NEWS || []; }
  if (sh && tab === "news") ls.set("mhk-news-seen:" + u.uid, Date.now()); draw();
}

// a link or button that scrolls to a part of the page opens the section it is in first (the profile form, a missing detail, the phone box…)
{ const go = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { const p = sh && this.closest && this.closest(".sh-p"); if (p && p.hidden) show(p.dataset.p); return go.apply(this, a); }; }
addEventListener("hashchange", () => { if (!sh) return; const h = location.hash.slice(1), t = (/^t=(\w+)$/.exec(h) || [])[1]; if (t) return show(t); if (/^[\w-]+$/.test(h) && $(h) && $(h).closest(".sh-p")) $(h).scrollIntoView({block: "start"}); });
new MutationObserver(() => { Object.keys(last).forEach(k => delete last[k]); draw(); }).observe(document.documentElement, {attributes: true, attributeFilter: ["data-lang"]});
setInterval(() => { if (sh && !document.hidden) draw(); }, 60e3);
const mine = !/[?&](u|id)=/.test(location.search);   // someone else's page keeps its own look
window.MHKHome = {on: (u, p) => { if (!mine) return; if (U && U.uid !== u.uid) off(); mount(u); P = p || {}; place(); news(); }, off, show: k => show(k, 1)};
// known on this device as a verified student: the dashboard is up at once, and its parts fill in as they arrive
if (mine && typeof EXA !== "undefined") EXA.auth().onAuthStateChanged(u => { if (!u) return off(); if (U && U.uid !== u.uid) off(); const c = ls.get("mhk-appr:" + low(u.email), null); if (c && c.a && !c.t && !X.isAdmin(u)) { P = c.a; mount(u); } });
})();
