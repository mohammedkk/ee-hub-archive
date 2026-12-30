/* Assignments and the course survey: what the section dashboard (exam/secwork.js) and the student's page (exam/tasks.js) share.
   No database here; tests/classwork.test.cjs runs it alone. */
(root => {
"use strict";
// ready rubrics: [criterion, criterion (English), mark, what the full mark asks for, the same in English]
const TPL = {
  solve: ["حل مسائل", "Problem set", [["صحة الحل والنتيجة النهائية", "Correct solution and result", 5, "النتائج صحيحة بوحداتها", "Results right, with units"], ["عرض خطوات الحل", "Working shown", 3, "كل خطوة مكتوبة ومبررة", "Every step written and justified"], ["الترتيب والوضوح", "Neatness and clarity", 2, "مقروء ومرتب", "Readable and in order"]]],
  report: ["تقرير مختبر", "Lab report", [["الهدف والنظرية", "Aim and theory", 2, "الهدف واضح والقوانين المستعملة مذكورة", "Clear aim, laws stated"], ["القياسات والجداول", "Measurements and tables", 3, "قراءات كاملة بوحداتها", "Complete readings with units"], ["الحسابات والرسوم", "Calculations and graphs", 2, "الحسابات صحيحة والمحاور معرّفة", "Correct work, labelled axes"], ["المناقشة والاستنتاج", "Discussion and conclusion", 3, "تفسير الفروق بين النظري والعملي", "Explains theory against practice"]]],
  project: ["مشروع أو تصميم", "Project or design", [["صحة الفكرة والتصميم", "Sound idea and design", 4, "التصميم يحقق المطلوب", "The design meets the need"], ["التنفيذ أو المحاكاة", "Build or simulation", 3, "يعمل ومدعوم بصور أو نتائج", "Works, shown by pictures or results"], ["التوثيق", "Documentation", 2, "مخطط وقائمة مكونات وشرح", "Diagram, parts list, explanation"], ["المصادر", "Sources", 1, "المصادر مذكورة", "Sources are given"]]],
  one: ["درجة واحدة بلا تفصيل", "One mark, no detail", [["الدرجة", "Mark", 10, "", ""]]]};
const LEVELS = [[1, "كامل", "Full"], [.75, "جيد", "Good"], [.5, "مقبول", "Fair"], [.25, "ضعيف", "Weak"], [0, "لا شيء", "None"]];
const QS = {
  goals: ["أهداف المادة كانت واضحة منذ البداية.", "The aims of the course were clear from the start."],
  explain: ["شرح الأستاذ واضح ومفهوم.", "The teacher's explanations were clear."],
  prep: ["المحاضرات منظمة ومحضّرة جيداً.", "Lectures were organised and well prepared."],
  ask: ["أستطيع أن أسأل وأحصل على جواب مفيد.", "I could ask and get a useful answer."],
  lab: ["التجارب العملية ساعدتني على فهم المادة.", "The experiments helped me understand the course."],
  kit: ["الأجهزة واللوحات في المختبر كافية وتعمل.", "Lab equipment was sufficient and working."],
  mat: ["الملازم والمحاكيات في البوابة مفيدة للدراسة.", "The portal's manuals and simulators were useful."],
  load: ["حجم الواجبات والتقارير مناسب للوقت المتاح.", "The amount of work suited the time available."],
  fair: ["الامتحانات والدرجات عادلة وتمثل ما درسناه.", "Exams and marks were fair and matched what we studied."],
  all: ["أنا راضٍ عن هذه المادة عموماً.", "Overall, I am satisfied with this course."]};
const SCALE = [[5, "أوافق تماماً", "Strongly agree"], [4, "أوافق", "Agree"], [3, "محايد", "Neutral"], [2, "لا أوافق", "Disagree"], [1, "لا أوافق أبداً", "Strongly disagree"]];
const r2 = x => Math.round(x * 100) / 100, NEED = 5;   // fewer answers than this are never shown (firestore.exam.rules)
const total = rub => r2((rub || []).reduce((s, x) => s + (+x.m || 0), 0));
// marks for the criteria → [clean marks, sum], or null when one is missing or out of range
const grade = (rub, v) => { const r = rub.map((c, i) => (v[i] === "" || v[i] == null ? NaN : +v[i])); return r.every((x, i) => x >= 0 && x <= +rub[i].m) ? [r.map(r2), r2(r.reduce((a, b) => a + b, 0))] : null; };
// where one student stands with one assignment
const state = (t, sub, mark, now) => mark ? "graded" : sub ? (sub.at > t.due ? "late" : "sent") : !t.open ? "closed" : now < t.due ? "todo" : t.late ? "lateok" : "missed";
// answers to one question of the survey
const quest = v => { const a = v.filter(x => x >= 1 && x <= 5), n = a.length; return {n, avg: n ? r2(a.reduce((s, x) => s + x, 0) / n) : null, agree: n ? Math.round(a.filter(x => x >= 4).length / n * 100) : null, d: SCALE.map(([k]) => a.filter(x => x === k).length)}; };
const link = s => { s = String(s || "").trim(); if (!s) return ""; try { const u = new URL(s); return u.protocol === "https:" && s.length <= 500 ? u.href.slice(0, 500) : null; } catch (e) { return null; } };
// one line of the home page's calendar, in Iraq's time
const dueRow = (t, ms) => { const d = new Date(ms + 108e5).toISOString(); return {date: d.slice(0, 10), s: d.slice(11, 16), c: t}; };
const pic = s => /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(String(s)) ? s : "";
const W = {TPL, LEVELS, QS, SCALE, NEED, total, grade, state, quest, link, pic, dueRow};
if (typeof module !== "undefined" && module.exports) module.exports = W; else root.WORK = W;
})(typeof window !== "undefined" ? window : globalThis);
