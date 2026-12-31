/* The department coordinator (المقرر / المنسق): what the pages share. window.CRD
   - the coordinator's permissions, in one list (the security rules enforce them);
   - the department's key (did), its default lecture days and times, the students' statuses and the kinds of request;
   - the seating plan: students of different sections side by side.
   Data (exam project): coordinators/{email}, coordDir/{email}, crdProps/{email} and depts/{did}/… (firestore.exam.rules).
   Used by exam/coordinator.html, exam/dept.html and the developer's dashboard (exam/roles-admin.js). */
(() => {
"use strict";
const C = window.CRD = {};
// one post with every permission: no levels (the developer's decision, 28 Dec 2026)
C.LEVELS = [
  {n: 1, ar: "مقرر القسم", en: "Department coordinator", icon: "🗂️", color: "#9a5b00", perks: [
    ["استقبال الطلبة الجدد وتوثيقهم وتسجيلهم في القوائم الرسمية", "Receive, verify and register new students on the official lists"],
    ["البحث في جميع طلبة القسم أو مرحلة أو شعبة، ومقارنة القوائم الرسمية بالحسابات المسجّلة", "Search the whole department, a year or a section, and compare the official lists with the registered accounts"],
    ["إنشاء حساب للطالب، وفتح صفحته وتعديل بيانات حسابه واسمه في القائمة الرسمية (دون كلمة السر والمحادثات والدرجات)", "Make a student's account, open their page and edit the account's details and the official name (never the password, chats or marks)"],
    ["إرسال القائمة الرسمية للشعبة إلى أساتذة المرحلة، ودعوة طلبتها إلى الشُّعب", "Send a section's official list to that year's teachers and invite its students"],
    ["جلسة مباشرة لجميع طلبة القسم: صفحاتهم تتبع صفحته، والصوت والشاشة عبر Meet أو Zoom أو Teams", "A live session for the whole department: their pages follow his; voice and screen via Meet, Zoom or Teams"],
    ["إعداد الجدول الأسبوعي وتوزيعه على القاعات وإرساله إلى الأساتذة والطلبة", "Build the weekly timetable, assign halls, send it to teachers and students"],
    ["إلغاء محاضرة أو تأجيلها أو تبديل قاعتها أو أستاذها في تاريخ محدد، والبحث عن القاعات الشاغرة", "Cancel, postpone, or change the hall or teacher of a lecture on one date; find free halls"],
    ["متابعة إشغال القاعات والمختبرات، والموافقة على طلبات حجزها، والحجز المباشر", "See the halls and labs in use, answer booking requests, and book directly"],
    ["متابعة طلبات الطلبة ومشكلاتهم والرد عليها، والتبليغات والإنذارات", "Answer students' requests and problems, announcements and warnings"],
    ["تكليف ممثل واحد لكل شعبة، والموافقة على طلباته الإدارية أو رفضها", "Name one representative for each section, and approve or refuse their requests"],
    ["لوحة مشاكل المستخدمين: سبب كل مشكلة وخطوات حلها، وتحويل ما يحتاج موافقة إلى المطور", "Users' problems: the cause and steps of each, and passing on what needs the developer's approval"],
    ["كشف غيابات الطلبة في كل المقررات من سجلات الأساتذة", "See every student's absences, from the teachers' registers"],
    ["تدقيق استمارات أجور محاضرات الدراسة المسائية وإحالتها إلى رئيس القسم", "Check the evening lecture pay forms and pass them to the head"],
    ["إدارة القاعات وسعتها وأوقات المحاضرات", "Manage halls, their capacity and lecture times"],
    ["منح الإجازات الزمنية والمرضية والحالات الطارئة حتى 30 يوماً", "Grant hourly, sick and emergency leave up to 30 days"],
    ["تسجيل محاضر اجتماعات القسم وطباعة التقرير الدوري", "Keep the minutes and print the periodic report"],
    ["تكليف وكيل ينوب عنه حتى 31 يوماً", "Name a deputy for up to 31 days"],
    ["إعداد الجداول الامتحانية وتوقيتاتها وتوزيع المراقبين", "Build exam timetables and assign invigilators"],
    ["توزيع مقاعد الطلبة على القاعات الامتحانية، مع باركود لكل مقعد", "Seat students in the exam halls, with a code for each seat"],
    ["متابعة حضور الطلبة في القاعات الامتحانية", "Follow attendance in the exam halls"],
    ["نقل الطالب من شعبة إلى شعبة، ورفعه من القوائم", "Move a student between sections, or take them off the lists"],
    ["نقل الطالب بين الدراسة الصباحية والمسائية", "Move a student between morning and evening study"],
    ["ملف لكل أستاذ في القسم: صفحته ومقرراته وشُعبه ونشاطاته", "A file for each teacher: page, courses, sections and activity"],
    ["تقييم أداء الأساتذة سنوياً ورفعه إلى رئيس القسم", "Evaluate the teachers yearly and send it to the head of the department"],
    ["إضافة أساتذة القسم مباشرة", "Add the department's teachers directly"],
    ["استلام درجات الأساتذة النهائية وإعداد كشوف النتائج", "Collect the teachers' final marks and prepare the result sheets"],
    ["الرد على اعتراضات الطلبة على الدرجات", "Answer students' objections to marks"],
    ["إعلان النتائج وإرسالها إلى الطلبة", "Release the results to the students"],
    ["ترحيل الناجحين إلى المرحلة التالية", "Promote passing students to the next year"],
    ["حذف قوائم الشُّعب والكشوف القديمة", "Delete old section lists and result sheets"]]}];
// days of leave by S.lv: 4 = the coordinator, 1 = the deputy (within one day)
C.LEAVE_DAYS = [0, 0, 3, 14, 30];
C.level = () => C.LEVELS[0];
C.badge = n => { const l = C.level(n); return `<span class="rbadge" title="${l.ar}" style="display:inline-block;padding:1px 9px;border-radius:999px;font-size:.8em;font-weight:700;color:#fff;background:${l.color};white-space:nowrap">${l.icon} <span lang="ar">${l.ar}</span><span lang="en">${l.en}</span></span>`; };

// one key per department: "جامعة واسط" + "قسم الهندسة الكهربائية" and small spelling differences give the same key
const norm = s => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
C.norm = norm;
C.did = (univ, dept) => { const u = norm(univ).replace(/^(ال)?جامعه /, ""), d = norm(dept).replace(/^قسم /, ""); return u && d ? (u + "~" + d).replace(/ /g, "-").slice(0, 200) : ""; };

C.STAGES = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "ماجستير", "دكتوراه"];
C.SECTIONS = ["أ", "ب", "ج", "د", "هـ", "و", "بدون شعبة"];
C.SHIFTS = ["صباحي", "مسائي"];
C.rid = o => `${o.stage}_${o.section}_${o.shift}`;
C.rname = (o, en) => [en ? "Year " + o.stage : "المرحلة " + o.stage, o.section === "بدون شعبة" ? "" : (en ? "Section " : "شعبة ") + o.section, o.shift].filter(Boolean).join(" · ");
C.byRoll = (a, b) => C.STAGES.indexOf(a.stage) - C.STAGES.indexOf(b.stage) || C.SHIFTS.indexOf(a.shift) - C.SHIFTS.indexOf(b.shift) || C.SECTIONS.indexOf(a.section) - C.SECTIONS.indexOf(b.section);
C.DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"];
C.DAYS_EN = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu"];
C.dept0 = {halls: [], days: [1, 2, 3, 4, 5], slots: {"صباحي": ["8:30–10:30", "10:30–12:30", "12:30–2:30"], "مسائي": ["2:30–4:30", "4:30–6:30", "6:30–8:30"]}};
C.STATUS = {on: ["مستمر", "Enrolled"], defer: ["مؤجَّل", "Deferred"], off: ["مرقَّن قيده", "Struck off"], out: ["منقول إلى جهة أخرى", "Transferred out"], grad: ["متخرّج", "Graduated"]};
C.KINDS = {hour: ["إجازة زمنية", "Hourly leave", "⏱️"], sick: ["إجازة مرضية", "Sick leave", "🩺"], case: ["حالة طارئة (وفاة، زواج، ظرف خاص)", "Emergency", "🕊️"],
  sec: ["طلب نقل إلى شعبة أخرى", "Section change", "🔁"], shift: ["طلب نقل بين الصباحي والمسائي", "Morning/evening change", "🌗"], doc: ["طلب تأييد أو وثيقة", "Certificate or document", "📄"],
  appeal: ["اعتراض على درجة", "Objection to a mark", "⚖️"], prob: ["مشكلة أو شكوى", "Problem or complaint", "💬"], other: ["طلب آخر", "Other request", "📌"]};
C.ASK = Object.keys(C.KINDS).filter(k => k !== "appeal");   // an objection is sent from the result itself
C.leave = k => k === "hour" || k === "sick" || k === "case";
C.EXTYPE = {m1: ["امتحانات الشهر الأول", "First monthly exams"], m2: ["امتحانات الشهر الثاني", "Second monthly exams"], c1: ["امتحانات نهاية الكورس الأول", "First-semester finals"], c2: ["امتحانات نهاية الكورس الثاني", "Second-semester finals"], r2: ["امتحانات الدور الثاني", "Second-attempt exams"], x: ["امتحانات أخرى", "Other exams"]};
// may a coordinator of this level grant a leave of this kind and length (days)?
C.mayLeave = (lv, kind, from, to) => { const d = (to - from) / 864e5; if (!(d >= 0)) return false; return kind === "hour" ? d <= 1 : d <= C.LEAVE_DAYS[lv]; };

// The department's labs as places: {n name, fl floor, mt: 1 under maintenance (a hall may be too), c: the practical courses held there}. The coordinator changes them in «القاعات والأوقات»
// (depts/{did}.labs); until then, those of the department this portal began with.
const LABS0 = {"واسط~الهندسه-الكهربائيه": [["مختبر الإلكترونيك", "مختبر الالكترونيك"], ["مختبر الاتصالات والتقنيات", "مختبر الاتصالات", "مختبر التقنيات"], ["مختبر المكائن", "مختبر المكائن"], ["مختبر الشبكات", "مختبر الشبكات"], ["مختبر الحاسبات المركزي"], ["مختبر الحاسبات الثانوي", "مختبر الحاسبات", "مختبر المعمارية", "مختبر السيطرة"], ["مختبر القياسات", "مختبر القياسات", "مختبر الأسس"], ["مختبر الذكاء الاصطناعي والسيرفر"]].map(([n, ...c]) => ({n, fl: "", c, ...(n === "مختبر الحاسبات المركزي" ? {mt: 1} : {})}))};
C.labs = d => { const L = (d && Array.isArray(d.labs) ? d.labs : (d && LABS0[C.did(d.univ, d.dept)]) || []), k = n => C.labKey(n); return L.concat(((d && d.halls) || []).filter(h => lb(h) && !L.some(l => k(l.n) === k(h.n) || (l.c || []).some(c => k(c) === k(h.n)))).map(h => ({...h, c: h.c || []}))); };   // one entered among the halls counts too
const lb = h => !!h.lab || /مختبر|ورشة/.test(h.n || "");
C.halls = d => ((d && d.halls) || []).filter(h => !lb(h));
C.exHalls = d => C.halls(d).concat(C.labs(d).filter(l => +l.cap > 0).map(l => ({...l, lab: 1})));   // where an exam can be held: a lab only when its seats are set
C.FLOORS = ["الأرضي", "الأول", "الثاني", "الثالث", "الرابع"];
// «مختبر الكترونيك» and «مختبر الإلكترونيك» are one
C.labKey = s => norm(s).split(" ").map(w => w.replace(/^(ال)+(?=\S{2})/, "")).join(" ");
// where a lecture is held: the hall written in it, or the lab of its course; "" when nobody has said
C.placeOf = (v, d) => { const h = String(v.h || "").trim(), k = C.labKey(h || v.c), l = C.labs(d).find(x => C.labKey(x.n) === k || (x.c || []).some(c => C.labKey(c) === k)); return l ? l.n : h; };

// "2:30–4:30" → ["14:30", "16:30"]: an hour before 7 is in the afternoon
C.times = t => { const m = String(t || "").match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/); if (!m) return null; const f = (h, i) => String(+h < 7 ? +h + 12 : +h).padStart(2, "0") + ":" + i, a = f(m[1], m[2]); let b = f(m[3], m[4]); if (b <= a) b = String(+m[3] + 12).padStart(2, "0") + ":" + m[4]; return [a, b]; };
// the times of a day's lectures in their order: an evening's «7:30–8:30» after «6:30–7:30» is 19:30, not the morning
C.slotTimes = slots => { let last = ""; const up = x => String(+x.slice(0, 2) + 12).padStart(2, "0") + x.slice(2); return (slots || []).map(s => { let t = C.times(s); if (t && t[0] < last && +t[0].slice(0, 2) < 12) t = [up(t[0]), +t[1].slice(0, 2) < 12 ? up(t[1]) : t[1]]; if (t) last = t[0]; return t; }); };
// the people named in a timetable cell («م.م سالم + م.م هدى»), without their titles
C.names = t => String(t || "").replace(/\([^)]*\)/g, "").split(/\+|،|\n/).map(x => norm(x.replace(/^\s*(?:[أام]\s*\.\s*)*(?:[دمأا]\s*[.\s]\s*)?/, ""))).filter(Boolean);
// is this teacher in the cell: by the linked email, or by a name of two words or more that lies inside theirs, in order from the first
// compound names are one word however they are written: «عبد الحسين», «عبدالحسين» and «عبد حسين» are the same, so are «ابو بكر» and «ابوبكر»
C.joinName = n => String(n || "").replace(/(^| )(عبد|ابو|بو) (?=\S)/g, "$1$2").split(" ").map(x => x.replace(/^(عبد|ابو)ال(?=\S{2})/, "$1")).join(" ");
// is this teacher in the cell: by the linked email, or by a name of two words or more that lies inside theirs, in order from the first.
// The person's own name is read like the cell's, without a title («م.م.»، «د.») or a label before a colon; when it is the shorter
// of the two (two words), it must lie inside the cell's name instead
C.isTch = (c, em, name) => { if (c.te && c.te === em) return true; const W = C.joinName(C.names(String(name || "").replace(/^.*[:：]/, ""))[0] || "").split(" ").filter(Boolean); if (!W.length) return false;
  return C.names(c.t).some(n => { const w = C.joinName(n).split(" "); return w[0] === W[0] && ((w.length > 1 && w.every(x => W.includes(x))) || (W.length > 1 && W.every(x => w.includes(x)))); }); };
