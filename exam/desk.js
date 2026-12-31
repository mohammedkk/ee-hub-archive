/* The frame of the work pages (exam/desk.css). It draws no data: it dresses what each page already draws, and does it again when the page
   redraws itself.
   - a page with a menu of its own ([data-tab] buttons in .tnav or .tabs): the menu becomes the side list, rail or sheet;
   - a page that is one long column of cards (data-cards="#root" on this script): each card with an id is a section, one shown at a time,
     and a card without an id stays with the one above it; the cards before the first id are always shown;
   - any other page: the header only.
   X.posts (exam/exam-core.js) lists the pages of the person's posts: the row under the title. */
(() => {
"use strict";
if (/[?&]embed=1/.test(location.search) && window.parent !== window) { document.body.classList.remove("desk"); return; }   // inside a work group: no frame
const me = document.currentScript, CARDS = me && me.dataset.cards, X = window.EXAM, main = document.querySelector("main"), $ = id => document.getElementById(id); if (!X || !main) return;
const bi = X.bi, en = () => document.documentElement.dataset.lang === "en";
document.body.classList.add("desk");
const S = {doc: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", list: "M4 6h16M4 12h16M4 18h10", people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5", person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.5 20.5a7.5 7.5 0 0 1 15 0", cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", home: "M4 11l8-7 8 7v9H4zM10 20v-6h4v6",
  chart: "M4 20h16M7 16v-5M12 16V6M17 16v-8", book: "M4 5.5A2 2 0 0 1 6 4h13v13H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h13", bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4", mail: "M3 6h18v13H3zM3 7l9 7 9-7", tool: "M14 6a4 4 0 0 0 5 5l-9 9a2.5 2.5 0 0 1-4-4l9-9zM14 6l3-3", qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2", bank: "M4 7c0-2 16-2 16 0v10c0 2-16 2-16 0zM4 7c0 2 16 2 16 0M4 12c0 2 16 2 16 0",
  hall: "M3 20h18M5 20V10M19 20V10M9.5 20V10M14.5 20V10M3 10l9-6 9 6z", seat: "M7 4v9h10V4M5 13h14M7 13v7M17 13v7", cash: "M3 7h18v10H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5", check: "M4 12l5 5L20 6", horn: "M4 10v4h3l7 4V6l-7 4zM17.5 9.5a4 4 0 0 1 0 5", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6", find: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5", chip: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4", plus: "M12 5v14M5 12h14", clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2", key: "M8 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 12h9M18 12v4", link: "M5 12h14M13 6l6 6-6 6", flask: "M9 3h6M10 3v6l-5 10a1.5 1.5 0 0 0 1.5 2h11a1.5 1.5 0 0 0 1.5-2L14 9V3M8 15h8"};
const ICON = {ov: "home", cht: "mail", new: "plus", past: "clock", paper: "doc", saai: "check", banks: "bank", mine: "book", prob: "tool", qr: "qr", req: "mail", alerts: "bell", users: "people", insp: "find", sys: "mail", stu: "people", staff: "person", crd: "list", head: "hall", exc: "check", own: "key", crs: "book", credit: "cash", sims: "chip", view: "eye",
  home: "home", cases: "mail", abs: "chart", rolls: "list", tt: "cal", halls: "hall", pay: "cash", exams: "doc", seats: "seat", tch: "person", res: "chart", ann: "horn", mins: "doc", dep: "people", rep: "person", log: "clock", grp: "people", sch: "cal", att: "check", exp: "flask", mk: "chart", hw: "doc", svy: "list", flw: "eye", chat: "mail", notes: "bell", inv: "eye", leave: "clock", ask: "mail", "com-list": "doc", "com-new": "plus", "com-miss": "bell", "lv-join": "key", "lv-start": "plus", "lv-my": "clock", "lv-rep": "person"};
const GROUP = {teacher: {new: ["الامتحانات والدرجات", "Exams and marks"], mine: ["الشُّعب والطلبة", "Sections and students"]}, admin: {req: ["المتابعة اليومية", "Every day"], users: ["الحسابات والصلاحيات", "Accounts and permissions"], crs: ["إدارة البوابة", "The portal"]}, coordinator: {req: ["شؤون الطلبة", "Students"], tt: ["الجداول والامتحانات", "Timetables and exams"], tch: ["إدارة القسم", "The department"]}}[/teacher\.html/.test(location.pathname) ? /[?&]admin/.test(location.search) ? "admin" : "teacher" : /coordinator\.html/.test(location.pathname) ? "coordinator" : ""] || {};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${S[ICON[k]] || S[k] || S.list}"/></svg>`;
// the picture before the words is dropped: the line icon beside them says it
const PIC = /^[^\p{L}\p{N}]*\p{Extended_Pictographic}[^\p{L}\p{N}«(]*/u, bare = e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.data.trim()) continue; if (PIC.test(n.data)) n.data = n.data.replace(PIC, ""); if (n.data.trim() && !(n.parentElement.lang === "ar")) break; } };

