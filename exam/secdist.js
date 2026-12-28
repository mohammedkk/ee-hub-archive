/* Which section each student belongs to, from their own profile. window.SECDIST (plain functions, tested in tests/secdist.test.cjs)
   Profiles were typed by hand before the lists came: «C» for «ج», «المرحلى الاولى», a study written in the section's box. They are read here
   the way a person would; what is missing or unclear is never guessed, it is listed for the teacher. Used by exam/section.js. */
(function (root) {
"use strict";
const S = {}, strip = v => String(v == null ? "" : v).replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\u0640\u064B-\u0652]/g, "").replace(/\s+/g, " ").trim();
const YEARS = [["الأولى", /[اأ]ول[ىي]|^1$|first/i], ["الثانية", /ثاني[ةه]|^2$|second/i], ["الثالثة", /ثالث[ةه]|^3$|third/i], ["الرابعة", /رابع[ةه]|^4$|fourth/i], ["الخامسة", /خامس[ةه]|^5$|fifth/i]];
S.stage = v => { v = strip(v); if (!v || /خريج|دبلوم|ماجستير|دكتوراه/.test(v)) return ""; const y = YEARS.find(y => y[1].test(v)); return y ? y[0] : ""; };
S.section = v => { v = strip(v).replace(/^(ال)?شعب[ةه]\s*/, "").replace(/^["'(]|["')]$/g, ""); return {a: "أ", b: "ب", c: "ج", d: "د", "ا": "أ", "أ": "أ", "إ": "أ", "الف": "أ", "ألف": "أ", "ب": "ب", "باء": "ب", "ج": "ج", "جيم": "ج", "د": "د", "دال": "د", "ه": "هـ", "هـ": "هـ", "و": "و"}[v.toLowerCase()] || ""; };
S.shift = v => { v = strip(v); return /صباح/.test(v) ? "صباحي" : /مسا/.test(v) ? "مسائي" : ""; };
const other = p => { const u = strip(p.univ), d = strip(p.dept); return (u && !/واسط|wasit/i.test(u)) || (d && !/كهرب|electric/i.test(d)); };
S.read = p => ({stage: S.stage(p.stage), section: S.section(p.section), shift: S.shift(p.shift) || S.shift(p.section)});
S.fits = (p, c) => { const r = S.read(p); return !!r.stage && !!r.section && !!r.shift && r.stage === S.stage(c.stage) && r.section === S.section(c.section) && r.shift === S.shift(c.shift) && !other(p); };
/* people: [{id, email, name, role, univ, dept, stage, section, shift}]; classes: [{id, stage, section, shift, members: {uid: status}}] of one teacher
   → [{p, r, k, to: [class ids], at: [class ids], need: [fields]}]
   k: in (every matching section has them) | ready | wrong (sits in a section that is not the profile's) | pend (asked to join, waits for the teacher) | rej (refused by the teacher)
      | miss (the profile lacks something) | none (no such section with this teacher). Students of other years, departments or universities are left out. */
S.audit = (people, classes) => { const years = new Set(classes.map(c => S.stage(c.stage)).filter(Boolean)), out = [];
  people.forEach(p => { if (p.role !== "stu") return; const r = S.read(p), at = classes.filter(c => (c.members[p.id] || "") === "approved"), inAny = at.length > 0; if (!inAny && other(p)) return; if (!inAny && r.stage && !years.has(r.stage)) return;
    if (!inAny && !r.stage && !r.section && strip(p.stage)) return;   // a graduate or a school leaver who named no section
    const need = ["stage", "section", "shift"].filter(k => !r[k]), to = need.length ? [] : classes.filter(c => S.fits(p, c)), o = {p, r, need, to: to.map(c => c.id), at: at.map(c => c.id)};
    const off = !need.length && at.some(c => S.stage(c.stage) !== r.stage || (S.section(c.section) && S.section(c.section) !== r.section) || (S.shift(c.shift) && S.shift(c.shift) !== r.shift));
    o.k = off ? "wrong" : need.length ? (inAny ? "in" : "miss") : !to.length ? "none" : to.every(c => c.members[p.id] === "approved") ? "in" : to.some(c => !c.members[p.id]) ? "ready" : to.some(c => c.members[p.id] === "pending") ? "pend" : "rej"; out.push(o); });
  return out; };
root.SECDIST = S; if (typeof module !== "undefined") module.exports = S;
})(typeof window !== "undefined" ? window : globalThis);