// an invigilator's hall is written beside the name: «سالم ناصر (قاعة 2)»; without it they are for all the row's halls
C.invHall = n => (/\(\s*قاعة\s+([^)]+?)\s*\)/.exec(String(n || "")) || [])[1] || "";
C.invOf = (r, em, name) => (r.inv || []).filter(v => (v.e && v.e === em) || (!v.e && C.isTch({t: v.n}, em, name)));
// lectures of following hours joined: [{d, s, n hours, c, t, te, h, k, tm: [from, to]}]
// every place a lecture can be held in: the department's halls and its laboratories. A laboratory saved in the list has lab: 1; until one is saved,
// they are the ones the practical lectures of the timetable are named after («مختبر المكائن»…)
C.isLab = c => /مختبر|ورشة/.test(String((c && c.c) || ""));
C.places = (dept, tts) => { const H = C.halls(dept), S = C.labs(dept); if (S.length) return H.concat(S.map(l => ({...l, lab: 1, cap: l.cap || 0}))); const M = new Map(); (Array.isArray(tts) ? tts : Object.values(tts || {})).forEach(t => (t.cells || []).forEach(c => { const n = String(c.c || "").trim().slice(0, 40), k = C.norm(n); if (c.k === "عملي" && C.isLab(c) && !M.has(k) && !H.some(h => C.norm(h.n) === k)) M.set(k, {n, cap: 0, lab: 1}); }));
  return H.concat([...M.values()].sort((a, b) => a.n.localeCompare(b.n, "ar"))); };