/* ---------- header ---------- */
const h1 = main.querySelector(":scope>h1"), top = document.createElement("header"); top.className = "dk-top";
if (h1) { const cr = main.querySelector(":scope>.crumb"), ld = h1.nextElementSibling; h1.before(top); if (cr) top.append(cr); top.append(h1); if (ld && ld.matches("p.lead,p.sub")) { if (/[?&]admin/.test(location.search)) ld.innerHTML = bi("الطلبات والحسابات والصلاحيات وإدارة البوابة في مكان واحد.", "Requests, accounts, permissions and the portal in one place."); top.append(ld); } top.insertAdjacentHTML("beforeend", `<nav class="dk-sw" aria-label="${en() ? "My pages" : "صفحاتي"}"></nav>`); }
const posts = u => { const n = top.querySelector(".dk-sw"); if (!n || !X.posts) return; const here = location.pathname.replace(/index\.html$/, "") + (/[?&]admin/.test(location.search) ? "?admin" : ""); n.innerHTML = u ? X.posts(u).map(p => `<a href="${p[0]}"${p[0] === here ? ' aria-current="page"' : ""}>${bi(p[1], p[2])}</a>`).join("") + X.quickBtn() : ""; if (u) X.quickLoad(); const c = n.querySelector("[aria-current]"); if (c && n.scrollWidth > n.clientWidth) n.scrollLeft += c.getBoundingClientRect().left - n.getBoundingClientRect().left - (n.clientWidth - c.offsetWidth) / 2; };
if (typeof EXA !== "undefined") EXA.auth().onAuthStateChanged(u => { posts(u); if (u) [1500, 6000].forEach(t => setTimeout(() => posts(EXA.auth().currentUser), t)); });   // again once the bell has read the person's posts

