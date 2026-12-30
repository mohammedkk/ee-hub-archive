/* One body: a problem solved anywhere is closed everywhere. window.SETTLE
   A person reports a problem to one desk (teacher, coordinator, developer) and another desk may remove its cause: the coordinator verifies the
   student, the representative's request puts the name on the list, the teacher accepts them into the section. SETTLE.run compares every open
   problem this account may see with the records as they stand now, and closes those whose cause is gone, with a reply to whoever wrote.
   A problem whose cause cannot be read from the records (an email, "another problem") is never closed by itself.
   Runs when a list of problems opens (exam/problems.js) and from the bell on any page after a change ("mhk-settle", assets/bell.js). */
"use strict";
window.SETTLE = (() => {
  const S = {}, low = s => String(s || "").trim().toLowerCase(), AGAIN = " إن بقيت لديك مشكلة فأرسلها من جديد من صفحتك.";
  const norm = s => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  S.DAYS = 7;
  // whom the problem is about; "" = a teacher wrote and named no student
  S.whom = t => low(t.who || (t.role === "tch" ? "" : t.em));
  /* f = the facts about that person now: {ver, blocked, list, diff, member}, each true, false, or missing when this account cannot know.
     list = tied to the official list; diff = the account agrees with it; member = accepted into the section. → the reply, or "" to leave it open */
  S.why = (t, f) => { const D = (t.diag || []).filter(k => ["ver", "list", "diff", "wait"].includes(k)), K = {ver: f.ver, list: f.list, diff: f.diff, wait: f.member}, gone = L => L.length > 0 && L.every(k => K[k] === true);
    if (t.st !== "open" || !S.whom(t)) return "";
    if (t.ask === "unblock") return f.blocked === false ? "رُفع الحظر عن الحساب." : "";
    if (t.k === "verify" || t.ask === "verify") return f.ver === true ? (t.who ? "الحساب موثّق طالباً، ولا حاجة إلى إجراء آخر." : "حسابك موثّق طالباً الآن. حدّث صفحتك.") : "";
    if (t.k === "login") return D.some(k => k === "wait" || k === "ver") && f.member === true ? "قُبلت في الشعبة الدراسية، ويمكنك الدخول إليها الآن." + AGAIN : "";
    if (t.k === "data") return gone(D.filter(k => k === "list" || k === "diff")) ? "بيانات حسابك مطابقة للقائمة الرسمية الآن." + AGAIN : "";
    if (t.k === "notice" || t.k === "exam") return gone(D) ? "زال السبب المرجّح للمشكلة: اكتمل ما كان ينقص حسابك." + AGAIN : "";
    return ""; };
  // the official list's word on an email: R = the department's lists
  S.onList = (R, em, p) => { for (const r of R || []) for (const x of Object.values(r.st || {})) if (low(x.e) === em && (x.s || "on") === "on") { const same = ["stage", "section", "shift"].every(k => !r[k] || r[k] === "بدون شعبة" || (p || {})[k] === r[k]) && !!p && norm(p.name) === norm(x.n); return {list: true, diff: same}; } return {list: false, diff: false}; };
  const rows = q => q.docs.map(d => ({id: d.id, ref: d.ref, ...d.data()}));
  /* o = {db, em, name, own, did (a coordinator's department), tch} → how many were closed */
  S.run = async o => { const {db, em} = o, c = db.collection("problems"), get = q => q.get().then(rows).catch(() => []), seen = new Map();
    for (const q of o.own ? [c.where("st", "==", "open")] : [o.did && c.where("did", "==", o.did), o.tch && c.where("tch", "==", em)].filter(Boolean)) (await get(q)).forEach(t => t.st === "open" && t.em !== em && seen.set(t.id, t));
    let n = 0; const F = {}, RL = {}, rolls = d => RL[d] = RL[d] || get(db.collection("depts").doc(d).collection("rolls")), ex = (k, id) => db.collection(k).doc(id).get().then(d => d.exists).catch(() => undefined);
    let mine = null; const cls = () => mine = mine || get(db.collection("classes").where("ownerEmail", "==", em));
    const facts = who => F[who] = F[who] || (async () => { const p = (await get(db.collection("profiles").where("email", "==", who).limit(1)))[0], f = {p};
      if (o.own) { const [a, b, t] = await Promise.all([ex("approved", who), ex("blocked", who), ex("teachers", who)]); f.ver = a || t; f.blocked = b; } else if (p) f.ver = p.role === "stu" || p.role === "tch";
      return f; })();
    const member = async (t, p) => { if (!p) return undefined; if (o.own) { const q = await db.collectionGroup("members").where("uid", "==", p.id).get().catch(() => null); if (!q) return undefined; const L = q.docs.filter(d => d.data().status === "approved"); if (!t.tch) return L.length > 0;
        for (const d of L) { const k = await d.ref.parent.parent.get().catch(() => null); if (k && k.exists && low(k.data().ownerEmail) === low(t.tch)) return true; } return false; }
      if (o.tch && low(t.tch) === em) { for (const k of await cls()) { const m = await k.ref.collection("members").doc(p.id).get().catch(() => null); if (m && m.exists && m.data().status === "approved") return true; } return false; } return undefined; };
    for (const t of seen.values()) { const who = S.whom(t); if (!who || t.k === "mail" || (t.k === "other" && !t.ask)) continue; const f = {...await facts(who)}, D = t.diag || [], dep = o.own ? t.did : o.did;
      if (dep && (D.includes("list") || D.includes("diff"))) { const R = await rolls(dep); if (R.length) Object.assign(f, S.onList(R, who, f.p)); }
      if (t.k === "login" || D.includes("wait")) f.member = await member(t, f.p);
      const ans = S.why(t, f); if (!ans) continue;
      try { await t.ref.update({st: "done", ans, upBy: em, upName: "المتابعة التلقائية", upAt: firebase.firestore.FieldValue.serverTimestamp()}); n++; } catch (e) { if (e.code !== "permission-denied") console.warn("settle", e.code || e); } }
    // a verification request of an account verified by another way meanwhile
    if (o.own) for (const r of await get(db.collection("studentRequests").where("status", "==", "pending"))) if (await ex("approved", r.id)) await r.ref.update({status: "approved"}).then(() => { n++; }).catch(() => {});
    return n; };
  // the person's own account: a request to be verified, once it is
  S.self = async ({db, em, name}, L) => { const W = L.filter(t => t.st === "open" && t.k === "verify" && !t.who && low(t.em) === em); if (!W.length || !(await db.collection("approved").doc(em).get()).exists) return 0;
    for (const t of W) await db.collection("problems").doc(t.id).update({st: "done", ans: S.why(t, {ver: true}), upBy: em, upName: "المتابعة التلقائية", upAt: firebase.firestore.FieldValue.serverTimestamp()}); return W.length; };
  return S;
})();