// is this the lecture's own laboratory: by its name, or by the courses set for it
C.ownLab = (h, v) => !!h.lab && [h.n, ...(h.c || [])].some(n => C.labKey(n) === C.labKey(v.c));
// the ones that suit a lecture: laboratories for a practical one, its own first; halls for the others; everything when the kind is not known
C.fit = (P, v) => { if (!v || !v.k) return P; const lab = v.k === "عملي", L = P.filter(h => !!h.lab === lab), own = h => C.ownLab(h, v); return !L.length ? P : lab ? [...L.filter(own), ...L.filter(h => !own(h))] : L; };
C.blocks = (cells, slots) => { const out = [], ST = C.slotTimes(slots); [...cells].sort((a, b) => a.d - b.d || a.s - b.s).forEach(c => { const p = out[out.length - 1], t = ST[c.s] || null; if (p && p.d === c.d && p.s + p.n === c.s && p.c === c.c && p.t === c.t && p.h === c.h) { p.n++; if (t && p.tm) p.tm = [p.tm[0], t[1]]; } else out.push({...c, n: 1, tm: t}); }); return out; };
// the 15-lecture rows (assets/schedule.js) with the changes made on one date: a changed row keeps its own time in o, and st says what happened
C.changes = (rows, L, c, hallOf, today) => { const n = s => String(s || "").trim().replace(/\s+/g, " "), room = h => { const q = h && hallOf(h); return h ? {hid: q ? q.id : "", room: q ? q.name : h} : {}; }, bare = r => { const {o, st, nt, ...x} = r; return o ? {...x, ...o} : x; }, old = new Date(Date.parse(today + "T12:00:00Z") - 120 * 864e5).toISOString().slice(0, 10);
  return rows.map(r => { if (!r.src) return r; const b = bare(r), x = (L || []).find(y => y.d === b.d && y.f === b.s && n(y.c) === n(c)); if (!x) return r.o && b.d < old ? r : b;   // an old change is no longer on record: the row stays as it was given
    const o = {d: b.d, s: b.s, e: b.e, hid: b.hid, room: b.room}, t = x.to || {}; return {...b, o, st: x.k, ...(x.k === "move" ? {d: t.d, s: t.f, e: t.e, ...room(t.h)} : x.k === "hall" ? room(t.h) : x.k === "sub" ? {nt: x.nt || ""} : {})}; }); };