/* ---------- the list of sections ---------- */
let keepY = 0, open = null; const close = () => { if (!open) return; open.classList.remove("dk-open"); document.body.classList.remove("dk-lock"); const b = document.querySelector(".dk-cur"); if (b) { b.setAttribute("aria-expanded", "false"); b.focus({preventScroll: true}); } open = null; };
addEventListener("keydown", e => { if (e.key === "Escape") close(); });
document.addEventListener("click", e => { if (open && !e.target.closest(".dk-cur") && (!open.contains(e.target) || e.target.closest(".dk-nav button,.dk-nav a"))) setTimeout(close, 0); });
const isOn = b => b.classList.contains("on") || b.getAttribute("aria-current") === "true";
function label(n) { const c = n._cur; if (!c) return; const on = [...n.querySelectorAll("[data-tab]")].find(isOn), k = on ? on.dataset.tab : "", t = on ? [...on.childNodes].filter(x => !(x.nodeType === 1 && x.matches("svg,.cnt,.lv-n,.pb-n"))).map(x => x.outerHTML || X.esc(x.data)).join("") : "", more = [...n.querySelectorAll(".cnt,.lv-n,.pb-n")].reduce((a, x) => a + (+x.textContent || 0), 0), h = `${svg(k)}<span>${t}</span><small>${bi("كل الأقسام", "All sections")}${more ? ` (${more})` : ""} ▾</small>`; if (c._h !== h) c.innerHTML = c._h = h; }
// the cards above the list keep the whole width; the list stands beside everything under them
function lay(n) { const host = n.parentElement, K = [...host.children].filter(e => e !== n._cur), i = K.indexOf(n); if (n._i === i && K.slice(0, i).every(e => e.style.gridColumn)) return; n._i = i; K.slice(0, i).forEach(e => e.style.gridColumn = "1/-1"); host.style.gridTemplateRows = `repeat(${i + 60},auto) 1fr`; n.style.gridRow = `${i + 1}/-1`; }
function nav(n) {
  const L = [...n.querySelectorAll("[data-tab]")]; if (!L.length) return;
  if (!n._dk) { n._dk = 1; n.classList.add("dk-nav"); n.dataset.t = en() ? "Sections" : "أقسام اللوحة"; n.parentElement.classList.add("dk-grid");
    const c = n._cur = document.createElement("button"); c.type = "button"; c.className = "dk-cur noprint"; c.setAttribute("aria-expanded", "false"); c.setAttribute("aria-haspopup", "true"); n.before(c); c.onclick = () => { if (open) return close(); open = n; n.classList.add("dk-open"); document.body.classList.add("dk-lock"); c.setAttribute("aria-expanded", "true"); };
    const x = document.createElement("button"); x.type = "button"; x.className = "dk-x"; x.textContent = "✕"; x.setAttribute("aria-label", en() ? "Close" : "إغلاق"); n.append(x);
    n.addEventListener("scroll", () => keepY = n.scrollTop, {passive: true}); if (keepY) n.scrollTop = keepY; }
  [...n.querySelectorAll(":scope>[data-tab],:scope>a")].forEach(b => { if (b._dk) return; b._dk = 1; bare(b); const k = b.dataset.tab || "link"; b.insertAdjacentHTML("afterbegin", svg(k)); if (GROUP[k]) { const g = document.createElement("span"); g.className = "dk-g"; g.innerHTML = bi(...GROUP[k]); b.before(g); } });
  lay(n); label(n); if (!n._ob) { n._ob = new MutationObserver(() => label(n)); n._ob.observe(n, {subtree: true, childList: true, attributes: true, attributeFilter: ["class", "aria-current"]}); }
}

/* ---------- a long column of cards, one section at a time ---------- */
const NAME = {notes: ["تنبيهات تخصك", "Notes for you"], ann: ["تبليغات القسم", "Announcements"], tt: ["الجدول الأسبوعي", "Weekly timetable"], pay: ["أجور المحاضرات المسائية", "Evening pay"], exams: ["الامتحانات", "Exams"], inv: ["جدول المراقبات", "Invigilation"], leave: ["الطلبة المُجازون", "Students on leave"], res: ["النتائج", "Results"], ask: ["الطلبات والإجازات", "Requests and leave"], "com-list": ["كشوف السعي", "Coursework sheets"], "com-new": ["إدخال كشف ورقي", "Enter a paper sheet"], "com-miss": ["سعي لم يصل", "Not received"], "lv-join": ["الانضمام إلى جلسة", "Join a session"], "lv-start": ["بدء جلسة مباشرة", "Start a session"], "lv-my": ["جلساتي المباشرة", "My live sessions"], req: ["طلبات المحاضرات الأونلاين", "Online lecture requests"], "lv-rep": ["تمثيل الشعبة", "Section representative"]};
let cur = "";
function cards(root) {
  const K = [...root.children].filter(e => !e.matches(".dk-nav,.dk-cur,script,style")); let sec = ""; const M = []; K.forEach(e => { if (e.id && NAME[e.id]) { sec = e.id; M.push(sec); } e._sec = sec; }); if (M.length < 2) return;
  const want = location.hash.slice(1); if (!cur && M.includes(want)) cur = want; if (!M.includes(cur)) cur = M.includes("tt") && !M.includes("notes") ? "tt" : M[0];
  let n = root.querySelector(":scope>.dk-nav"); if (!n) { n = document.createElement("nav"); n.setAttribute("aria-label", en() ? "Sections" : "أقسام الصفحة"); n.innerHTML = M.map(k => `<button type="button" data-tab="${k}">${bi(...NAME[k])}</button>`).join(""); const f = K.find(e => e._sec); f.before(n); n.addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) pick(root, b.dataset.tab, 1); }); nav(n); } else lay(n);
  pick(root, cur);
}
function pick(root, k, user) { cur = k; [...root.children].forEach(e => { if (e._sec !== undefined && !e.matches(".dk-nav,.dk-cur")) { const h = !!e._sec && e._sec !== k; if (e.classList.contains("dk-hide") !== h) e.classList.toggle("dk-hide", h); } }); root.querySelectorAll(".dk-nav [data-tab]").forEach(b => { const v = String(b.dataset.tab === k); if (b.getAttribute("aria-current") !== v) b.setAttribute("aria-current", v); });
  if (user) { history.replaceState(null, "", location.pathname + location.search + "#" + k); const y = root.getBoundingClientRect().top; if (y < 0) root.scrollIntoView({block: "start"}); } }
