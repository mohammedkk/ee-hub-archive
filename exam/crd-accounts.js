/* Accounts for the names on the official lists. window.CRDACC (used by exam/coordinator.js, «قوائم الطلبة»)
   1. dir / sync: people the coordinator could not see, because they registered but never got a page (profiles/{uid}): the approved students of
      the department, and users whose name is near a name on the lists. The developer's device writes them in depts/{did}/accs/list; nobody
      else's name or email goes there.
   2. lacks: what an account still needs, in words.
   3. quick accounts: claims/{code}. The coordinator reserves the account by the name on the list, with no email. The student opens the link,
      signs in with an email of their own and presses «هذا أنا»: the account is verified and carries the official name. A code works once,
      ends after 60 days, and there is no password for anyone to know. Rules: firestore.exam.rules, exam/me.js (the student's side). */
"use strict";
window.CRDACC = (() => {
  const A = {}, C = window.CRD, low = s => String(s || "").trim().toLowerCase(), FS = () => firebase.firestore, now = () => FS().FieldValue.serverTimestamp(), DAYS = 60;
  const map = q => Object.fromEntries(q.docs.map(d => [low(d.id), d.data()]));
  // who belongs in the department's directory. ap, tc, co, bl = {email: record}; us = [{email, name}]; have = emails with a page; names = the lists' names
  A.pick = ({ap, tc, co, bl, us, have, names, did, owners}) => { const out = {}, no = e => !e || have.has(e) || tc[e] || co[e] || bl[e] || owners.includes(e), S = (n, e) => Math.max(0, ...names.map(x => ROLLMATCH.score(x, {name: n, email: e}).s));
    Object.entries(ap).forEach(([e, r]) => { const d = C.did(r.univ, r.dept); if (no(e) || (d && d !== did)) return; if (!d && S(r.name, e) < .45) return; out[e] = {n: String(r.name || e).slice(0, 80), e, r: "stu", g: String(r.stage || ""), s: String(r.section || ""), h: String(r.shift || "")}; });
    us.forEach(u => { const e = low(u.email); if (no(e) || out[e] || ap[e] || S(u.name, e) < .45) return; out[e] = {n: String(u.name || e).slice(0, 80), e, r: "sub", g: "", s: "", h: ""}; });
    return Object.values(out).sort((a, b) => a.e.localeCompare(b.e)).slice(0, 1500); };
  A.sync = async (db, did, rolls) => { const sd = firebase.firestore(), g = c => db.collection(c).get(), D = db.collection("depts").doc(did), [ap, tc, co, bl, pr, us, old, R] = await Promise.all([g("approved"), g("teachers"), g("coordinators"), g("blocked"), g("profiles"), sd.collection("users").get(), D.collection("accs").doc("list").get(), rolls || D.collection("rolls").get().then(q => q.docs.map(d => d.data()))]);
    const L = A.pick({ap: map(ap), tc: map(tc), co: map(co), bl: map(bl), us: us.docs.map(d => d.data()), have: new Set(pr.docs.map(d => low(d.data().email))), names: R.flatMap(r => Object.values(r.st || {}).filter(x => !x.e).map(x => x.n)), did, owners: window.EXAM ? EXAM.ADMINS : ["mhmdhmazahkut@gmail.com"]});
    const AP = map(ap), V = pr.docs.filter(d => d.data().role === "sub" && AP[low(d.data().email)]).map(d => low(d.data().email)).sort(), sig = o => JSON.stringify([(o || {}).L || [], (o || {}).V || []]);   // V: approved, though their page does not say so yet
    if (sig(old.data()) !== sig({L, V})) await D.collection("accs").doc("list").set({L, V, at: now()}); return L.length; };
  // is this account a verified student? x = the name on the list: x.v = its coordinator verified it from here, before the student's page says so
  A.ok = (a, x) => a.role === "stu" || !!a.ok || !!(x && x.v);
  A.dir = D => D.collection("accs").doc("list").get().then(d => Object.assign(((d.data() || {}).L || []).map(a => ({uid: "", role: a.r, ok: a.r === "stu", name: a.n, email: a.e, handle: "", stage: a.g, section: a.s, shift: a.h, univ: "", dept: "", dir: 1})), {V: (d.data() || {}).V || []})).catch(() => Object.assign([], {V: []}));
  A.lacks = (a, x) => [!a.uid && ["لم يُنشأ ملفه الشخصي بعد (يُنشأ عند أول دخول)", "No page yet: made at the next sign-in"], !A.ok(a, x) && ["غير موثّق كطالب", "Not verified as a student"], ...(a.uid ? [!a.stage && ["المرحلة", "Year"], !a.section && ["الشعبة", "Section"], !a.shift && ["الدراسة", "Study"], !a.dept && ["القسم", "Department"], !a.handle && ["اسم المستخدم", "Username"]] : [])].filter(Boolean);

  /* ---------- quick accounts ---------- */
  const AB = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", rnd = (n, abc) => [...crypto.getRandomValues(new Uint32Array(n))].map(x => abc[x % abc.length]).join("");
  const NM = {"محمد": "mohammed", "احمد": "ahmed", "علي": "ali", "حسن": "hassan", "حسين": "hussein", "عباس": "abbas", "زهراء": "zahraa", "فاطمه": "fatima", "زينب": "zainab", "مريم": "mariam", "عبدالله": "abdullah", "كرار": "karrar", "جعفر": "jaafar", "مصطفي": "mustafa", "مرتضي": "murtadha", "حيدر": "haider", "كاظم": "kadhim", "سجاد": "sajjad", "يوسف": "yousif", "عمر": "omar", "ابراهيم": "ibrahim", "نور": "noor", "ساره": "sara", "حوراء": "hawraa", "رقيه": "ruqaya", "امير": "ameer", "قاسم": "qasim", "جاسم": "jasim", "سعد": "saad", "صالح": "salih", "طارق": "tariq", "رضا": "ridha", "باقر": "baqir", "اسامه": "osama", "عبد": "abd", "كريم": "kareem", "حميد": "hameed", "خالد": "khalid", "مهدي": "mahdi", "هادي": "hadi"};
  const LT = {"ا": "a", "ب": "b", "ت": "t", "ث": "th", "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "th", "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "s", "ض": "dh", "ط": "t", "ظ": "dh", "ع": "a", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "w", "ي": "i", "ء": "", "ؤ": "o", "ئ": "i"};
  const lat = w => NM[w] || [...w].map(c => LT[c] ?? (/[a-z]/.test(c) ? c : "")).join("");
  // a username from the first two names and three digits; the student may change it later
  A.user = (n, d = rnd(3, "0123456789")) => { const W = C.norm(n).split(" ").map(lat).filter(Boolean); return ((W[0] || "student") + (W[1] ? "." + W[1] : "")).slice(0, 16).replace(/\.$/, "") + d; };
  A.url = code => `${location.origin}/account.html?act=${code}`;
  A.show = code => code.replace(/(.{4})(?=.)/g, "$1-");
  // the reserved accounts of the department that wait: {sid: claim}; and those a student has just taken
  A.load = async (db, did) => { const q = await db.collection("claims").where("did", "==", did).get(), W = {}, U = []; q.docs.forEach(d => { const x = {code: d.id, ...d.data()}; if (x.st === "used") U.push(x); else if (x.st === "new" && x.until.toMillis() > Date.now()) W[x.sid] = x; }); return {wait: W, used: U}; };
  // L = [{r: section, sid, x: {n}}] → the claims made. B(kind, words) opens a batch with its line in the register
  // waiting accounts (Q: sid → claim) that no longer match the list: [{sid, r, x}], x missing when the name left the lists or has an account by now
  A.stale = (rolls, Q) => Object.entries(Q).map(([sid, q]) => { const r = rolls.find(z => z.st[sid]), x = r && r.st[sid]; return !x || (x.s || "on") !== "on" || x.e ? {sid} : x.n !== q.name || r.id !== q.rid ? {sid, r, x: {...x, sid}} : null; }).filter(Boolean);
  A.make = async ({db, B, did, em, info, ay, L}) => { const out = [], until = FS().Timestamp.fromMillis(Date.now() + DAYS * 864e5);
    for (let i = 0; i < L.length; i += 100) { const P = L.slice(i, i + 100), b = B("new", `حسابات سريعة بانتظار التفعيل (${P.length}): ${P.map(k => k.x.n).join("، ")}`), M = P.map(k => ({code: rnd(12, AB), did, rid: k.r.id, sid: k.sid, name: k.x.n, univ: info.univ, college: info.college || "", dept: info.dept, stage: k.r.stage, section: k.r.section, shift: k.r.shift, h: A.user(k.x.n), ay, until, st: "new"}));
      M.forEach(({code, ...v}) => b.set(db.collection("claims").doc(code), {...v, by: em, at: now(), lg: b.lg})); await b.commit(); out.push(...M); } return out; };
  A.words = (x, dept) => `مرحباً ${x.name}\nحسابك في بوابة ${dept} جاهز بانتظار التفعيل. أنشأه القسم باسمك الرسمي لضمان إكمال سيرتك الدراسية.\n1. افتح الرابط: ${A.url(x.code)}\n2. سجّل الدخول بحساب Google أو ببريدك الإلكتروني.\n3. اضغط «هذا أنا، فعّل حسابي».\nالرابط لك وحدك ويعمل مرة واحدة، فلا ترسله إلى غيرك.`;
  A.cards = (L, C2, qr, dept) => { let p = document.getElementById("pcards"); if (p) p.remove(); p = document.createElement("div"); p.id = "pcards"; p.dir = "rtl"; const esc = window.EXAM.esc;
    p.innerHTML = `<style>#pcards{display:none}@media print{body.pc>*:not(#pcards){display:none!important}body.pc #pcards{display:grid;grid-template-columns:1fr 1fr;gap:4mm;color:#000;background:#fff}#pcards .c{border:1px dashed #555;padding:3mm;display:flex;gap:3mm;align-items:center;break-inside:avoid;font-size:10.5pt;line-height:1.5}#pcards svg{width:26mm;height:26mm;flex:none}}</style>${L.map((x, i) => `<div class="c">${qr(A.url(x.code))}<div><b>${i + 1}. ${esc(x.name)}</b><br>${esc(C2.rname(x))}<br>اسم المستخدم: <bdi dir="ltr">${esc(x.h)}</bdi><br>رمز التفعيل: <b><bdi dir="ltr">${A.show(x.code)}</bdi></b><br><small>امسح الباركود، سجّل الدخول ببريدك، ثم اضغط «هذا أنا». البطاقة لك وحدك. ${esc(dept)}</small></div></div>`).join("")}`;
    document.body.append(p); document.body.classList.add("pc"); addEventListener("afterprint", () => { document.body.classList.remove("pc"); p.remove(); }, {once: true}); print(); };
  return A;
})();
