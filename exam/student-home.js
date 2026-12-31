/* «صفحتي» (account.html) for every role, arranged as a dashboard: a header that says what needs doing today, then sections, one on screen at
   a time. The student, the teacher (with the posts of coordinator, head, deputy and committee member), the developer and the plain user
   each have their own sections (TABS) in one and the same look; exam/desk.js gives the work pages that look too.
   Nothing is drawn twice: the cards that exam/me.js, exam/profile.js, assets/account.js, assets/bell.js and assets/mylib.js draw keep their
   ids and their code, and place() only puts each one in its section, whenever it arrives.
   window.MHKHM(key, value): another file tells the header a figure (marks, courses, lectures…). window.MHKHome: on(u, p, role), off(), show(tab). */
(() => {
const X = window.EXAM, $ = id => document.getElementById(id); if (!X || !$("a-in")) return;
const bi = X.bi, esc = X.esc, ar = () => document.documentElement.dataset.lang !== "en", tx = (a, e) => ar() ? a : e, low = s => String(s || "").trim().toLowerCase();
const D = {}, ls = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
let U = null, P = {}, sh = null, tab = "home", want = "", mark = [], NEWS = null, seenAt = 0, seenNow = false, nf = {k: "", d: 0};
window.MHKHM = (k, v) => { if (JSON.stringify(D[k]) === JSON.stringify(v)) return; D[k] = v; draw(); };
(window.MHKHQ || []).forEach(([k, v]) => D[k] = v);   // figures that arrived before this file (the page keeps them)

const I = {home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', news: '<path d="M4 10v4h3l7 4V6l-7 4zM17.5 9.5a4 4 0 0 1 0 5"/>', cls: '<path d="M4 5.5A2 2 0 0 1 6 4h13v13H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h13"/>',
  marks: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>', labs: '<path d="M2 12h4l2.5-6 4 12 3-9 1.5 3h5"/>', lvl: '<path d="M4 17a8 8 0 1 1 16 0M12 17l4-6"/>', sci: '<path d="M3 9l9-5 9 5-9 5zM7 11.5V17c3 2.5 7 2.5 10 0v-5.5"/>', view: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12"/><circle cx="12" cy="12" r="3"/>', acc: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'};
// for each role: section, name, and what goes in it, in order: an id drawn elsewhere, or ":name" for a part drawn here
const NEWS_T = ["news", "الإعلانات والرسائل", "News, messages", [":news", ":mail", "me-chat"]], LABS_T = ["labs", "المختبرات والمكتبة", "Labs and library", ["prog", "mylib", "my-labtime", "me-sub"]], ACC_T = ["acc", "الملف والحساب", "Profile and account", ["me-prof", "sc-id", "ahead", "a-phone", "a-quick", "dep-notes"]], LVL_T = ["lvl", "المستوى والصلاحيات", "Level and permissions", ["pf-str", "my-level"]];
const TABS = {
  stu: [["home", "الرئيسية", "Overview", ["me-qrjoin", "mhk-wait", "sc-ex", ":now", ":serv"]], NEWS_T, ["cls", "المقررات والشُّعب", "Courses and sections", ["sc-cls", "me-team"]], ["marks", "الدرجات والسجلات", "Marks and records", ["mk-state", ":trend", "sc-sheet", "sc-msgs", ":rec"]], LABS_T, LVL_T, ACC_T],
  tch: [["home", "الرئيسية", "Overview", ["me-qrjoin", "mhk-wait", "tt-me", "mk-state", "me-body", ":now", ":serv"]], NEWS_T, ["cls", "الشُّعب ومجاميع العمل", "Sections and groups", [":classes", "me-team"]], ["sci", "الملف العلمي", "Academic profile", ["pf-sch"]], LABS_T, LVL_T, ACC_T],
  own: [["home", "الرئيسية", "Overview", ["mhk-wait", "own-desk", ":now"]], ["view", "معاينة الصفحات", "Preview pages", ["own-view"]], NEWS_T, ["cls", "مجاميع العمل", "Work groups", ["me-team"]], ["sci", "الملف العلمي", "Academic profile", ["pf-sch"]], LABS_T, ACC_T],
  sub: [["home", "الرئيسية", "Overview", ["me-qrjoin", "mhk-wait", "mk-state", "me-body", ":serv"]], NEWS_T, ["cls", "مجاميع العمل", "Work groups", ["me-team"]], LABS_T, ["acc", "الملف والحساب", "Profile and account", ["me-prof", "pf-str", "ahead", "a-phone", "a-quick", "dep-notes"]]]};
let K = "stu", T = TABS.stu;
const FOLD = {"a-phone": ["توثيق الحساب برقم الهاتف", "Verify by phone number"], "a-quick": ["الدخول السريع على هذا الجهاز", "Quick sign-in on this device"], "dep-notes": ["ملاحظات القسم", "Department notes"]};   // closed on a phone until asked for
const SHORT = {home: ["الرئيسية", "Home"], news: ["الإعلانات", "News"], cls: ["الشُّعب", "Sections"], sci: ["العلمي", "Academic"], view: ["المعاينة", "Preview"], marks: ["الدرجات", "Marks"], labs: ["المختبر", "Labs"], lvl: ["المستوى", "Level"], acc: ["الملف", "Profile"]};   // on a phone
const find = id => id === "prog" ? ($("a-prog") || {closest: () => null}).closest(".card") : id === "ahead" ? document.querySelector(".ahead") : $(id);
const STATIC = ["me-qrjoin", "me-body", "me-team", "me-prof", "me-chat", "me-sub", "prog", "mylib", "dep-notes", "ahead"], EXCLS = /^(prog|mylib|ahead|a-phone|a-quick|my-labtime|my-level)$/;   // drawn outside .ex before: they keep their own form style

const today = (n = 0) => new Date(Date.now() + 108e5 + n * 864e5).toISOString().slice(0, 10);
const F = (d, o) => new Intl.DateTimeFormat(ar() ? "ar-IQ-u-nu-latn" : "en-GB", {timeZone: "Asia/Baghdad", ...o}).format(new Date(d)), at = d => Date.parse(d + "T12:00:00+03:00");
const dayWord = d => d === today() ? bi("اليوم", "Today") : d === today(1) ? bi("غداً", "Tomorrow") : esc(F(at(d), {weekday: "long", day: "numeric", month: "long"}));
const card = h => `<section class="card">${h}</section>`, none = (a, e) => `<p class="sh-no">${bi(a, e)}</p>`, more = (t, a, e) => `<button type="button" class="sh-lk" data-go="${t}">${bi(a, e)}</button>`;
const path = u => /^\/(?!\/)[\w\-./#?=&%]*$/.test(u || "") ? u : "";

/* ---------- the parts drawn here ---------- */
// what comes next: published exams (kept on the device by the bell, no extra read) and the lectures of my sections
const coming = () => { const kept = (ls.get("mhk-dep:" + U.uid, {}) || {}).V || [], W = week(), has = new Set(W.map(r => r.d + r.s)), L = Object.values(D.lec || {}).flat().filter(r => !has.has(r.d + (r.s || "")));
  return kept.map(r => ({ex: 1, d: r.date, s: r.from, e: r.to, t: r.c, p: [r.h && tx("قاعة ", "Hall ") + r.h, r.s && tx("مقعد ", "Seat ") + r.s]})).concat(W, L.map(r => ({d: r.d, s: r.s || "", e: r.e || "", t: r.sub || r.t, p: [r.sub ? r.t : "", r.room]})))
    .filter(r => r.d && Date.parse(`${r.d}T${r.e || r.s || "23:59"}:00+03:00`) > Date.now()).sort((a, b) => (a.d + a.s).localeCompare(b.d + b.s)); };
// a teacher's lectures in the department's published weekly timetables, on the days of the coming week
// the teacher's weekly lectures in the next seven days, with the changes made on one date (depts/{did}/ttx): V = {me: mine, k, rid, d, f, e, c, h, to, who}
const week = () => { const V = D.chg || [], hall = h => h && tx("قاعة ", "Hall ") + h, row = (d, s, e, t, who, h) => ({d, s, e, t, p: [who, hall(h)]});
  return (D.week || []).flatMap(c => { for (let n = 0; n < 7; n++) { const d = today(n), wd = (new Date(d + "T12:00:00+03:00").getUTCDay() + 1) % 7; if (wd !== c.d) continue; const x = V.find(y => y.me && y.rid === c.rid && y.d === d && y.f === c.s && y.c === c.c); return x && x.k !== "hall" ? [] : [row(d, c.s, c.e, c.c, c.who, x ? x.to.h : c.h)]; } return []; })
    .concat(V.filter(x => (x.k === "move" && x.me) || x.sub).map(x => x.sub ? row(x.d, x.f, x.e, x.c, x.who, x.h) : row(x.to.d, x.to.f, x.to.e, x.c, x.who, x.to.h))); };
const EXW = () => K === "tch" ? ["مراقبة امتحانية: ", "Invigilation: "] : ["امتحان: ", "Exam: "];
const scored = () => (D.marks || []).filter(r => typeof r.mark === "number" && +r.w > 0).map(r => ({...r, pc: Math.max(0, Math.min(100, Math.round(r.mark / r.w * 100)))})), avg = () => { const R = scored(); return R.length ? Math.round(R.reduce((a, r) => a + r.pc, 0) / R.length) : null; };
const newsRow = (n, i, full) => `<li><span class="i">${i + 1}</span><div class="t"><b>${n.at > seenAt ? `<span class="sh-new">${bi("جديد", "New")}</span>` : ""}${esc(n.t)}</b><small>${n.k === "dep" ? bi(...({dept: ["رئاسة القسم", "Head of department"], dean: ["عمادة الكلية", "Deanship"], univ: ["رئاسة الجامعة", "University"]}[n.src] || ["إعلان القسم", "Department"])) : bi("رسالة إليك", "To you")}${n.by ? " · " + esc(n.by) : ""} · ${esc(F(n.at, {dateStyle: "medium"}))}</small>${full && n.x ? `<p class="sh-x">${esc(n.x)}</p>` : ""}${full && path(n.u) ? `<a class="sh-lk" href="${esc(path(n.u))}">${bi("فتح التفاصيل", "Open")}</a>` : ""}</div></li>`;
const latest = () => { const N = NEWS || []; return card(`<div class="sh-hd"><h2>${bi("أحدث الإعلانات", "Latest news")}</h2>${N.length ? more("news", "كل الإعلانات", "All news") : ""}</div>${N.length ? `<ul class="sh-l">${N.slice(0, 3).map((n, i) => newsRow(n, i)).join("")}</ul>` : NEWS ? none("لا إعلانات من قسمك حالياً.", "No announcements now.") : none("جارٍ التحميل…", "Loading…")}`); };
const PART = {
  now: () => { if (K === "own") return `<div class="sh-c">${latest()}</div>`; const C = coming().slice(0, 5), M = (D.marks || []).slice(-3).reverse();
    return `<div class="sh-2">${card(`<div class="sh-hd"><h2>${bi("مواعيدي القادمة", "Coming up")}</h2><a class="sh-lk" href="/exam/dept.html#tt">${bi("الجدول الكامل", "Full timetable")}</a></div>${C.length ? `<ul class="sh-l">${C.map(r => `<li><span class="sh-d">${esc(F(at(r.d), {weekday: tx("long", "short")}))}<b>${esc(F(at(r.d), {day: "numeric"}))}</b></span><div class="t"><b>${r.ex ? bi(...EXW()) : ""}${esc(r.t)}</b><small>${r.d <= today(1) ? dayWord(r.d) : esc(F(at(r.d), {month: "long"}))}${r.s ? ` · <bdi dir="ltr">${esc(r.s)}${r.e ? "–" + esc(r.e) : ""}</bdi>` : ""}${r.p.filter(Boolean).map(x => " · " + esc(x)).join("")}</small></div></li>`).join("")}</ul>` : none("لا مواعيد مسجّلة. تظهر هنا المحاضرات والامتحانات حين ينشرها أستاذك أو قسمك.", "Nothing yet. Lectures and exams appear here once your teacher or department publishes them.")}`)}
      <div class="sh-c">${latest()}
      ${M.length ? card(`<div class="sh-hd"><h2>${bi("أحدث درجاتي", "Latest marks")}</h2>${more("marks", "كشف الدرجات", "Mark sheet")}</div><ul class="sh-l">${M.map((r, i) => `<li><span class="i">${i + 1}</span><div class="t"><b>${esc(r.sub || r.ex)}</b><small>${esc([r.ty, r.t && F(r.t, {dateStyle: "medium"})].filter(Boolean).join(" · "))}</small></div><span class="sh-m"><bdi dir="ltr">${esc(r.mark)}${r.w !== "" ? " / " + esc(r.w) : ""}</bdi></span></li>`).join("")}</ul>`) : ""}</div></div>`; },
  serv: () => { const g = (a, e, L) => card(`<h2>${bi(a, e)}</h2><nav class="sh-sv${L.length > 8 ? " few" : ""}">${L.map(x => `<a href="${x[0]}">${bi(x[1], x[2])}</a>`).join("")}</nav>${L.length > 8 ? `<button type="button" class="sh-lk sh-al" data-all>${bi(`عرض الكل (${L.length})`, `Show all (${L.length})`)}</button>` : ""}`);
    if (K === "sub") return g("ابدأ من هنا", "Start here", [["/vlab/", "المختبرات الافتراضية", "Virtual labs"], ["/library.html", "المكتبة", "Library"], ["/quiz.html", "الاختبارات الذاتية", "Self tests"], ["/hub/", "مركز البوابة", "Hub"], ["/english/", "مدرّب الإملاء الإنجليزي", "English dictation"], ["/exam/role-request.html", "طلب صفة", "Ask for a role"]]);
    if (K === "tch") { const r = X.postOf(U), E = "/exam/teacher.html#tab=", Q = "/exam/coordinator.html#tab="; return (r.crd || r.dep ? g("أعمال مقرر القسم", "Coordinator's work", [[Q + "req", "الطلبة الجدد", "New students"], [Q + "cases", "الطلبات والإجازات", "Requests and leave"], [Q + "rolls", "قوائم الطلبة", "Student lists"], [Q + "tt", "الجدول الأسبوعي", "Weekly timetable"], [Q + "places", "إشغال القاعات والمختبرات", "Halls and labs in use"], [Q + "exams", "الجداول الامتحانية", "Exam timetables"], [Q + "tch", "الأساتذة وتقييماتهم", "Teachers and evaluations"], [Q + "ann", "التبليغات", "Announcements"]]) : "")
      + (r.head ? g("أعمال رئيس القسم", "Head's work", [[Q + "tch", "الأساتذة وتقييماتهم", "Teachers and evaluations"], [Q + "rep", "التقرير الدوري", "Report"], [Q + "abs", "غيابات الطلبة", "Absences"], [Q + "pay", "أجور المسائي", "Evening pay"]]) : "")
      + (r.exc ? g("أعمال اللجنة الامتحانية", "Exam committee", [["/exam/committee.html#com-list", "كشوف السعي", "Coursework sheets"], ["/exam/committee.html#com-new", "إدخال كشف ورقي", "Enter a paper sheet"], ["/exam/committee.html#com-miss", "سعي لم يصل", "Not received"]]) : "")
      + g("أعمال التدريس", "Teaching", [[E + "new", "امتحان جديد", "New exam"], [E + "past", "الامتحانات السابقة", "Past exams"], [E + "paper", "درجات الاختبارات الورقية", "Marks of paper tests"], [E + "saai", "السعي إلى اللجنة الامتحانية", "Coursework to the committee"], [E + "banks", "بنوك الأسئلة", "Question banks"], ["/exam/teacher.html#requests", "طلبات الطلاب", "Student requests"],
        ["/exam/attendance.html", "سجل الحضور", "Attendance"], ["/exam/tasks.html", "الواجبات", "Assignments"], ["/exam/live.html", "الجلسات المباشرة", "Live sessions"], ["/exam/dept.html#tt", "جدولي الأسبوعي", "My timetable"], ["/exam/dept.html#places", "إشغال القاعات والمختبرات وحجزها", "Halls and labs: use and booking"], ["/exam/dept.html#inv", "جدول المراقبات", "Invigilation"], ["/exam/dept.html#pay", "أجور المحاضرات المسائية", "Evening pay"], ["/exam/booking.html", "حجوزات لوحات المختبر", "Lab boards"], ["/exam/devices.html", "سجل أجهزة المختبر", "Lab equipment"], ["/vlab/", "المختبرات الافتراضية", "Virtual labs"]]); }
    return g("الخدمات الدراسية", "Study services", [["/exam/dept.html#tt", "الجدول الأسبوعي", "Weekly timetable"], ["/exam/dept.html#exams", "جدول الامتحانات والمقاعد", "Exams and seats"], ["/exam/my-section.html", "صفحة الشعبة ولوحة الإعلانات", "Section page and notices"], ["/exam/tasks.html", "الواجبات واستبيان المادة", "Assignments and survey"], ["/exam/", "دخول الامتحان بالباركود", "Enter an exam by its QR"], ["/exam/attendance.html", "سجل الحضور", "Attendance"], ["/exam/live.html", "الجلسات المباشرة", "Live sessions"], ["/exam/dept.html#ask", "تقديم طلب إلى القسم", "Send a request"],
      ["/exam/booking.html", "حجز لوحات المختبر", "Lab board booking"], ["/exam/safety.html", "اختبار السلامة المختبرية", "Lab safety test"], ["/vlab/", "المختبرات الافتراضية", "Virtual labs"], ["/library.html", "المكتبة", "Library"], ["/teachers/", "الهيئة التدريسية", "Teaching staff"]]); },
  news: () => { const A = NEWS || [], L = A.filter(n => (!nf.k || n.k === nf.k) && (!nf.d || n.at > Date.now() - nf.d * 864e5)), b = (k, a, e) => `<button type="button" data-nk="${k}" aria-pressed="${nf.k === k}">${bi(a, e)}</button>`;
    return card(`<h2>${bi("الإعلانات", "Announcements")}</h2>${A.length ? `<div class="sh-f">${b("", "الكل", "All")}${b("dep", "إعلانات القسم", "Department")}${b("me", "رسائل إليك", "To you")}<select data-nd aria-label="${tx("المدة", "Period")}">${[[0, "كل المدد", "Any time"], [1, "آخر 24 ساعة", "Last 24 hours"], [7, "آخر 7 أيام", "Last 7 days"], [30, "آخر 30 يوماً", "Last 30 days"]].map(o => `<option value="${o[0]}"${nf.d === o[0] ? " selected" : ""}>${tx(o[1], o[2])}</option>`).join("")}</select><small>${bi(`المعروض ${L.length} من ${A.length}`, `${L.length} of ${A.length}`)}</small></div>${L.length ? `<ul class="sh-l">${L.map((n, i) => newsRow(n, i, 1)).join("")}</ul>` : none("لا إعلان بهذا الاختيار.", "Nothing matches.")}` : NEWS ? none("لا إعلانات حالياً. تظهر هنا إعلانات القسم والرسائل الموجّهة إليك.", "Nothing now. Department announcements and notes to you appear here.") : none("جارٍ التحميل…", "Loading…")}`); },
  classes: () => { const L = D.classes; return card(`<div class="sh-hd"><h2>${bi("شُعبي الدراسية", "My sections")}</h2><a class="sh-lk" href="/exam/teacher.html#tab=mine">${bi("إدارة المقررات والشُّعب", "Manage")}</a></div>${!L ? none("جارٍ التحميل…", "Loading…") : L.length ? `<ul class="sh-l">${L.map((c, i) => `<li><span class="i">${i + 1}</span><div class="t"><b>${esc(c.sub || c.name)}</b><small>${esc([c.sub ? c.name : "", c.stage && tx("المرحلة ", "Year: ") + c.stage].filter(Boolean).join(" · "))}</small><a class="sh-lk" href="/exam/my-section.html#c=${esc(c.id)}">${bi("صفحة الشعبة ولوحة الإعلانات", "Section page and notices")}</a></div><a class="btn ghost" href="/exam/section.html#c=${esc(c.id)}">${bi("فتح", "Open")}</a></li>`).join("")}</ul>` : none("لا شُعب باسمك بعد. أنشئ شعبتك الأولى من «إدارة المقررات والشُّعب».", "No sections yet. Make the first one from “Manage”.")}`); },
  mail: () => `<div class="sh-tb"><button type="button" class="btn blue" data-log>${bi("سجل الرسائل الواردة والصادرة", "Received and sent log")}</button><a class="btn ghost" href="/teachers/">${K === "stu" || K === "sub" ? bi("مراسلة أستاذ", "Write to a teacher") : bi("الهيئة التدريسية ومراسلتها", "Teaching staff")}</a></div>`,
  trend: () => { const R = scored().slice(-10), a = avg(); if (!R.length) return ""; const top = Math.max(...scored().map(r => r.pc));
    return card(`<div class="sh-hd"><h2>${bi("مسار درجاتي", "How my marks are going")}</h2><small>${bi(`المعدل ${a}% · أعلى نسبة ${top}%`, `Average ${a}% · best ${top}%`)}</small></div>${R.length > 1 ? `<div class="sh-bars">${R.map(r => `<div title="${esc([r.sub, r.ex, r.date].filter(Boolean).join(" · "))}"><b>${r.pc}%</b><i style="height:calc((100% - 48px)*${r.pc / 100})"></i><span>${esc(r.sub || r.ex)}</span></div>`).join("")}</div>` : none("يظهر الرسم بعد درجتين أو أكثر.", "The chart appears after two marks.")}`); },
  rec: () => card(`<h2>${bi("سجلاتي الأخرى", "My other records")}</h2><nav class="sh-sv">${[["/exam/attendance.html", "سجل الحضور", "Attendance"], ["/exam/tasks.html", "الواجبات وتقييمها", "Assignments"], ["/exam/dept.html", "النتائج والطلبات لدى القسم", "Results and requests"]].map(x => `<a href="${x[0]}">${bi(x[1], x[2])}</a>`).join("")}</nav>`)
};

/* ---------- header ---------- */
// one sentence: the most pressing thing first, with the button that does it
function pressing() {
  const C = coming()[0], miss = +(localStorage.getItem("mhk-miss:" + low(U.email)) || 0), un = D.chat || 0;
  if (K === "own" && D.req) return [bi(`${D.req === 1 ? "طلب توثيق واحد ينتظر" : D.req === 2 ? "طلبا توثيق ينتظران" : D.req + (D.req < 11 ? " طلبات توثيق تنتظر" : " طلب توثيق ينتظر")} قرارك.`, `${D.req} verification request${D.req > 1 ? "s" : ""} waiting for you.`), "/exam/teacher.html?admin#tab=req", "فتح الطلبات", "Open requests"];
  if (D.ex) return [bi("لديك امتحان مفتوح الآن.", "An exam is open for you now."), "home", "عرض الامتحان", "See the exam"];
  if ($("mhk-wait")) return [bi("لديك طلبات أو دعوات بانتظار ردك.", "Requests or invitations are waiting for your answer."), "home", "الرد عليها", "Answer them"];
  if (C && C.ex && C.d <= today(2)) return [`${bi(...(K === "tch" ? ["مراقبتك القادمة", "Your next invigilation"] : ["امتحانك القادم", "Your next exam"]))}: <b>${esc(C.t)}</b>، ${dayWord(C.d)} <bdi dir="ltr">${esc(C.s)}</bdi>`, "/exam/dept.html#" + (K === "tch" ? "inv" : "exams"), ...(K === "tch" ? ["القاعة والتفاصيل", "Hall and details"] : ["القاعة والمقعد", "Hall and seat"])];
  if (un) return [bi(`لديك ${un === 1 ? "رسالة غير مقروءة" : un === 2 ? "رسالتان غير مقروءتين" : un + (un < 11 ? " رسائل غير مقروءة" : " رسالة غير مقروءة")}.`, `${un} unread message${un > 1 ? "s" : ""}.`), "me-chat", "فتح الرسائل", "Open messages"];
  if (C) return [`${bi(C.ex ? (K === "tch" ? "مراقبتك القادمة" : "امتحانك القادم") : "محاضرتك القادمة", C.ex ? (K === "tch" ? "Your next invigilation" : "Your next exam") : "Your next lecture")}: <b>${esc(C.t)}</b>، ${dayWord(C.d)}${C.s ? ` <bdi dir="ltr">${esc(C.s)}</bdi>` : ""}`, "/exam/dept.html#tt", "عرض الجدول", "Timetable"];
  if (miss) return [bi("ملفك غير مكتمل. إكماله يربطك بشعبتك وإعلاناتها.", "Your profile is not complete. Completing it links you to your section."), "/account.html#edit", "إكمال الملف", "Complete it"];
  if (K === "own") return [bi("لا طلبات تنتظر قرارك الآن.", "No requests are waiting for you."), "/exam/teacher.html?admin", "لوحة المطور", "Developer dashboard"];
  if (K === "tch") return [bi("لا شيء عاجل اليوم. شُعبك وامتحاناتك في لوحة الأستاذ.", "Nothing urgent today. Your sections and exams are on the teacher dashboard."), "/exam/teacher.html", "لوحة الأستاذ", "Teacher dashboard"];
  if (K === "sub") return [bi("اختر صفتك في البوابة لتُفتح لك صلاحياتها.", "Choose your role on the portal to open its permissions."), "/exam/role-request.html", "طلب صفة", "Ask for a role"];
  return [bi("لا شيء عاجل اليوم. وقت مناسب لتجربة جديدة في المختبر الافتراضي.", "Nothing urgent today. A good time for a new virtual experiment."), "/vlab/", "بدء تجربة", "Start one"];
}
const nameOf = () => { const c = ls.get("mhk-prof:" + U.uid, null) || (() => { try { return JSON.parse(sessionStorage.getItem("mhk-prof:" + U.uid)); } catch (e) { return null; } })() || {}; return {...c, ...P, name: c.name || P.name || U.displayName || low(U.email).split("@")[0], photo: c.photo || U.photoURL || ""}; };
function dial() {
  const SN = window.SiteNav, L = SN && SN.LEVELS && SN.LEVELS[K], v = D.lvl; if (!L) return ""; const n = v ? v.n : 0, f = v ? Math.min(1, v.pct / 100) : 0, k = L.length, deg = v ? (n - 1 + (n >= k ? .5 : f)) / k * 180 : 0;
  const pt = (a, r) => [100 - r * Math.cos(a * Math.PI / 180), 96 - r * Math.sin(a * Math.PI / 180)].map(x => x.toFixed(1)).join(" ");
  const arc = (i, x) => `<path d="M${pt(i * 180 / k + 1.5, 78)}A78 78 0 0 1 ${pt((i + 1) * 180 / k - 1.5, 78)}" fill="none" stroke="${x[3]}" stroke-width="12" opacity="${i < n ? 1 : .24}"/>`;
  const tick = Array.from({length: k * 4 + 1}, (_, i) => { const a = i * 180 / (k * 4); return `<path d="M${pt(a, 67)}L${pt(a, i % 4 ? 63 : 58)}" stroke="#10202a" stroke-width="${i % 4 ? .8 : 1.6}"/>`; }).join("");
  return `<svg viewBox="0 0 200 108" aria-hidden="true">${L.map((x, i) => arc(i, x)).join("")}${tick}<g class="sh-nd" style="transform:rotate(${sh && sh.dataset.up ? deg : 0}deg)"><path d="M104 96L36 96" stroke="#b3261e" stroke-width="2.6" stroke-linecap="round"/></g><circle cx="100" cy="96" r="7" fill="#10202a"/></svg>
    <b>${v ? bi(esc(L[n - 1][1]), esc(L[n - 1][2])) : bi("مستواي", "My level")}</b><small>${!v ? "…" : v.left ? bi(`المستوى ${n} من ${k}، باقي ${v.left} للتالي`, `Level ${n} of ${k}, ${v.leftEn} to go`) : bi("بلغت أعلى مستوى", "The top level")}</small>`;
}
// the posts, then where the person studies or works
const line = p => { const r = X.postOf(U), J = K === "own" ? [tx("مطوّر البوابة", "Portal developer")] : K === "sub" ? [tx("مستخدم", "User")] : K === "tch" ? [r.head && tx("رئيس القسم", "Head of department"), r.crd && tx("مقرر القسم", "Department coordinator"), r.dep && tx("وكيل المقرر", "Deputy coordinator"), r.exc && tx("عضو اللجنة الامتحانية", "Exam committee member"), p.title || tx("أستاذ", "Teacher")] : [(r.rep || D.rep) && tx("ممثل الشعبة", "Section representative")];
  return J.concat(p.dept, K === "stu" ? [p.stage && tx(/^(خريج|بلا)/.test(p.stage) ? "" : "المرحلة ", "Year: ") + p.stage, p.section && p.section !== "بدون شعبة" && tx("شعبة ", "Section ") + p.section, p.shift] : [p.univ || p.inst]).filter(Boolean).map(esc).join(" · "); };
const last = {}; const put = (e, h) => { if (e && last[e.id || e.dataset.s] !== h) { last[e.id || e.dataset.s] = h; e.innerHTML = h; } };
function draw() {
  if (!sh) return; const p = nameOf(), w = String(p.name).trim().split(/\s+/), first = /^(عبد|أبو|ابو)$/.test(w[0]) && w[1] ? w[0] + " " + w[1] : w[0], h = +new Intl.DateTimeFormat("en-GB", {hour: "numeric", hour12: false, timeZone: "Asia/Baghdad"}).format(new Date()), am = h >= 4 && h < 12, q = pressing(), m = avg(), lb = D.labs;
  const photo = /^(https:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(p.photo) ? p.photo : "";
  put($("sh-who"), `${photo ? `<img class="sh-av" src="${esc(photo)}" alt="" referrerpolicy="no-referrer">` : `<span class="sh-av" aria-hidden="true">${esc(first.slice(0, 1))}</span>`}<div><h1>${am ? bi("صباح الخير، ", "Good morning, ") : bi("مساء الخير، ", h >= 18 || h < 4 ? "Good evening, " : "Good afternoon, ")}${esc(first)}</h1><p class="sh-ac">${line(p)}</p></div>`);
  put($("sh-sw"), X.posts(U).slice(1).map(x => `<a href="${x[0]}">${bi(x[1], x[2])}</a>`).join("") + X.quickBtn()); X.quickLoad();
  sh.classList.toggle("no-ex", !D.ex);   // no exam open: its card gives way to what is coming
  put($("sh-now"), `<p>${q[0]}</p>${q[1][0] === "/" ? `<a class="sh-go" href="${q[1]}">${bi(q[2], q[3])}</a>` : `<button type="button" class="sh-go" data-go="${q[1]}">${bi(q[2], q[3])}</button>`}`);
  if ($("sh-dial")) put($("sh-dial"), dial()); if ($("sh-dial") && D.lvl && !sh.dataset.up) { sh.dataset.up = 1; setTimeout(() => sh && put($("sh-dial"), dial()), 0); const n = $("sh-dial").querySelector(".sh-nd"); if (n) { delete last["sh-dial"]; const t = dial().match(/rotate\(([\d.]+)deg/); void n.getBoundingClientRect(); n.style.transform = `rotate(${t ? t[1] : 0}deg)`; last["sh-dial"] = dial(); } }
  const f = (t, a, e, v) => `<button type="button" data-go="${t}"><span>${bi(a, e)}</span><b><bdi dir="ltr">${v}</bdi></b></button>`;
  const un = f("me-chat", "رسائل غير مقروءة", "Unread messages", D.chat ?? 0), ex = f("labs", "التجارب المنجزة", "Experiments done", lb ? `${lb.got}/${lb.tot}` : "–"), C = K === "tch" ? coming() : [];
  put($("sh-fig"), K === "stu" ? f("cls", "المقررات المسجَّلة", "Courses", D.cls ?? "–") + f("marks", "معدل درجاتي", "Average mark", m === null ? "–" : m + "%") + ex + un
    : K === "tch" ? f("cls", "شُعبي الدراسية", "My sections", D.classes ? D.classes.length : "–") + f("home", "محاضرات اليوم الباقية", "Lectures left today", C.filter(r => !r.ex && r.d === today()).length) + f("home", "مراقبات قادمة", "Invigilation turns", C.filter(r => r.ex).length) + un
    : K === "own" ? `<button type="button" data-href="/exam/teacher.html?admin#tab=req"><span>${bi("طلبات بانتظار قرارك", "Requests waiting")}</span><b>${D.req ?? "–"}</b></button>` + un : ex + un);
  Object.keys(PART).forEach(k => { const e = sh.querySelector(`[data-s=":${k}"]`); if (e) put(e, PART[k]()); });
  const nw = (tab === "news" || seenNow ? 0 : (NEWS || []).filter(n => n.at > seenAt).length) + (D.chat || 0), B = {home: (D.ex || 0) + ($("mhk-wait") ? 1 : 0) + (K === "own" && D.req || 0), news: nw};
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
function mount(u, k) {
  if (sh) return; U = u; K = k || "stu"; T = TABS[K]; seenNow = false; seenAt = +ls.get("mhk-news-seen:" + u.uid, 0) || Date.now() - 7 * 864e5;
  sh = document.createElement("div"); sh.id = "sh"; sh.dataset.k = K;
  sh.innerHTML = `<header class="sh-top"><div><div class="sh-who" id="sh-who"></div><div class="sh-now" id="sh-now" aria-live="polite"></div></div>${/stu|tch/.test(K) ? `<button type="button" class="sh-dial" id="sh-dial" data-go="lvl"></button>` : ""}<nav class="dk-sw" id="sh-sw" aria-label="${tx("صفحاتي", "My pages")}"></nav></header>
    <div class="sh-fig" id="sh-fig"></div>
    <div class="sh-main"><div class="sh-nav" role="tablist" aria-label="${tx("أقسام صفحتي", "Sections of my page")}">${T.map(([k, a, e]) => `<button type="button" role="tab" id="sh-t-${k}" data-tab="${k}" aria-controls="sh-p-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg><span class="l">${bi(a, e)}</span><span class="s">${bi(...SHORT[k])}</span><span class="sh-n" id="sh-n-${k}"></span></button>`).join("")}${K === "tch" || K === "own" ? `<a href="${(r => K === "own" || r.crd || r.dep)(X.postOf(U)) ? "/exam/coordinator.html#tab=places" : "/exam/dept.html#places"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 20V10M19 20V10M9.5 20V10M14.5 20V10M3 10l9-6 9 6z"/></svg><span class="l">${bi("إشغال القاعات والمختبرات", "Halls and labs in use")}</span><span class="s">${bi("القاعات", "Halls")}</span></a>` : ""}</div>
    <div>${T.map(([k, , , S]) => `<div class="sh-p" role="tabpanel" id="sh-p-${k}" data-p="${k}" aria-labelledby="sh-t-${k}" hidden>${S.map(s => `<div class="sh-slot${FOLD[s] ? " sh-fo" : ""}" data-s="${s}">${FOLD[s] ? `<button type="button" class="sh-fb" aria-expanded="false">${bi(...FOLD[s])}</button>` : ""}</div>`).join("")}</div>`).join("")}</div></div>`;
  $("a-in").prepend(sh); document.body.classList.add("sh-on");
  sh.addEventListener("click", e => { const g = e.target.closest("[data-go],[data-href],.sh-nav [data-tab],[data-nk],[data-log],[data-all],.sh-fb"); if (!g) return;
    if (g.dataset.all !== undefined) { g.previousElementSibling.classList.add("all"); return; } if (g.matches(".sh-fb")) { g.setAttribute("aria-expanded", g.getAttribute("aria-expanded") !== "true"); return; }
    if (g.dataset.href) { location.href = g.dataset.href; return; }
    if (g.dataset.nk !== undefined) { nf.k = g.dataset.nk; draw(); } else if (g.dataset.log !== undefined) { const b = $("lg-btn"); if (b) b.click(); } else if (g.dataset.go === "me-chat") { show("news", 1); $("me-chat").scrollIntoView({block: "start"}); } else show(g.dataset.go || g.dataset.tab, 1); });
  sh.addEventListener("change", e => { if (e.target.matches("[data-nd]")) { nf.d = +e.target.value; draw(); } });
  sh.querySelector(".sh-nav").addEventListener("keydown", e => { const n = {ArrowDown: 1, ArrowUp: -1, ArrowLeft: ar() ? 1 : -1, ArrowRight: ar() ? -1 : 1}[e.key]; if (!n) return; e.preventDefault(); const i = T.findIndex(t => t[0] === tab), k = T[(i + n + T.length) % T.length][0]; show(k, 1); $("sh-t-" + k).focus({preventScroll: true}); });
  const h = location.hash.slice(1), t = (/^t=(\w+)$/.exec(h) || [])[1]; want = /^[\w-]+$/.test(h) && !/^(edit|scan|role|view|student)$/.test(h) ? h : "";
  show(T.some(x => x[0] === t) ? t : "home"); place(); obs.observe(document.querySelector("main"), {childList: true, subtree: true});
}
// back to the plain page: another account signed in, or the role changed
function off(keep) {
  if (!sh) { if (!keep) Object.keys(D).forEach(k => delete D[k]); return; } obs.disconnect(); const S = sh; sh = null;
  mark.forEach(([e, c]) => c.replaceWith(e)); mark = []; ["a-phone", "a-quick", "my-labtime", "my-level", "mhk-wait", "mk-state", "pf-str", "pf-sch"].forEach(id => { const e = $(id); if (e && S.contains(e)) $("a-in").append(e); });
  S.remove(); document.body.classList.remove("sh-on"); if (!keep) Object.keys(D).forEach(k => delete D[k]); Object.keys(last).forEach(k => delete last[k]); NEWS = null; P = {}; U = null;
}

/* ---------- announcements: the department's, and the notes sent to me; read again after half an hour at the soonest (the daily free quota) ---------- */
// my university and department: from the profile kept here, else read once
const whole = async () => { const p = nameOf(); if (p.univ && p.dept) return p; const x = await EXA.firestore().collection("profiles").doc(U.uid).get().then(d => d.data() || {}).catch(() => ({})); return {...p, ...Object.fromEntries(Object.entries(x).filter(e => e[1]))}; };
const code = f => new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/exam/" + f; s.onload = ok; s.onerror = no; document.head.append(s); }), loadCRD = () => code("crd-core.js");
// a teacher named in the weekly timetable is asked «هل أنت الأستاذ …؟», and a yes registers their courses (exam/ttme.js); T: the timetables when just read
async function ttme(T, slots) { const u = U; try { if (window.MHKV) return; if (!window.CRD) await loadCRD(); if (!window.AUTOLISTS) await code("autolists.js"); if (!window.TTME) await code("ttme.js"); const p = await whole(), e = sh && U === u && sh.querySelector('[data-s="tt-me"]'); if (!e) return; e.classList.add("ex");
  await TTME.card(e, {db: EXA.firestore(), em: low(u.email), name: p.name, dept: p.dept, did: CRD.did(p.univ || p.inst, p.dept), tts: T, slots}); } catch (x) { console.warn("ttme", x.code || x); } }
async function news() {
  const u = U, KN = "mhk-news:" + u.uid, c = ls.get(KN, null); if (c) { NEWS = c.L; draw(); if (Date.now() - c.t < 30 * 60e3) return; }
  const db = EXA.firestore(), em = low(u.email), ms = t => t && t.toMillis ? t.toMillis() : 0, L = []; let p; if (c && c.rep) D.rep = 1;
  try {
    if (!window.CRD) await loadCRD(); p = await whole();
    const did = window.CRD.did(p.univ || p.inst, p.dept), R = did && db.collection("depts").doc(did);
    const [a, o, n] = await Promise.all([R ? R.collection("ann").orderBy("at", "desc").limit(15).get() : {docs: []}, R ? R.collection("people").doc(em).get().then(d => d.data() || {}).catch(() => ({})) : {}, db.collection("notices").doc(u.uid).collection("n").orderBy("at", "desc").limit(15).get()]);
    const me = o.stage ? o : p;
    a.docs.forEach(d => { const x = d.data(); if ((x.to === "all" || x.to === K || K === "own") && (K !== "stu" || ["stage", "section", "shift"].every(k => !x[k] || x[k] === me[k]))) L.push({k: "dep", t: String(x.title || ""), x: String(x.text || ""), by: String(x.byName || ""), u: x.url || "", src: x.src || "", at: ms(x.at)}); });
    n.docs.forEach(d => { const x = d.data(); L.push({k: "me", t: String(x.title || ""), x: String(x.text || ""), by: String(x.from || ""), at: ms(x.at)}); });
    (o.msg || []).slice(-10).forEach(x => L.push({k: "me", t: tx("من مقرر القسم", "From the coordinator"), x: String(x.t || ""), by: "", at: ms(x.at)}));
    // the section's representative (exam/reps.js): the post shows beside the name and opens its page
    if (K === "stu" && R && !window.MHKV) { const q = await R.collection("reps").where("em", "==", em).limit(1).get().catch(() => null); if (q) { D.rep = q.empty ? 0 : 1; try { q.empty ? localStorage.removeItem("mhk-isrep:" + em) : localStorage.setItem("mhk-isrep:" + em, "1"); } catch (e) {} } }
    if (U !== u) return; NEWS = L.sort((x, y) => y.at - x.at); ls.set(KN, {t: Date.now(), L: NEWS, rep: D.rep || 0});
  } catch (e) { console.warn("news", e.code || e); if (U === u) NEWS = NEWS || []; }
  if (sh && tab === "news") ls.set("mhk-news-seen:" + u.uid, Date.now()); draw();
}

/* ---------- a teacher's sections and weekly lectures; kept an hour on the device, so opening the page costs nothing ---------- */
async function work() {
  const u = U, KW = "mhk-work:" + u.uid, c = ls.get(KW, null), use = o => { D.classes = o.C; D.week = o.W; D.chg = o.V; D.lec = o.X; draw(); }; if (c) { use(c); if (c.V && Date.now() - c.t < 60 * 60e3) return ttme(); }
  const db = EXA.firestore(), em = low(u.email);
  try {
    if (!window.CRD) await loadCRD(); const CR = window.CRD, p = await whole(), did = CR.did(p.univ || p.inst, p.dept), R = did && db.collection("depts").doc(did);
    const [q, d, t, h] = await Promise.all([db.collection("classes").where("ownerEmail", "==", em).get(), R ? R.get().then(x => x.data() || {}).catch(() => ({})) : {}, R ? R.collection("tt").where("pub", "==", true).get().catch(() => ({docs: []})) : {docs: []}, R ? R.collection("ttx").get().catch(() => ({docs: []})) : {docs: []}]);
    const C = q.docs.map(x => { const v = x.data(); return {id: x.id, sub: String(v.subjectName || ""), name: String(v.name || ""), stage: String(v.stage || "")}; }), slots = d.slots || CR.dept0.slots, Z = {};
    for (const x of q.docs) { const v = x.data(), sc = await CR.follow(db, v.sched).catch(() => v.sched || {}); Z[x.id] = ["c1", "c2"].flatMap(k => ((sc || {})[k] || {}).rows || []).filter(r => r.d >= today() && r.st !== "off").slice(0, 4).map(r => ({d: r.d, s: r.s || "", e: r.e || "", t: r.t || "", room: r.room || "", sub: v.subjectName || v.name || ""})); }
    const W = t.docs.flatMap(x => { const v = x.data(); return CR.blocks((v.cells || []).filter(c => CR.isTch(c, em, p.name)), slots[v.shift]).filter(b => b.tm).map(b => ({d: b.d, s: b.tm[0], e: b.tm[1], c: String(b.c || ""), h: String(b.h || ""), rid: x.id, who: CR.rname(v, !ar())})); });
    const V = h.docs.flatMap(x => { const v = x.data(); return (v.L || []).filter(y => (y.to && y.to.d ? y.to.d : y.d) >= today()).map(y => ({me: CR.isTch({t: y.t, te: y.te}, em, p.name), sub: y.k === "sub" && CR.isTch({t: y.nt, te: y.ne}, em, p.name), k: y.k, rid: x.id, d: y.d, f: y.f, e: y.e, c: String(y.c || ""), h: String(y.h || ""), to: y.to || null, who: CR.rname(v, !ar())})).filter(y => y.me || y.sub); });
    const o = {t: Date.now(), C, W, V, X: Z}; ls.set(KW, o); if (U === u) { use(o); ttme(t.docs.map(x => ({id: x.id, ...x.data()})), slots); }
  } catch (e) { console.warn("work", e.code || e); if (U === u && !D.classes) { D.classes = []; draw(); } }
}

// a link or button that scrolls to a part of the page opens the section it is in first (the profile form, a missing detail, the phone box…)
{ const go = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { const p = sh && this.closest && this.closest(".sh-p"); if (p && p.hidden) show(p.dataset.p); const f = p && this.closest(".sh-fo"); if (f) f.firstChild.setAttribute("aria-expanded", "true"); return go.apply(this, a); }; }
addEventListener("hashchange", () => { if (!sh) return; const h = location.hash.slice(1), t = (/^t=(\w+)$/.exec(h) || [])[1]; if (t) return show(t); if (/^[\w-]+$/.test(h) && $(h) && $(h).closest(".sh-p")) $(h).scrollIntoView({block: "start"}); });
new MutationObserver(() => { Object.keys(last).forEach(k => delete last[k]); draw(); }).observe(document.documentElement, {attributes: true, attributeFilter: ["data-lang"]});
setInterval(() => { if (sh && !document.hidden) draw(); }, 60e3);
const mine = !/[?&](u|id)=/.test(location.search);   // someone else's page keeps its own look
window.MHKHome = {on: (u, p, k) => { if (!mine) return; k = k || "stu"; if (U && U.uid !== u.uid) off(); else if (sh && K !== k) off(1); mount(u, k); P = p || {}; place(); news(); if (k === "tch") work(); }, off, show: k => show(k, 1)};
// known on this device: the dashboard is up at once in the role last seen, and its parts fill in as they arrive
if (mine && typeof EXA !== "undefined") EXA.auth().onAuthStateChanged(u => { if (!u) return off(); if (U && U.uid !== u.uid) off(); const c = ls.get("mhk-appr:" + low(u.email), null) || {}, k = X.isAdmin(u) ? "own" : c.t && window.MHKV !== "stu" ? "tch" : c.a ? "stu" : ""; if (k && !window.MHKV) { P = k === "tch" ? c.t : c.a || {}; mount(u, k); } });
})();