if (CARDS) { const st = document.createElement("style"); st.textContent = ".dk-hide{display:none!important}"; document.head.append(st);
  // a link to a card opens its section first
  const go = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { const h = this.closest && this.closest(".dk-hide"); if (h && h._sec) pick(h.parentElement, h._sec); return go.apply(this, a); };
  addEventListener("hashchange", () => { const e = $(location.hash.slice(1)); if (e && e.closest(".dk-hide")) e.scrollIntoView(); }); }

function dress() { if (CARDS) { const r = document.querySelector(CARDS); if (r) cards(r); } else main.querySelectorAll("nav.tnav,.tabs").forEach(n => { if (n.querySelector("[data-tab]") && !n.closest(".dk-nav .dk-nav")) nav(n); });
  main.querySelectorAll("h1,h2").forEach(bare); main.querySelectorAll(".msg.err").forEach(plain);
  main.querySelectorAll(".tw:not([tabindex])").forEach(e => { if (e.scrollWidth > e.clientWidth + 1) { e.tabIndex = 0; if (!e.hasAttribute("role")) { e.setAttribute("role", "group"); e.setAttribute("aria-label", document.documentElement.lang === "en" ? "Table, scroll sideways" : "جدول يُمرَّر أفقياً"); } } }); }
// a bare code of the database never reaches the reader; and «could not reach the server» comes with a way to try again
function plain(e) { const t = e.textContent.trim(); if (/^(resource-exhausted|quota exceeded\.?.*)$/i.test(t)) { e.innerHTML = bi("بلغت البوابة حدّها اليومي من القراءة. أعد المحاولة لاحقاً.", "The portal reached its daily reading limit. Try again later."); }
  else if (/^(unavailable|deadline-exceeded|internal|aborted|.*client is offline\.?)$/i.test(t)) { e.innerHTML = bi("تعذّر الاتصال بقاعدة البيانات. تحقق من الإنترنت ثم أعد المحاولة.", "Could not reach the database. Check your connection and try again."); }
  else if (t === "permission-denied") { e.innerHTML = bi("ليست لحسابك صلاحية قراءة هذه البيانات.", "Your account may not read this data."); }
  else if (typeof EXA === "undefined" && !e._pl && /تعذّر الاتصال بالخادم/.test(t)) { e._pl = 1; const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.style.marginTop = "12px"; b.innerHTML = bi("إعادة المحاولة", "Try again"); b.onclick = () => location.reload(); e.after(b); } }
let q = 0; new MutationObserver(() => { if (q) return; q = 1; queueMicrotask(() => { q = 0; dress(); }); }).observe(main, {childList: true, subtree: true}); dress();
})();