// the same for a class read by a student or its teacher before the timetable itself was opened again: {c1, c2} as shown now, nothing saved
const TTXC = {}; C.follow = async (db, sched) => { const out = {...(sched || {})}, today = new Date(Date.now() + 108e5).toISOString().slice(0, 10);
  for (const k of ["c1", "c2"]) { const R = (out[k] || {}).rows || [], src = (R.find(r => r.src && ((r.o || r).d >= today || r.d >= today)) || {}).src; if (!src) continue; const [did, rid, c] = src.split("|"), L = await (TTXC[did + rid] = TTXC[did + rid] || db.collection("depts").doc(did).collection("ttx").doc(rid).get().then(d => (d.data() || {}).L || [], () => null)); if (L) out[k] = {...out[k], rows: C.changes(R, L, c, () => null, today)}; }
  return out; };
// clashes in the weekly timetables: the same teacher, hall or section at the same time of the same study
C.clashes = (cells, all) => { const out = [];
  cells.forEach((c, i) => { all.concat(cells.map((x, j) => ({...x, _j: j}))).forEach(o => { if (o._j === i || (o._j !== undefined && o._j < i)) return;
    if (o.d !== c.d || o.s !== c.s || o.shift !== c.shift) return;
    if (c.h && o.h && norm(c.h) === norm(o.h)) out.push({k: "hall", c, o}); if ((c.te && c.te === o.te) || C.names(c.t).some(n => n.includes(" ") && C.names(o.t).includes(n))) out.push({k: "tch", c, o}); if (o.rid === c.rid) out.push({k: "sec", c, o}); }); });
  return out; };

