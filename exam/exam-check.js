/* What an exam timetable still lacks, and what it clashes with, found before the exam day. Reads only what the coordinator's page has already loaded.
   EXCHECK.run({x, others, dept, tt, rolls, today}) → [{k, date, sev, ar, en}], the nearest first:
     nohall / noinv  an exam to come with no hall or no invigilators
     cap             the halls of one sitting hold fewer than the students on the lists
     twohalls        one invigilator in two halls at the same time (also inside one exam)
     hallex          one hall for two exams of different timetables at the same time
     lecture         the hall, or the invigilator, has a lecture then in a year whose classes go on
   EXCHECK.load(x) → [{n, e, c, days}]: how many sittings each invigilator has. */
"use strict";
window.EXCHECK = (() => {
  const C = window.CRD, T = {}, hn = s => C.norm(s).replace(/^قاعه /, ""), over = (a, b) => a.date === b.date && a.from < b.to && b.from < a.to;
  const bare = n => String(n || "").replace(/\s*\(\s*قاعة[^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim(), who = v => C.names(v.n)[0] || C.norm(bare(v.n));
  const isIn = (a, b) => who(a).includes(" ") && C.isTch({t: bare(a.n)}, "", bare(b.n)), sameP = (a, b) => (a.e && b.e ? a.e === b.e : who(a) === who(b) || isIn(a, b) || isIn(b, a));   // «سالم ناصر» is «سالم ناصر جابر» unless their accounts differ
  const mine = (w, v) => { const h = C.invHall(v.n); return h ? [h] : (w.halls || []).length === 1 ? w.halls : []; };   // the hall this invigilator is known to be in
  const day = d => (new Date(d + "T12:00:00Z").getUTCDay() + 1) % 7;   // 0 = Saturday, as in C.DAYS
  const list = r => Object.values(r.st || {}).filter(s => (s.s || "on") === "on").length;
  T.run = ({x, others = [], dept, tt = {}, rolls = {}, today}) => {
    const out = [], rows = x.rows.filter(w => w.date >= today), add = (k, w, sev, ar, en) => { if (!out.some(o => o.ar === ar && o.date === w.date)) out.push({k, date: w.date, sev, ar, en}); };
    const nm = w => `${w.c} (${[w.stage, w.shift].filter(Boolean).join(" · ")})`, days = w => Math.round((Date.parse(w.date) - Date.parse(today)) / 864e5);
    // lectures that go on while others sit their exams: a year with exams of its own in this timetable has none
    const own = new Set(x.rows.filter(w => !w.shift).map(w => w.stage)), ownS = new Set(x.rows.map(w => w.stage + "|" + w.shift)), terms = dept.terms || {};
    const L = Object.values(tt).filter(t => t.pub && !own.has(t.stage) && !ownS.has(t.stage + "|" + t.shift)).flatMap(t => C.blocks(t.cells || [], (dept.slots || C.dept0.slots)[t.shift]).filter(b => b.tm).map(b => ({...b, T: t})));
    const on = (t, d) => ["c1", "c2"].map(k => (terms[k] || {})[t.stage]).some(q => q && q[0] && d >= q[0] && (!q[1] || d <= q[1]));
    const busy = (w, b) => b.d === day(w.date) && b.tm[0] < w.to && w.from < b.tm[1] && on(b.T, w.date);
    // the department's halls with no lecture and no other exam then
    const free = w => (dept.halls || []).map(h => h.n).filter(h => !L.some(b => b.h && hn(b.h) === hn(h) && busy(w, b)) && ![x, ...others.filter(o => o.id !== x.id && o.pub)].some(o => o.rows.some(b => b !== w && over(w, b) && (b.halls || []).some(q => hn(q) === hn(h)))));
    rows.forEach(w => { const near = days(w) <= 7 ? 2 : 1;
      if (!(w.halls || []).length) { const F = free(w); add("nohall", w, near, `بلا قاعة: ${nm(w)}${F.length ? ` · القاعات الخالية في هذا الوقت: ${F.join("، ")}` : ""}`, `No hall: ${nm(w)}${F.length ? ` · halls free then: ${F.join(", ")}` : ""}`); }
      if (!(w.inv || []).length) add("noinv", w, near, `بلا مراقبين: ${nm(w)}`, `No invigilators: ${nm(w)}`);
      else (w.halls || []).filter(h => !w.inv.some(v => { const m = C.invHall(v.n); return !m || hn(m) === hn(h); })).forEach(h => add("noinv", w, near, `قاعة ${h} بلا مراقب: ${nm(w)}`, `Hall ${h} has no invigilator: ${nm(w)}`)); });
    // one sitting = the exams of the same time that share a hall: do their students fit?
    const seen = new Set(); rows.forEach((w, i) => { if (seen.has(i) || !(w.halls || []).length) return; const G = [w]; seen.add(i); let more = true;
      while (more) { more = false; rows.forEach((o, j) => { if (!seen.has(j) && G.some(g => over(g, o) && (g.halls || []).some(h => (o.halls || []).some(q => hn(q) === hn(h))))) { seen.add(j); G.push(o); more = true; } }); }
      const caps = [...new Set(G.flatMap(g => g.halls.map(hn)))].map(h => (dept.halls || []).find(q => hn(q.n) === h)), R = g => Object.values(rolls).filter(r => r.stage === g.stage && (!g.shift || g.shift === r.shift));
      if (caps.some(c => !c || !+c.cap) || G.some(g => !R(g).length)) return;   // a hall or a list not known: nothing is claimed
      const n = [...new Set(G.flatMap(R))].reduce((a, r) => a + list(r), 0), c = caps.reduce((a, h) => a + +h.cap, 0);
      if (n > c) add("cap", w, 2, `القاعات تسع ${c} والطلبة ${n}، ينقص ${n - c} مقعداً: ${G.map(nm).join("، ")}`, `Halls seat ${c}, students ${n}: ${n - c} short. ${G.map(nm).join(", ")}`); });
    rows.forEach((a, i) => { const L = (a.inv || []);
      L.forEach((v, p) => L.slice(p + 1).forEach(u => { const p1 = mine(a, v)[0], p2 = mine(a, u)[0]; if (sameP(v, u) && p1 && p2 && hn(p1) !== hn(p2)) add("twohalls", a, 2, `${bare(v.n)} في قاعة ${p1} وقاعة ${p2} في الوقت نفسه: ${nm(a)}`, `${bare(v.n)} is in halls ${p1} and ${p2} at once: ${nm(a)}`); }));
      rows.slice(i + 1).filter(b => over(a, b)).forEach(b => L.forEach(v => (b.inv || []).filter(u => sameP(v, u)).forEach(u => { const p1 = mine(a, v), p2 = mine(b, u); if (p1.length && p2.length ? hn(p1[0]) !== hn(p2[0]) : !(a.halls || []).some(h => (b.halls || []).some(q => hn(q) === hn(h)))) add("twohalls", a, 2, `${bare(v.n)} في امتحانين بقاعتين مختلفتين: ${nm(a)}، ${nm(b)}`, `${bare(v.n)} is in two exams in different halls: ${nm(a)}, ${nm(b)}`); }))); });
    others.filter(o => o.id !== x.id && o.pub).forEach(o => o.rows.forEach(b => rows.filter(a => over(a, b)).forEach(a => { (a.halls || []).filter(h => (b.halls || []).some(q => hn(q) === hn(h))).forEach(h => add("hallex", a, 2, `قاعة ${h} محجوزة أيضاً في «${o.title}»: ${nm(a)}، ${nm(b)}`, `Hall ${h} is also used in “${o.title}”: ${nm(a)}, ${nm(b)}`)); })));
    rows.forEach(w => L.filter(b => busy(w, b)).forEach(b => { const g = C.rname(b.T), at = `${b.tm[0]}–${b.tm[1]}`;
      if (b.h && (w.halls || []).some(h => hn(h) === hn(b.h))) add("lecture", w, 1, `قاعة ${b.h.replace(/^\s*قاعة\s+/, "")} فيها محاضرة ${b.c} (${g}) ${at}`, `Hall ${b.h} has a lecture: ${b.c} (${C.rname(b.T, 1)}) ${at}`);
      (w.inv || []).filter(v => (v.e && v.e === b.te) || (who(v).includes(" ") && C.isTch(b, v.e, bare(v.n)))).forEach(v => add("lecture", w, 1, `المراقب ${bare(v.n)} لديه محاضرة ${b.c} (${g}) ${at}`, `${bare(v.n)} has a lecture: ${b.c} (${C.rname(b.T, 1)}) ${at}`)); }));
    return out.sort((a, b) => a.date.localeCompare(b.date) || b.sev - a.sev); };
  // the duties of each invigilator: two exams in one hall at one time are one sitting
  T.load = x => { const M = []; x.rows.forEach(w => (w.inv || []).forEach(v => { let p = M.find(q => sameP(q, v)); if (!p) M.push(p = {n: bare(v.n), e: v.e || "", S: new Set()}); if (!p.e && v.e) p.e = v.e; p.S.add(w.date + " " + w.from); }));
    return M.map(p => ({n: p.n, e: p.e, c: p.S.size, days: [...new Set([...p.S].map(s => s.slice(0, 10)))].sort()})).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, "ar")); };
  // one line for the front page: exams to come that lack a hall or an invigilator, and the first of them
  T.brief = P => { const x = T.near(P.all, P.today); if (!x) return null; const L = T.run({...P, x, others: P.all}), miss = d => new Set(L.filter(o => d.includes(o.k)).map(o => o.date)), A = [...miss(["nohall", "noinv"])].sort();
    return {x, L, days: A.length, first: A[0] || "", bad: L.filter(o => !["nohall", "noinv"].includes(o.k)).length}; };
  T.near = (all, today) => all.filter(e => e.rows.some(w => w.date >= today)).sort((a, b) => (b.pub ? 1 : 0) - (a.pub ? 1 : 0) || a.rows.find(w => w.date >= today).date.localeCompare(b.rows.find(w => w.date >= today).date))[0] || null;
  return T;
})();