// The seating plan: rolls = [{rid, list: [{sid, n, e}]}], halls = [{n, cap, cols}]. Each seat takes a student whose section is
// not the one beside them or in front of them where that is possible, always drawing first on the section with most left.
C.seat = (rolls, halls, rnd = Math.random) => {
  const q = rolls.map(r => ({rid: r.rid, l: r.list.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])})), out = [];
  for (const h of halls) { const cols = Math.max(1, +h.cols || 5), S = [];
    for (let i = 0; i < h.cap; i++) { const left = q.filter(x => x.l.length); if (!left.length) break;
      const beside = i % cols ? S[i - 1].rid : "", front = i >= cols ? S[i - cols].rid : "", most = L => L.reduce((a, b) => (b.l.length > a.l.length ? b : a));
      const best = left.filter(x => x.rid !== beside && x.rid !== front), ok = left.filter(x => x.rid !== beside), p = most(best.length ? best : ok.length ? ok : left);
      S.push({...p.l.pop(), rid: p.rid, seat: i + 1, r: Math.floor(i / cols) + 1, c: i % cols + 1}); }
    if (S.length) out.push({h: h.n, cols, list: S}); }
  return {halls: out, left: q.reduce((a, x) => a + x.l.length, 0)}; };

// a table pasted from Excel: first line = headings, first column = the name
C.paste = t => { const rows = String(t || "").replace(/\r/g, "").split("\n").filter(l => l.trim()).map(l => l.split(l.includes("\t") ? "\t" : /[,،;]/).map(x => x.trim())); return {head: rows[0] || [], rows: rows.slice(1)}; };
C.num = v => { const s = String(v ?? "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace("٫", ".").trim(); return s === "" || isNaN(+s) ? null : +s; };
// a suggestion only, for the coordinator to correct: 50 passes; failing up to half of the courses = second attempt
C.verdict = v => { const m = v.map(C.num); if (m.some(x => x === null)) return ""; const f = m.filter(x => x < 50).length; return !f ? "ناجح" : f <= m.length / 2 ? "مكمِل" : "راسب"; };
// ---------- between the department and the teachers' own registers ----------
// The department of the signed-in person: {did, dept, univ}, from their profile or their teacher's record. Kept for the page's life.
let DID = null;
C.mine = (db, u) => DID || (DID = (async () => { const em = String(u.email || "").toLowerCase(), g = r => r.get().then(d => (d.exists ? d.data() : {})).catch(() => ({})), p = await g(db.collection("profiles").doc(u.uid)), t = p.univ && p.dept ? {} : await g(db.collection("teachers").doc(em)), univ = p.univ || t.inst || "", dept = p.dept || t.dept || ""; return {univ, dept, did: C.did(univ, dept)}; })());
const T0 = t => (t && t.toMillis ? t.toMillis() : 0), iq = m => new Date(m + 3 * 36e5).toISOString().slice(0, 10);
// does this granted leave cover this lecture? A leave of days covers every lecture dated in it; an hourly one only a lecture opened in it.
C.covers = (x, l) => { const a = T0(x.from), z = T0(x.to), s = T0(l.startAt); return z - a >= 20 * 36e5 ? l.date >= iq(a) && l.date <= iq(z) : !!s && iq(s) === l.date && s < z && (T0(l.closedAt) || s + 36e5) > a; };
C.isFor = (x, m) => (x.em ? x.em === String(m.email || "").toLowerCase() : norm(x.n) === norm(m.name));
// A class section's own teacher opened its register: mark «excused» whoever was on granted leave and has no record, then keep the
// section's count of absences for the coordinator. cls = the class, M = [{uid, email, name, at}], L = lectures with l.in = {uid: record}.
C.syncClass = async (db, u, cls, M, L) => {
  const {did} = await C.mine(db, u), em = String(u.email || "").toLowerCase(); if (!did || String(cls.ownerEmail || "").toLowerCase() !== em || window.MHKV) return 0;
  const D = db.collection("depts").doc(did), F = firebase.firestore, done = L.filter(l => l.status === "closed"); if (!done.length || !M.length) return 0; let n = 0;
  const first = done.map(l => l.date).sort()[0], E = await D.collection("excused").where("to", ">=", F.Timestamp.fromMillis(Date.parse(first + "T00:00:00+03:00"))).get().then(q => q.docs.map(d => d.data())).catch(() => []), b = db.batch();
  done.forEach(l => M.forEach(m => { if (l.in[m.uid] || !E.some(x => C.isFor(x, m) && C.covers(x, l))) return; const r = {uid: m.uid, email: String(m.email || "").toLowerCase(), name: String(m.name || "").slice(0, 80), by: "leave", st: "x"}; b.set(db.collection("classes").doc(cls.id).collection("lectures").doc(l.id).collection("in").doc(m.uid), {...r, at: F.FieldValue.serverTimestamp()}); l.in[m.uid] = {...r, at: F.Timestamp.now()}; n++; }));
  if (n) await b.commit();
  const rows = {}; M.forEach(m => { const o = {n: String(m.name || "").slice(0, 80), e: String(m.email || "").toLowerCase(), a: 0, x: 0, l: 0, t: 0}; done.forEach(l => { const r = l.in[m.uid]; if (!r && T0(m.at) > (T0(l.closedAt) || T0(l.startAt) || Date.parse(l.date))) return; o.t++; if (!r) o.a++; else if (r.st === "a") o.a++; else if (r.st === "x") o.x++; else if (r.st === "l") o.l++; }); rows[m.uid] = o; });
  const ref = D.collection("abs").doc(cls.id), rec = {subject: cls.subjectName || cls.name || "", teacher: cls.teacher || "", te: em, stage: cls.stage || "", section: cls.section || "", shift: cls.shift || "", n: done.length, rows}, sig = o => JSON.stringify([o.n, Object.keys(o.rows || {}).sort().map(k => { const r = o.rows[k]; return [k, r.n, r.a, r.x, r.l, r.t]; })]);
  const old = await ref.get().then(d => d.data()).catch(() => null); if (!old || sig(old) !== sig(rec)) await ref.set({...rec, at: F.FieldValue.serverTimestamp()}).catch(() => {});
  return n; };
C.seatURL = (xid, sid) => `${location.origin}/exam/invigilator.html#x=${encodeURIComponent(xid)}&k=${encodeURIComponent(sid)}`;
C.sid = () => "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* Two people on one list (coordinator, deputy, developer, or one person with two pages open): nobody's change may undo another's.
   C.stale(words, live): the error of a change that meets a newer one; live = the document as it stands now.
   C.mergeSt(base, mine, live): what I changed since I read the list (base → mine), put on the list as it stands now (live), field by field.
   The same field changed by both, or a student who has left the list meanwhile, stops the change. */
C.stale = (ar, en, live) => Object.assign(new Error(document.documentElement.dataset.lang === "en" ? en : ar), {stale: true, live});
C.mergeSt = (base, mine, live) => { base = base || {}; live = live || {}; const out = {...live}, J = v => JSON.stringify(v ?? ""), nm = C.norm;
  const hit = x => { throw C.stale(`غيّر مستخدم آخر بيانات «${x.n}» في القائمة بعد فتحك الصفحة، فلم يُحفظ تعديلك حتى لا يضيع تعديله.`, `Someone else changed “${x.n}” on the list after you opened the page, so your change was not saved over theirs.`, live); };
  for (const sid of new Set([...Object.keys(base), ...Object.keys(mine)])) { const a = base[sid], m = mine[sid], l = live[sid]; if (a && m && a === m) continue;
    if (!a) { if (Object.keys(live).some(k => !base[k] && k !== sid && nm(live[k].n) === nm(m.n))) hit(m); out[sid] = m; continue; }
    const F = m ? [...new Set([...Object.keys(a), ...Object.keys(m)])].filter(k => J(a[k]) !== J(m[k])) : null; if (F && !F.length) continue;
    if (!l) hit(a); if (!m) { if ([...new Set([...Object.keys(a), ...Object.keys(l)])].some(k => J(a[k]) !== J(l[k]))) hit(a); delete out[sid]; continue; }
    const o = {...l}; F.forEach(k => { if (J(l[k]) !== J(a[k]) && J(l[k]) !== J(m[k])) hit(a); if (m[k] === undefined) delete o[k]; else o[k] = m[k]; }); out[sid] = o; }
  if (Object.keys(out).length > 300) throw new Error(document.documentElement.dataset.lang === "en" ? "A section holds up to 300 names." : "الشعبة لا تتسع لأكثر من 300 اسم."); return out; };
/* A batch that reads before it writes. set/update/delete as in Firestore, and:
   roll(r, st, {stamp, mv, sent, rep, drop}): the list r becomes st, merged with the list as it stands now; the copy its teachers hold (sent) and its
     representative's copy (rep) follow. With drop, an emptied list is deleted. After commit, st itself holds the merged list.
   note(ref, data, text, ts): a line in a person's record, which keeps the last 20; lines sent at one moment are all kept.
   same(ref, seen): stops when the document is no longer the one I read (its register line lg differs). when(ref, test, ar, en): stops unless test(live).
   from(ref, f): f(live) gives [ref, data], written with the rest. */
C.wb = (db, D) => { const told = () => { try { dispatchEvent(new Event("mhk-settle")); } catch (e) {} },   // the change may have solved somebody's problem: exam/settle.js, by the bell
    W = [], R = [], N = [], G = [], X = [], w = {
    set: (...a) => (W.push(["set", a]), w), update: (...a) => (W.push(["update", a]), w), delete: (...a) => (W.push(["delete", a]), w),
    roll: (r, st, o) => { R.push({id: r.id, base: r.st, r, st, o}); return w; }, note: (ref, data, t, ts) => { N.push({ref, data, t, ts}); return w; }, from: (ref, f) => { X.push({ref, f}); return w; },
    when: (ref, ok, ar, en) => { G.push({ref, ok, ar, en}); return w; },
    same: (ref, seen) => w.when(ref, l => ((l && l.lg) || "") === ((seen && seen.lg) || "") && !!l === !!seen, "عدّل مستخدم آخر هذه البيانات بعد فتحك الصفحة.", "Someone else changed this after you opened the page."),
    commit: async () => { if (!(R.length + N.length + G.length + X.length)) { const b = db.batch(); W.forEach(([k, a]) => b[k](...a)); await b.commit(); return told(); }
      const done = await db.runTransaction(async tx => { const K = {}, get = ref => K[ref.path] = K[ref.path] || tx.get(ref).then(d => (d.exists ? d.data() : null)), roll = id => D.collection("rolls").doc(id), out = [], all = [...G, ...N, ...X].map(g => get(g.ref));
        R.forEach(q => { all.push(get(roll(q.id))); if (q.o.sent) all.push(get(D.collection("sent").doc(q.id))); if (q.o.rep) all.push(get(D.collection("reps").doc(q.id))); }); await Promise.all(all);
        for (const g of G) { const l = await get(g.ref); if (!g.ok(l)) throw C.stale(g.ar, g.en, l); }
        for (const q of R) { const l = await get(roll(q.id)), st = C.mergeSt(q.base, q.st, l && l.st), n = Object.keys(st).length, o = q.o, v = {stage: q.r.stage, section: q.r.section, shift: q.r.shift, ay: q.r.ay || o.ay}, s = o.sent && await get(D.collection("sent").doc(q.id)), p = o.rep && await get(D.collection("reps").doc(q.id)), x = p && st[p.sid];
          const mv = o.mv ?? ((l && l.mv) || ""); const keep = n || !o.drop; if (keep) tx.set(roll(q.id), o.stamp({...v, st, mv})); else tx.delete(roll(q.id));
          let S1 = null, P1 = null; if (s) { if (keep) { S1 = {...v, to: s.to || [], cls: s.cls || [], ...o.sent(st)}; tx.set(D.collection("sent").doc(q.id), o.stamp(S1)); } else tx.delete(D.collection("sent").doc(q.id)); }
          if (p) { if (x && (x.s || "on") === "on" && String(x.e || "").toLowerCase() === String(p.em || "").toLowerCase()) { P1 = {...p, n: x.n, L: C.repNames(st)}; tx.set(D.collection("reps").doc(q.id), o.stamp(P1)); } else tx.delete(D.collection("reps").doc(q.id)); }
          out.push({q, st, mv, S1, P1}); }
        for (const x of X) { const a = x.f(await get(x.ref)); tx.set(a[0], a[1]); }
        const by = {}; for (const q of N) { const p = by[q.ref.path] = by[q.ref.path] || {ref: q.ref, data: {}, msg: ((await get(q.ref)) || {}).msg || []}; Object.assign(p.data, q.data); p.msg = [...p.msg, {t: String(q.t).slice(0, 500), at: q.ts}].slice(-20); }
        W.forEach(([k, a]) => tx[k](...a)); Object.values(by).forEach(p => tx.set(p.ref, {...p.data, msg: p.msg}, {merge: true})); return out; });
      done.forEach(({q, st, mv, S1, P1}) => { const m = {...st}; Object.keys(q.st).forEach(k => delete q.st[k]); Object.assign(q.st, m); q.r.mv = mv; if (q.o.after) q.o.after(S1, P1); }); told(); }};
  return w; };
// what a section's representative sees of the list: name and whether an account is linked, never the email
C.repNames = st => Object.entries(st || {}).filter(([, x]) => (x.s || "on") === "on").map(([i, x]) => ({i, n: x.n, a: x.e ? 1 : 0})).sort((a, b) => a.n.localeCompare(b.n, "ar"));
})();
