/* Exam system core, shared by the student page (/exam/) and the teacher page (/exam/teacher.html).
   - Question packs in /exam/banks/*.pack.json hold the questions WITHOUT answers, encrypted (AES-GCM).
     The key reaches students only inside an exam (online: after the teacher presses Start; offline: in the join QR).
   - The answer key never leaves the teacher's device and the teacher-only Firestore collection.
   - Each student's paper is generated from a seed, so the teacher can rebuild the same paper to grade it. */
(() => {
const X = {};
const enc = new TextEncoder(), dec = new TextDecoder();

// ---------- base64url ----------
// in pieces: a whole bank is too long to spread into one call (the stack overflows past about 120 KB)
X.b64u = bytes => { const u = new Uint8Array(bytes); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return X.b64s(s); };
X.b64s = s => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
X.unb64u = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
X.packObj = o => X.b64u(enc.encode(JSON.stringify(o)));
X.unpackObj = s => JSON.parse(dec.decode(X.unb64u(s)));

// ---------- seeded random ----------
X.hash = str => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0) * 4096 + (h1 >>> 20); };
X.rng = seed => { let a = X.hash(String(seed)) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
X.shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Build one student's paper of n questions:
   - spread evenly over the experiments chosen by the teacher (filter), so a quiz on experiments 1–3 asks only about 1–3;
   - inside each experiment, pr of the questions are practical (q.c = "p": measurement, instruments, lab circuits,
     calculations) and the rest theory (q.c = "t"); if one kind runs short the other fills the gap;
   - a mix of easy, medium and hard inside each group; options shuffled; final order random. */
X.makePaper = (questions, n, seed, filter, pr) => {
  const r = X.rng(seed); pr = pr == null ? 0.6 : pr;
  const pool = questions.filter(q => !filter || !filter.length || filter.includes(q.x));
  n = Math.min(n, pool.length);
  const exps = X.shuffle([...new Set(pool.map(q => q.x))], r);
  const quota = {}; exps.forEach(x => quota[x] = Math.floor(n / exps.length));
  let rest = n - exps.length * Math.floor(n / exps.length); for (const x of exps) { if (!rest) break; quota[x]++; rest--; }
  const DIFF = [2, 1, 2, 3, 2, 1, 2, 3, 2, 1];
  const take = (arr, k) => { const by = {1: [], 2: [], 3: []}; X.shuffle(arr, r).forEach(q => (by[q.d] || by[2]).push(q)); const out = [];
    for (let i = 0; out.length < k && (by[1].length + by[2].length + by[3].length); i++) { const d = DIFF[i % DIFF.length]; const g = by[d].length ? by[d] : by[2].length ? by[2] : by[1].length ? by[1] : by[3]; out.push(g.shift()); }
    return out; };
  let pick = [];
  for (const x of exps) {
    const qx = pool.filter(q => q.x === x), k = Math.min(quota[x], qx.length);
    const prac = qx.filter(q => (q.c || "p") === "p"), theo = qx.filter(q => q.c === "t");
    let kp = Math.round(k * pr), kt = k - kp;
    if (kp > prac.length) { kt += kp - prac.length; kp = prac.length; }
    if (kt > theo.length) { kp = Math.min(prac.length, kp + kt - theo.length); kt = theo.length; }
    pick = pick.concat(take(prac, kp), take(theo, kt));
  }
  const used = new Set(pick.map(q => q.id));
  for (const q of X.shuffle(pool, r)) { if (pick.length >= n) break; if (!used.has(q.id)) { pick.push(q); used.add(q.id); } }
  return X.pairUp(X.shuffle(pick, r), pool).map(q => ({...q, ord: q.o ? X.shuffle(q.o.map((_, i) => i), r) : null}));
};

/* Readings of one circuit (questions with the same q.g) are asked together, so the student builds it once: the partner takes
   the place of another question of the same kind (practical or theory), and the group is asked in a row, in the bank's order.
   The paper's length and its share of practical questions stay the same; a bank without groups is not touched. */
X.pairUp = (list, pool) => {
  if (!list.some(q => q.g)) return list;
  const kind = q => q.c || "p", out = list.slice(), kept = new Set();
  for (let i = 0; i < out.length; i++) { const q = out[i]; if (!q || !q.g || kept.has(q.id)) continue; kept.add(q.id);
    for (const p of pool) { if (p.g !== q.g || p.id === q.id) continue;
      if (out.some(o => o && o.id === p.id)) { kept.add(p.id); continue; }
      let j = -1; for (let k = out.length - 1; k >= 0; k--) if (out[k] && !kept.has(out[k].id) && kind(out[k]) === kind(p)) { j = k; break; }
      if (j < 0) break; out[j] = p; kept.add(p.id); } }
  const done = new Set(), res = [];
  out.forEach(q => { if (done.has(q.id)) return; (q.g ? pool.filter(p => p.g === q.g && out.some(o => o.id === p.id)) : [q]).forEach(p => { done.add(p.id); res.push(p); }); });
  return res;
};
// a wrong reading that equals another quantity of the same circuit (from the working, q.why) tells where the meter was put
X.nearOther = (q, v) => { if (q.ty !== "num" || !q.why) return ""; const x = Number(X.digits(v).trim().replace(",", ".")), a = Number(q.a); if (!Number.isFinite(x) || x <= 0) return "";
  let best = null; for (const m of String(q.why).matchAll(/([A-Z]+\d*) = (\d+(?:\.\d+)?) (mA|V|kΩ)/g)) { const y = +m[2]; if (m[3] !== q.u || !y || Math.abs(y - a) <= a * .02) continue;
    const d = Math.abs(x - y) / y; if (d <= .05 && (!best || d < best.d - 1e-9 || (d <= best.d + 1e-9 && m[1] === "IT"))) best = {d, n: m[1]}; }
  return best ? best.n : ""; };

// ---------- grading (teacher side: needs the key) ----------
// ans: {questionId: value}; value is the ORIGINAL option index for mcq, true/false for tf, a number for num.
// Arabic-Indic and Persian digits typed on phone keyboards count as ordinary digits
X.digits = s => String(s ?? "").replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x6F0).replace(/\u066B/g, ".");
// typed text answers (bits, segment letters): spaces and separators ignored, case ignored; q.any = order does not matter
X.normTxt = (s, any) => { let t = X.digits(s).replace(/[\s,\u060C;\-_.]/g, "").toUpperCase(); if (any) t = [...t].sort().join(""); return t; };
// a typed answer that the marking can read as a number ("1.8", "١٫٨", "1,8"); "1.8 V" is not one and would earn nothing
X.numOk = v => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(X.digits(v).trim().replace(",", "."));
X.gradeOne = (q, v) => {
  // done on the simulator (exam/sim.js): up to q.pt points, one for each of circuit, settings and readings
  if (q.ty === "sim" && q.v2) { const o = X.simAns(v), c = o && Array.isArray(o.cords) ? o.cords.length : 0, r = o && Array.isArray(o.rows) ? o.rows.length : 0;
    // the marks must rest on work: another task's answer, an empty bench with nothing recorded counts nothing
    // (a bench cleared after recording keeps its points: the readings carry the circuit they were taken on, exam/sim-judge.js)
    return o && !(q.e && o.e !== q.e) ? Math.round([c || r ? o.k[0] : 0, c || r ? o.k[1] : 0, r ? o.k[2] : 0].reduce((s, x) => s + (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0), 0) * 100) / 100 : 0; }
  if (q.rejected || v === undefined || v === null || v === "" || !["string","number","boolean"].includes(typeof v)) return 0;
  if (q.ty === "txt" && q.k === "bits" && /^sim-\d+$/.test(q.id || "")) return typeof v === "string" && v === q.a ? 1 : 0;
  if (q.ty === "txt") return typeof v !== "boolean" && X.normTxt(v, q.any) === X.normTxt(q.a, q.any) ? 1 : 0;
  if (q.ty === "num") { if (typeof v === "boolean") return 0; const raw = X.digits(v).trim().replace(",", ".");
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)) return 0;
    const x = Number(raw), a = Number(q.a), tol = q.tol != null ? Number(q.tol) : 2;
    if (!Number.isFinite(x) || !Number.isFinite(a) || !Number.isFinite(tol) || tol < 0) return 0;
    return Math.abs(x - a) <= Math.abs(a) * tol / 100 + 1e-9 ? 1 : 0; }
  if (q.ty === "tf") { if (![true,false,"true","false"].includes(v) || ![true,false,"true","false"].includes(q.a)) return 0;
    return (v === true || v === "true") === (q.a === true || q.a === "true") ? 1 : 0; }
  if (typeof v === "boolean" || !/^(0|[1-9]\d*)$/.test(String(v))) return 0;
  const i = Number(v); return Number.isSafeInteger(i) && i >= 0 && (!q.o || i < q.o.length) && i === Number(q.a) ? 1 : 0;
};
// split a result into practical and theory parts (q.c: "p" practical, "t" theory; practical items count as practical)
X.gradeSplit = (keyMap, ids, ans) => { const o = {sP: 0, nP: 0, sT: 0, nT: 0};
  ids.forEach(id => { const q = keyMap[id]; if (!q) return; const s = X.gradeOne(q, ans[id]); if ((q.c || "p") === "t") { o.nT++; o.sT += s; } else { o.nP += q.pt || 1; o.sP = Math.round((o.sP + s) * 100) / 100; } }); return o; };
// a real-looking resistor with its colour bands; rc = [d1, d2, mult, tol] or [d1, d2, d3, mult, tol]
X.BAND = ["#111", "#7a4a1d", "#d22", "#f07b12", "#f3d21b", "#1e9a3a", "#1f57c8", "#7a2fb8", "#8a8a8a", "#f4f4f4"];
X.resistorSVG = rc => {
  const n = rc.length, tolC = {gold: "#c9a227", silver: "#c0c0c0", brown: "#7a4a1d", red: "#d22"}[rc[n - 1]] || "#c9a227";
  const mulC = m => m === -1 ? "#c9a227" : m === -2 ? "#c0c0c0" : X.BAND[m];
  const cols = rc.slice(0, n - 2).map(d => X.BAND[d]).concat([mulC(rc[n - 2])]);
  const xs = n === 4 ? [118, 146, 174] : [112, 136, 160, 184];
  return `<svg viewBox="0 0 360 120" direction="ltr" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="resistor" style="width:100%;max-width:440px;display:block;margin:8px auto">
<defs><linearGradient id="rb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3dfb6"/><stop offset=".45" stop-color="#e4c48b"/><stop offset="1" stop-color="#b89660"/></linearGradient>
<linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>
<rect x="6" y="57" width="348" height="6" rx="3" fill="#a9adb3"/>
<path d="M88 34 Q88 26 100 26 H118 Q124 34 136 34 H224 Q236 34 242 26 H260 Q272 26 272 34 V86 Q272 94 260 94 H242 Q236 86 224 86 H136 Q124 86 118 94 H100 Q88 94 88 86 Z" fill="url(#rb)"/>
${cols.map((c, i) => `<rect x="${xs[i]}" y="${i === 0 ? 27 : 34}" width="13" height="${i === 0 ? 66 : 52}" fill="${c}"/>`).join("")}
<rect x="236" y="27" width="13" height="66" fill="${tolC}"/>
<path d="M88 34 Q88 26 100 26 H118 Q124 34 136 34 H224 Q236 34 242 26 H260 Q272 26 272 34 V86 Q272 94 260 94 H242 Q236 86 224 86 H136 Q124 86 118 94 H100 Q88 94 88 86 Z" fill="url(#sh)"/></svg>`;
};
// n counts points: a question is worth one, a simulator question q.pt
X.grade = (keyMap, ids, ans) => { let ok = 0, n = 0; const per = ids.map(id => { const q = keyMap[id]; const s = q ? X.gradeOne(q, ans[id]) : 0; ok += s; n += (q && q.pt) || 1; return s; }); return {ok: Math.round(ok * 100) / 100, n, per}; };
// Reconstruct the official paper on the teacher's device; never grade a client-provided denominator.
// why the teacher ended one student's exam (att.endWhy holds the keys; "other" comes with att.endNote)
X.END_WHY = {phone: ["استعمال تطبيق آخر أو موقع أثناء الامتحان", "Used another app or site during the exam"], device: ["استعمال هاتف أو جهاز آخر أو سماعة", "Used another phone, device or earphone"],
  talk: ["التحدث مع طالب آخر", "Talked to another student"], copy: ["النقل من طالب آخر أو تمرير الأجوبة", "Copied from or passed answers to another student"], notes: ["استعمال ورقة أو ملخص غير مسموح", "Used notes that are not allowed"],
  person: ["دخول شخص آخر بدلاً عن الطالب", "Someone else sat in for the student"], place: ["مغادرة القاعة أو تغيير المقعد دون إذن", "Left the hall or changed seat without permission"], rules: ["عدم الالتزام بتعليمات المراقب", "Did not follow the invigilator's instructions"],
  health: ["ظرف صحي أو طارئ", "Health or emergency reason"], tech: ["خلل تقني في جهاز الطالب", "Technical fault in the student's device"], other: ["غير ذلك", "Other"]};
X.endWhy = (r, en) => (Array.isArray(r.endWhy) ? r.endWhy : []).filter(k => X.END_WHY[k]).map(k => k === "other" && r.endNote ? String(r.endNote) : X.END_WHY[k][en ? 1 : 0]).join(en ? ", " : "، ");
// the invigilator (the exam's teacher, or a colleague named in exam.inv) ends one student's exam, with one reason or more
X.endDialog = (name, ref, by) => {
  const ar = () => document.documentElement.dataset.lang !== "en", esc = X.esc, bi = X.bi, d = document.createElement("dialog"); d.className = "evd"; d.id = "endx";
  d.innerHTML = `<h3 style="margin-top:0">⛔ ${bi("إنهاء امتحان الطالب", "End this student's exam")}: ${esc(name)}</h3><p>${bi("اختر سبباً أو أكثر. يُقفل الامتحان على هاتفه فوراً، ويظهر له السبب، وتُحفظ إجاباته حتى هذه اللحظة ليقرر أستاذ المادة درجته.", "Choose one reason or more. The exam closes on the student's phone at once and shows the reason; the answers so far are kept for the course teacher to decide the mark.")}</p>
    <div style="display:grid;gap:4px">${Object.entries(X.END_WHY).map(([k, v]) => `<label style="display:flex;gap:10px;align-items:center;min-height:42px;cursor:pointer"><input type="checkbox" value="${k}" style="width:20px;height:20px;flex:none"><span>${bi(...v)}</span></label>`).join("")}</div>
    <label data-o hidden style="display:block;margin-top:6px">${bi("اكتب السبب", "Write the reason")}<input type="text" maxlength="200" style="display:block;width:100%;box-sizing:border-box;min-height:44px;margin-top:4px;padding:8px 12px"></label><p class="msg err" hidden></p>
    <div class="row" style="margin-top:12px;position:sticky;bottom:-18px;background:var(--bg,#fff);padding:10px 0"><button class="btn red" type="button" data-y>⛔ ${bi("إنهاء الامتحان الآن", "End the exam now")}</button><button class="btn ghost" type="button" data-n>${bi("إلغاء", "Cancel")}</button></div>`;
  document.body.appendChild(d); const o = d.querySelector("[data-o]"), m = d.querySelector(".msg"), note = o.querySelector("input"), on = () => [...d.querySelectorAll("input:checked")].map(i => i.value), say = h => { m.hidden = false; m.innerHTML = h; };
  d.querySelectorAll("[type=checkbox]").forEach(i => i.onchange = () => { o.hidden = !on().includes("other"); m.hidden = true; });
  d.querySelector("[data-n]").onclick = () => d.close(); d.onclose = () => d.remove();
  d.querySelector("[data-y]").onclick = async e => { const w = on(), n = note.value.trim(), b = e.currentTarget; if (!w.length) return say(bi("اختر سبباً واحداً على الأقل.", "Choose at least one reason.")); if (w.includes("other") && !n) return say(bi("اكتب السبب.", "Write the reason."));
    b.disabled = true;
    try { const a = (await ref.get()).data() || {}; if (a.done) { d.close(); return alert(ar() ? "سلّم الطالب امتحانه قبل الإنهاء." : "The student had already submitted."); }
      await ref.update({done: true, forced: "teacher", endWhy: w, endNote: w.includes("other") ? n : "", endBy: by, doneAt: firebase.firestore.FieldValue.serverTimestamp()}); d.close(); }
    catch (x) { say(esc(x.code || String(x))); b.disabled = false; } };
  d.showModal();
};
X.beep = () => { try { const A = X.beep.a = X.beep.a || new (window.AudioContext || window.webkitAudioContext)(); A.resume(); [0, .22].forEach(t => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(A.destination); o.start(A.currentTime + t); o.stop(A.currentTime + t + .15); }); } catch (e) {} };
X.endNote = r => r.forced === "teacher" ? `<br><small>⛔ ${bi("أنهى المراقب الامتحان. السبب: " + esc(X.endWhy(r)), "The invigilator ended the exam. Reason: " + esc(X.endWhy(r, 1)))}</small>` : r.forced === "exits" ? `<br><small>⛔ ${bi("سُلّم الامتحان تلقائياً لتجاوز عدد مرات الخروج المسموح.", "Submitted automatically: too many exits.")}</small>` : "";
X.assessPaper = (bank, cfg, seed, submittedIds, answers, photoOk) => {
  if (!bank || !Array.isArray(bank.questions) || !Number.isInteger(cfg.n) || cfg.n < 1 || cfg.n > 200) return null;
  const bankIds=bank.questions.map(q=>q.id); if(new Set(bankIds).size!==bankIds.length || bankIds.some(id=>typeof id!=="string" || !id.length || (["__proto__","constructor","prototype","prac-R","prac-X"].includes(id) || /^sim-\d+$/.test(id))))return null;
  const ids = [...X.pracItems(cfg.prac, seed), ...X.makePaper(bank.questions, cfg.n, seed, cfg.filter, cfg.pr)].map(q => q.id);
  if (!ids.length || ids.length > 214 || ids.some(id => typeof id !== "string" || !id.length || id.length > 180 || ["__proto__", "constructor", "prototype"].includes(id)) || new Set(ids).size !== ids.length) return null;
  const km = Object.create(null); bank.questions.forEach(q => { km[q.id] = q; }); Object.assign(km, X.pracKey(cfg.prac, seed, photoOk));
  const clean = Object.create(null); if (answers && typeof answers === "object" && !Array.isArray(answers)) ids.forEach(id => {
    if (Object.prototype.hasOwnProperty.call(answers,id)) clean[id] = answers[id];
    else if (X.simKept) { const k = X.simKept(id, answers); if (k) clean[id] = k; }   // work kept from a simulator task whose results were never sent
  });
  const matches = Array.isArray(submittedIds) && submittedIds.length === ids.length && ids.every((id,i) => submittedIds[i] === id);
  return {ids, ans:clean, matches, ...X.grade(km, ids, clean), ...X.gradeSplit(km, ids, clean)};
};
// Validate untrusted QR/result transport before it reaches UI or grading. Online submissions are bound to the authenticated document UID.
X.decodeResult = (txt, sid, authUid = "") => {
  if (typeof txt !== "string" || txt.length > 31000 || !txt.startsWith("EXR1:")) return null;
  let r; try { r = X.unpackObj(txt.slice(5)); } catch (_) { return null; }
  const str = (s, n) => typeof s === "string" && s.length <= n;
  if (!r || r.s !== sid || !str(r.nm,120) || !r.nm.trim() || !str(r.st,20) || !str(r.d,64) || !/^[A-Za-z0-9_-]+$/.test(r.d)
      || !Array.isArray(r.i) || r.i.length < 1 || r.i.length > 214 || !Array.isArray(r.a) || r.a.length !== r.i.length
      || !r.i.every(id => str(id,180) && id.length && !["__proto__","constructor","prototype"].includes(id))
      || !r.a.every(a => a === null || (typeof a === "string" && a.length <= 500) || typeof a === "boolean" || (typeof a === "number" && Number.isFinite(a)))
      || !Number.isSafeInteger(r.x) || r.x < 0 || r.x > 100000 || !["","time","exits"].includes(r.f || "")
      || (r.u !== undefined && (!str(r.u,128) || (r.u && !/^[A-Za-z0-9_-]+$/.test(r.u)))) || (authUid && r.u !== authUid)) return null;
  const ans = Object.create(null); r.i.forEach((id,k) => ans[id] = r.a[k]);
  return {...r, ans, u: authUid || r.u || "", b: typeof r.b === "string" && /^[1-9]\d?$/.test(r.b) ? r.b : ""};
};
X.safeRaster = value => typeof value === "string" && value.length <= 900000 && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) ? value : "";


// ---------- AES-GCM ----------
X.importKey = async k => crypto.subtle.importKey("raw", X.unb64u(k), "AES-GCM", false, ["decrypt", "encrypt"]);
X.decryptPack = async (pack, k) => { const key = await X.importKey(k); const pt = await crypto.subtle.decrypt({name: "AES-GCM", iv: X.unb64u(pack.iv)}, key, X.unb64u(pack.ct)); return JSON.parse(dec.decode(pt)); };
// a pack is a file on the site (banks built by Mohammad) or, for banks a teacher builds in the dashboard, a document in examPacks
// A pack from the database is kept on the device (it is encrypted, the key is not with it), so the exam opens when the connection drops.
// Once loaded it stays for the life of the page: what the waiting room fetched is what Start opens.
const PACKS = {}, packUrl = id => `/exam/banks/${encodeURIComponent(id)}.pack.json`;
X.sitePack = id => fetch(packUrl(id), {method: "HEAD"}).then(r => r.ok, () => false);
const packBox = async () => { try { return await caches.open("mhk-packs"); } catch (e) { return null; } };
const readPack = async id => {
  try { const r = await fetch(packUrl(id)); if (r.ok) return await r.json(); } catch (e) {}
  const box = await packBox(), kept = async () => { const r = box && await box.match("/mhk-pack/" + encodeURIComponent(id)).catch(() => null); return r ? r.json() : null; };
  if (typeof EXA !== "undefined" && navigator.onLine !== false) try {
    const d = await Promise.race([EXA.firestore().collection("examPacks").doc(id).get(), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 12000))]);
    if (d.exists) { const {iv, ct, title, experiments, lab, count} = d.data(), p = {id, iv, ct, title, experiments: experiments || {}, lab: lab || "", count: count || 0};
      if (box) await box.put("/mhk-pack/" + encodeURIComponent(id), new Response(JSON.stringify(p), {headers: {"Content-Type": "application/json"}})).catch(() => {}); return p; }
  } catch (e) {}
  const k = await kept(); if (k) return k;
  throw new Error("pack not found");
};
X.loadPack = id => PACKS[id] = PACKS[id] || readPack(id).catch(e => { delete PACKS[id]; throw e; });
// the same packing as scripts/build_exam_pack.mjs, in the browser: questions without answers, AES-GCM encrypted
X.pubQ = ({a, tol, why, ...rest}) => rest.orc ? {...rest, o: rest.o.map((_, i) => String(i + 1))} : rest;
X.makePack = async bank => {
  const key = bank.key || X.b64u(crypto.getRandomValues(new Uint8Array(32)));
  const pub = bank.questions.map(X.pubQ);
  const iv = crypto.getRandomValues(new Uint8Array(12)), k = await X.importKey(key);
  const ct = await crypto.subtle.encrypt({name: "AES-GCM", iv}, k, enc.encode(JSON.stringify(pub)));
  return {key, pack: {id: bank.id, lab: bank.lab || "", title: bank.title, experiments: bank.experiments, count: bank.questions.length, iv: X.b64u(iv), ct: X.b64u(ct)}};
};

// ---------- UI helpers ----------
X.esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
// Arabic text with Latin symbols, numbers and units: each such run becomes a left-to-right island,
// so "20 mA", "R1 = 1 kΩ" and "Vs·Rx/(R3 + Rx)" keep their order inside a right-to-left sentence.
X.rtlHTML = t => {
  t = String(t ?? "");
  if (!/[\u0600-\u06FF]/.test(t)) return X.esc(t);
  let out = "", last = 0; const re = /[^\u0600-\u06FF\u060C\u061B\u061F]+/g; let m;
  while ((m = re.exec(t))) {
    const seg = m[0]; if (!/[A-Za-z0-9ΩµΔτ]/.test(seg)) continue;
    const lead = seg.match(/^[\s.,:;!?]*/)[0], trail = seg.match(/[\s.,:;!?]*$/)[0], core = seg.slice(lead.length, seg.length - trail.length);
    if (!core) continue;
    out += X.esc(t.slice(last, m.index)) + X.esc(lead) + `<bdi dir="ltr">${X.esc(core)}</bdi>` + X.esc(trail); last = m.index + seg.length;
  }
  return out + X.esc(t.slice(last));
};
X.bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e ?? a}</span>`;
X.TYPES = {quiz: ["كويز", "Quiz"], monthly: ["امتحان شهري", "Monthly exam"], final: ["امتحان نهائي", "Final exam"], practice: ["تجريبي", "Practice"]};
X.typeName = t => X.TYPES[t] || [t, t];
X.qr = (text, cell) => { const q = qrcode(0, "M"); q.addData(text, "Byte"); q.make(); return q.createSvgTag({cellSize: cell || 6, margin: 4 * (cell || 6), scalable: true}); };   // the white margin of four modules that readers need
// The exam's clock is the server's, not the device's: a phone set ten minutes ahead would hand the paper in at once, one set back would gain time.
// The difference is read from the site's own answer to a small request, kept for a reload with no connection, and read again when the
// device's clock is changed (it stops agreeing with the browser's running counter) or the device wakes up.
let skew = 0, ck = null, syncing = null; const CK = "exam-skew";
try { const o = JSON.parse(localStorage.getItem(CK) || "null"); if (o && Math.abs(Date.now() - o.t) < 6 * 3600e3 && Number.isFinite(o.s)) skew = o.s; } catch (e) {}
X.syncClock = () => syncing || (syncing = (async () => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 4000);
  try { const t0 = Date.now(), p0 = performance.now(), r = await fetch("/assets/version.json?clock=" + t0, {cache: "no-store", signal: c.signal}), half = (performance.now() - p0) / 2, d = Date.parse(r.headers.get("date") || "");   // GitHub writes the present time here even on a cached copy: "age" must not be added
    if (!Number.isFinite(d)) return false;
    const s = Math.round(d + 500 + half - Date.now()); skew = Math.abs(s) < 3000 ? 0 : s; ck = Date.now() - performance.now(); localStorage.setItem(CK, JSON.stringify({s: skew, t: Date.now()})); return true;
  } catch (e) { return false; } finally { clearTimeout(t); syncing = null; } })());
let tried = 0;
X.now = () => { const k = Date.now() - performance.now(); if (ck !== null && Math.abs(k - ck) > 5000 && performance.now() - tried > 10000) { tried = performance.now(); X.syncClock(); } return Date.now() + skew; };
X.fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
// extra exam time set for a student in the section dashboard: a percent of the exam's time, in whole minutes
X.extraMin = (dur, pct) => Math.ceil((+dur || 0) * (+pct || 0) / 100);
X.csv = (rows, name) => { const t = "\ufeff" + rows.map(r => r.map(c => { c = String(c ?? ""); if (/^[\s]*[=+@-]/.test(c)) c = "\u0027" + c; return /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }).join(",")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], {type: "text/csv;charset=utf-8"})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };

// ---------- every QR can be downloaded, and every scan can read a picture ----------
// X.qrPng(text, title, sub, file): a white PNG (600 px code + name lines under it), saved to the device
X.qrPng = (text, title, sub, file) => {
  const q = qrcode(0, "M"); q.addData(text, "Byte"); q.make(); const n = q.getModuleCount(), m = 4, S = 600, k = S / (n + 2 * m);
  const H = S + (title ? 70 : 0) + (sub ? 44 : 0) + 20, c = document.createElement("canvas"); c.width = S; c.height = H; const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, S, H); g.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (q.isDark(r, col)) g.fillRect(Math.floor((col + m) * k), Math.floor((r + m) * k), Math.ceil(k), Math.ceil(k));
  g.fillStyle = "#14202b"; g.textAlign = "center"; let y = S + 40;
  if (title) { g.font = "700 34px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.fillText(String(title), S / 2, y, S - 40); y += 48; }
  if (sub) { g.font = "26px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.fillText(String(sub), S / 2, y, S - 40); }
  const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = (String(file || "qr").replace(/[^\w\u0600-\u06FF-]+/g, "-").slice(0, 60) || "qr") + ".png";
  document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 300);
};
X.dlBtn = (cls) => `<button class="${cls || "btn ghost"}" type="button" data-qrdl>⬇️ ${X.bi("تنزيل الباركود", "Download QR")}</button>`;
// the code reader (127 KB) is fetched only when something is to be scanned; it is on the offline list, so it works with no internet too
let qrLib = null;
X.needQR = () => window.jsQR ? Promise.resolve() : (qrLib = qrLib || new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/exam/lib/jsQR.min.js"; s.onload = ok; s.onerror = () => { qrLib = null; s.remove(); no(new Error("qr reader")); }; document.head.appendChild(s); }));
// X.scanFile(file) → the text of the QR in a picture, or "" (tries several sizes and inverted codes)
X.scanFile = async file => {
  const url = URL.createObjectURL(file), im = new Image();
  try { await X.needQR(); im.src = url; await im.decode(); const c = document.createElement("canvas"), g = c.getContext("2d", {willReadFrequently: true});
    for (const max of [900, 1600, 500, 2400]) { const r = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.round(im.naturalWidth * r); c.height = Math.round(im.naturalHeight * r);
      g.drawImage(im, 0, 0, c.width, c.height); const x = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, {inversionAttempts: "attemptBoth"}); if (x && x.data) return x.data; }
    return ""; } catch (e) { return ""; } finally { URL.revokeObjectURL(url); }
};
// a "QR from a picture" button that hands the text to onText (or says that none was found)
X.picBtn = (onText, onFail, cls) => { const l = document.createElement("label"); l.className = cls || "btn ghost"; l.style.cursor = "pointer";
  l.innerHTML = `🖼️ ${X.bi("باركود من صورة", "QR from a picture")}<input type="file" accept="image/*" hidden>`;
  l.querySelector("input").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const t = await X.scanFile(f); t ? onText(t) : (onFail && onFail()); };
  return l; };

// camera QR scanner: calls onText(text) for each code found; returns a stop() function
X.scanner = async (video, onText) => {
  await X.needQR();
  const st = await navigator.mediaDevices.getUserMedia({video: {facingMode: "environment", width: {ideal: 1280}, height: {ideal: 720}}, audio: false});
  video.srcObject = st; video.setAttribute("playsinline", ""); await video.play();
  const c = document.createElement("canvas"), g = c.getContext("2d", {willReadFrequently: true}); let on = true, last = "", lastT = 0, n = 0;
  const tick = () => { if (!on) return; if (video.readyState >= 2) { const w = Math.min(n++ % 2 ? 960 : 640, video.videoWidth), h = Math.round(video.videoHeight * w / video.videoWidth); c.width = w; c.height = h; g.drawImage(video, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h); const code = jsQR(d.data, w, h, {inversionAttempts: "attemptBoth"});
    if (code && code.data && (code.data !== last || Date.now() - lastT > 4000)) { last = code.data; lastT = Date.now(); onText(code.data); } }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  return () => { on = false; st.getTracks().forEach(t => t.stop()); video.srcObject = null; };
};

// ---------- fixed practical question (measurements labs) ----------
// p = {k: "I"|"V"|"P", v, r1, r2, tol, photo, rand}
//   I: one resistor R1 across the source, measure its current with the ammeter.
//   V: R1 and R2 in series (voltage divider), measure the voltage across R2.
//   P: R1 and R2 in parallel, measure the current in the R2 branch.
// With rand, each student gets their own source voltage and resistors from the board values (seeded).
// Two marked items: the ohmmeter reading of the resistor that matters, and the measured quantity.
// only values that exist on the lab's main board (1 kΩ left out on purpose)
X.RES = [1.2, 1.8, 2, 3.3, 4, 5, 6.8, 8, 10, 12, 15, 18];
X.VOLTS = [5, 6, 8, 9, 10, 12];
X.fmtR = r => r >= 1 ? (+r.toFixed(3)) + " kΩ" : Math.round(r * 1000) + " Ω";
X.PK = {I: ["قياس تيار مقاومة", "Current in a resistor"], V: ["قياس الجهد على مقطع (مقسِّم جهد)", "Voltage across a section (divider)"], P: ["قياس تيار فرع في دائرة توازٍ", "Branch current in a parallel circuit"]};
X.pracSpec = (p, seed) => {
  if (!p || p.none) return null;
  let {k = "I", v, r1, r2} = p;
  if (p.rand) { const r = X.rng("prac:" + seed); const pick = a => a[Math.floor(r() * a.length)];
    v = pick(X.VOLTS); r1 = pick(X.RES); do { r2 = pick(X.RES); } while (r2 === r1); }
  if (k === "I") r2 = null;
  const target = k === "I" ? v / r1 : k === "V" ? v * r2 / (r1 + r2) : v / r2;
  return {k, v, r1, r2, rm: k === "I" ? r1 : r2, target, unit: k === "V" ? "V" : "mA", tol: p.tol || 5, photo: !!p.photo};
};
X.pracItems = (p, seed) => (p && !p.none ? [{id: "prac-R", ty: "pracR", d: 1, x: 0}, {id: "prac-X", ty: "pracX", d: 1, x: 0}] : []).concat(X.simItems(p, seed));
/* ---------- the online exam built into the simulator (الامتحان الأونلاين المدمج بالمحاكي) ----------
   p.sim = {lab: "fund", k: number of simulator tasks}. Each student gets k tasks of different kinds with values drawn
   from the real Wasit board (seeded by the session and the student), so neighbours never share an answer.
   The simulator, opened in exam mode, sends back the meter reading itself; the mark compares it with the value
   the task should give (±5 %: the board's resistors are ±2 % off their colour code, as in the real lab). */
X.SIMBOARD = {A2: 100, A3: 220, A4: 500, A9: 1200, A10: 1200, A11: 1800, A12: 1800, A13: 2000, A14: 2000, A15: 3300, A16: 25000,
  B1: 4000, B2: 5000, B3: 6800, B4: 6800, B7: 8000, B9: 10000, B12: 12000, B13: 15000, B15: 18000, B16: 47000, B17: 56000};
X.SIMLABS = {fund: {ar: "محاكي مختبر القياسات (الأسس)", en: "Measurements (fundamentals) simulator", url: "/vlab/fund/"}};
const fmtOhm = v => v >= 1000 ? (v / 1000) + " kΩ" : v + " Ω";
// DEL 003 (digital techniques): the student builds a combinational circuit on the board; on submitting, the simulator
// runs every input combination on the switches and reads the LEDs, so the whole truth table is checked, not one row.
X.SIMLABS.del003 = {ar: "محاكي لوحة التقنيات الرقمية DEL 003", en: "DEL 003 digital trainer simulator", url: "/vlab/del003/"};
X.DIGT = [
  {n: 2, o: ["F"], e: "F = A · B'", f: (a, b) => [a & !b]},
  {n: 2, o: ["F"], e: "F = A' + B", f: (a, b) => [!a | b]},
  {n: 2, o: ["F"], e: "F = (A + B) · (A · B)'", f: (a, b) => [a ^ b]},
  {n: 2, o: ["F"], e: "F = A' · B' + A · B", f: (a, b) => [a === b]},
  {n: 2, o: ["F"], e: "F = (A' · B)'", f: (a, b) => [!(!a & b)]},
  {n: 3, o: ["F"], e: "F = A · B + C", f: (a, b, c) => [(a & b) | c]},
  {n: 3, o: ["F"], e: "F = (A + B) · C'", f: (a, b, c) => [(a | b) & !c]},
  {n: 3, o: ["F"], e: "F = A' · B + C", f: (a, b, c) => [(!a & b) | c]},
  {n: 3, o: ["F"], e: "F = (A · B)' · C", f: (a, b, c) => [!(a & b) & c]},
  {n: 3, o: ["F"], e: "F = A · B' + B · C'", f: (a, b, c) => [(a & !b) | (b & !c)]},
  {n: 3, o: ["F"], e: "F = A ⊕ B ⊕ C", f: (a, b, c) => [a ^ b ^ c]},
  {n: 3, o: ["F"], e: "F = A · B + B · C + A · C", f: (a, b, c) => [(a & b) | (b & c) | (a & c)]},
  {n: 3, o: ["F"], e: "F = (A + C) · (B' + C)", f: (a, b, c) => [(a | c) & (!b | c)]},
  {n: 2, o: ["S", "C"], ar: "جامعاً نصفياً: المجموع S والحمل C", f: (a, b) => [a ^ b, a & b]},
  {n: 3, o: ["S", "Cout"], ar: "جامعاً كاملاً: المدخل الثالث C هو الحمل الداخل Cin، والمخرجان المجموع S والحمل الخارج Cout", f: (a, b, c) => [a ^ b ^ c, (a & b) | (c & (a ^ b))]},
  {n: 2, o: ["D", "Bo"], ar: "طارحاً نصفياً (A − B): الفرق D والاستلاف Bo", f: (a, b) => [a ^ b, !a & b]},
  {n: 2, o: ["A>B", "A=B", "A<B"], ar: "مقارناً أحادي البت بثلاثة مخارج", f: (a, b) => [a & !b, a === b, !a & b]},
  {n: 2, o: ["Y0", "Y1", "Y2", "Y3"], ar: "مفككَ شفرة من 2 إلى 4 (المخرج Yi يكون 1 عندما يساوي AB العدد i)", f: (a, b) => [!a & !b, !a & b, a & !b, a & b]},
  {n: 3, o: ["Y"], ar: "مُجمِّعاً 2×1: المدخل A هو خط الاختيار، وB هو I0، وC هو I1 (Y = I0 عندما A = 0، وY = I1 عندما A = 1)", f: (a, b, c) => [a ? c : b]},
  {n: 3, o: ["P"], ar: "مولّد تماثل فردي لثلاثة بتات A وB وC (P يجعل عدد الآحاد الكلي فردياً)", f: (a, b, c) => [!(a ^ b ^ c)]}];
X.digBits = (t) => { const cols = t.o.map(() => ""); for (let v = 0; v < (1 << t.n); v++) { const x = [...Array(t.n)].map((_, i) => (v >> (t.n - 1 - i)) & 1); t.f(...x).forEach((y, j) => cols[j] += y ? "1" : "0"); } return cols.join("-"); };
const digSpec = (p, seed) => {
  const r = X.rng("sim:" + seed), order = X.shuffle(X.DIGT.map((_, i) => i), r), out = [];
  for (let i = 0; i < Math.min(12, p.sim.k); i++) {
    const t = X.DIGT[order[i % order.length]], ins = ["A", "B", "C"].slice(0, t.n), sws = ins.map((x, k) => `${x} على المفتاح S${k + 1}`).join("، "), leds = t.o.map((x, k) => `${x} على الثنائي L${k + 1}`).join("، ");
    out.push({id: "sim-" + (i + 1), kd: "dig", lab: "del003", m: "dig", n: t.n, k: t.o.length, u: "", a: X.digBits(t),
      ar: `ابنِ على لوحة DEL 003 دائرةً تنفّذ ${t.e ? `الدالة ${t.e}` : t.ar}، مستعملاً بوابات اللوحة الأساسية فقط (AND وOR وNOT وNAND وNOR وXOR). المداخل: ${sws}. المخارج: ${leds}. غذِّ كل شريحة تستعملها (VCC وGND) وشغّل POWER. عند التسليم تُفحص دائرتك تلقائياً لكل تراكيب المداخل.`});
  }
  return out;
};
X.simSpec = (p, seed) => {
  if (p && p.sim && p.sim.k && p.sim.lab === "del003") return digSpec(p, seed);
  if (!p || !p.sim || !p.sim.k || p.sim.lab !== "fund") return [];
  const r = X.rng("sim:" + seed), pick = a => a[Math.floor(r() * a.length)];
  const ids = Object.keys(X.SIMBOARD), R = id => X.SIMBOARD[id], nm = id => `${fmtOhm(R(id))} [${id}]`;
  const two = (ok) => { for (let t = 0; t < 200; t++) { const a = pick(ids), b = pick(ids); if (a !== b && ok(R(a), R(b))) return [a, b]; } return ["A13", "A15"]; };
  const V = [3, 4, 5, 6, 8, 9, 10, 12];
  const kinds = X.shuffle(["R", "RS", "RP", "I", "VD", "IP"], r), out = []; let tries = 0;
  for (let i = 0; i < Math.min(12, p.sim.k); i++) {
    const kd = kinds[i % kinds.length]; let t;
    if (kd === "R") { const a = pick(ids.filter(id => R(id) >= 220)); t = {m: "ohm", u: "kΩ", a: R(a) / 1000,
      parts: [a], ar: `قِس بالأوميتر مقاومة المقاومة ${nm(a)} من لوحة القطع، والدائرة غير موصولة بأي مصدر. اختر التدريج المناسب.`}; }
    else if (kd === "RS") { const [a, b] = two((x, y) => x + y <= 60000 && x >= 220 && y >= 220); t = {m: "ohm", u: "kΩ", a: (R(a) + R(b)) / 1000,
      parts: [a, b], ar: `صِل المقاومتين ${nm(a)} و${nm(b)} على التوالي، ثم قِس المقاومة الكلية بين طرفيهما البعيدين بالأوميتر.`}; }
    else if (kd === "RP") { const [a, b] = two((x, y) => x >= 470 && y >= 470); t = {m: "ohm", u: "kΩ", a: R(a) * R(b) / (R(a) + R(b)) / 1000,
      parts: [a, b], ar: `صِل المقاومتين ${nm(a)} و${nm(b)} على التوازي، ثم قِس المقاومة المكافئة بالأوميتر.`}; }
    else if (kd === "I") { let v, a; for (let tt = 0; tt < 200; tt++) { v = pick(V); a = pick(ids); const i = v / R(a); if (i >= 4e-4 && i <= 1.8e-2 && R(a) >= 220) break; }
      t = {m: "dca", u: "mA", a: v / R(a) * 1000, v, parts: [a], ar: `اضبط جهد المجهز 1 على ${v} V، وصِل المقاومة ${nm(a)} على طرفيه مع أميتر على التوالي، ثم شغّل الإخراج (OUTPUT) واقرأ التيار.`}; }
    else if (kd === "VD") { const v = pick(V), [a, b] = two((x, y) => x >= 470 && y >= 470 && x <= 20000 && y <= 20000); t = {m: "dcv", u: "V", a: v * R(b) / (R(a) + R(b)), v, parts: [a, b],
      ar: `اضبط جهد المجهز 1 على ${v} V، وصِل عليه المقاومتين ${nm(a)} ثم ${nm(b)} على التوالي، وقِس بالفولتميتر الجهد على طرفي ${nm(b)}.`}; }
    else { let v, a, b; for (let tt = 0; tt < 200; tt++) { v = pick(V); [a, b] = two((x, y) => x >= 470 && y >= 470); const i = v * (1 / R(a) + 1 / R(b)); if (i >= 2e-3 && i <= 1.8e-2) break; }
      t = {m: "dca", u: "mA", a: v * (1 / R(a) + 1 / R(b)) * 1000, v, parts: [a, b], ar: `اضبط جهد المجهز 1 على ${v} V، وصِل عليه المقاومتين ${nm(a)} و${nm(b)} على التوازي، وقِس بالأميتر التيار الكلي الخارج من المجهز.`}; }
    if (out.some(o => o.ar === t.ar) && tries++ < 60) { i--; continue; }   // never the same task twice in one paper
    out.push({id: "sim-" + (i + 1), kd, lab: "fund", ...t});
  }
  return out;
};
const v2 = p => p && p.sim && p.sim.v === 2;
X.simItems = (p, seed) => v2(p) ? X.simTasks(p.sim, seed) : X.simSpec(p, seed).map(t => ({id: t.id, ty: "sim", c: "p", d: 2, x: 0, task: {id: t.id, lab: t.lab, m: t.m, u: t.u, ar: t.ar, n: t.n, k: t.k, v: t.v, parts: t.parts}}));
X.simKeys = (p, seed) => v2(p) ? Object.fromEntries(X.simTasks(p.sim, seed).map(q => [q.id, q])) : Object.fromEntries(X.simSpec(p, seed).map(t => [t.id, t.m === "dig" ? {id: t.id, ty: "txt", k: "bits", a: t.a, c: "p", t: "🖥️ على المحاكي: " + t.ar} : {id: t.id, ty: "num", a: +t.a.toFixed(4), tol: t.m === "dca" ? 7 : 5, u: t.u, c: "p", t: "🖥️ على المحاكي: " + t.ar}]));
X.pracKey = (p, seed, photoOk) => { const sk = X.simKeys(p, seed), s = X.pracSpec(p, seed); if (!s) return sk;
  return {...sk, "prac-R": {id: "prac-R", ty: "num", a: s.rm, tol: s.tol}, "prac-X": {id: "prac-X", ty: "num", a: s.target, tol: s.tol, rejected: photoOk === false}}; };
// circuit drawings (left-to-right, colours follow the text colour)
X.circuitSVG = sp => {
  const R = (x, y, lbl, vert) => vert ? `<path d="M${x} ${y}v8l-12 6 24 12-24 12 24 12-24 12 24 12-12 6v8" fill="none"/><text x="${x - 20}" y="${y + 50}" font-size="16" text-anchor="end" stroke="none" fill="currentColor" font-weight="700">${lbl}</text>`
    : `<path d="M${x} ${y}h8l6-12 12 24 12-24 12 24 12-24 12 24 6-12h8" fill="none"/><text x="${x + 46}" y="${y - 18}" font-size="16" text-anchor="middle" stroke="none" fill="currentColor" font-weight="700">${lbl}</text>`;
  const meter = (x, y, ch) => `<circle cx="${x}" cy="${y}" r="20" fill="none"/><text x="${x}" y="${y + 7}" font-size="20" text-anchor="middle" stroke="none" fill="currentColor" font-weight="700">${ch}</text>`;
  const src = `<line x1="22" y1="96" x2="58" y2="96"/><line x1="30" y1="108" x2="50" y2="108" stroke-width="6"/><text x="12" y="78" font-size="17" text-anchor="start" stroke="none" fill="currentColor" font-weight="700">${sp.v} V</text>`;
  let body;
  if (sp.k === "I") body = `<path d="M40 96V30H110M198 30H300V82M300 122V170H40V108" fill="none"/>${R(110, 30, "R = " + X.fmtR(sp.r1))}${meter(300, 102, "A")}`;
  else if (sp.k === "V") body = `<path d="M40 96V30H90M178 30H240V60M240 148V170H40V108" fill="none"/>${R(90, 30, "R1 = " + X.fmtR(sp.r1))}${R(240, 60, "R2 = " + X.fmtR(sp.r2), true)}
    <path d="M240 66H300V86M300 126V142H240" fill="none" stroke-dasharray="5 4"/>${meter(300, 106, "V")}`;
  else body = `<path d="M40 96V30H330M330 118V126M330 166V178H40V108M170 118V178" fill="none"/>${R(170, 30, "R1 = " + X.fmtR(sp.r1), true)}${R(330, 30, "R2 = " + X.fmtR(sp.r2), true)}${meter(330, 146, "A")}`;
  return `<svg viewBox="0 0 360 200" direction="ltr" xmlns="http://www.w3.org/2000/svg" role="img" style="width:100%;max-width:440px;display:block;margin:6px auto"><g stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" font-family="IBM Plex Sans,Arial,sans-serif">${src}${body}<text x="60" y="92" font-size="15" stroke="none" fill="currentColor">+</text><text x="60" y="122" font-size="17" stroke="none" fill="currentColor">−</text></g></svg>`;
};
// photo quality: mean brightness and sharpness (variance of a Laplacian on a small grey copy)
X.photoQuality = canvas => {
  const w = 240, h = Math.round(canvas.height * w / canvas.width), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", {willReadFrequently: true}); g.drawImage(canvas, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
  let sum = 0; for (let i = 0; i < w * h; i++) { L[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; sum += L[i]; }
  const mean = sum / (w * h); let s1 = 0, s2 = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, lap = 4 * L[i] - L[i - 1] - L[i + 1] - L[i - w] - L[i + w]; s1 += lap; s2 += lap * lap; n++; }
  const sharp = s2 / n - (s1 / n) ** 2;
  return {mean, sharp, ok: mean > 45 && mean < 235 && sharp > 60};
};

X.ADMINS = window.MHKV ? [] : ["mhmdhmazahkut@gmail.com"];
// the pages of the person's posts, for the row under every page's title (exam/desk.js, exam/student-home.js): [address, Arabic, English].
// Worked out from what the bell keeps on the device; it only draws links, and each page checks the person again.
X.postOf = u => { const em = String((u && u.email) || "").toLowerCase(), g = k => { try { return JSON.parse(localStorage.getItem(k + em) || "null"); } catch (e) { return null; } }, V = window.MHKV, a = g("mhk-appr:") || {}, k = V ? ({stu: "stu", sub: "sub"}[V] || "tch") : X.isAdmin(u) ? "own" : a.t ? "tch" : a.a ? "stu" : (localStorage.getItem("mhk-role:" + em) || "").replace(/"/g, ""), p = (g("mhk-post:") || {}).k;
  return {k, crd: k === "tch" && (V ? V === "crd" : !!+localStorage.getItem("mhk-crd:" + em)), head: k === "tch" && (V ? V === "head" : p === "head"), dep: k === "tch" && !V && p === "dep", exc: k === "tch" && !V && !!(g("mhk-exc:") || {}).at, rep: k === "stu" && !V && !!localStorage.getItem("mhk-isrep:" + em)}; };
X.posts = u => { const r = X.postOf(u), o = r.k === "own", t = r.k === "tch"; return [["/account.html", "صفحتي", "My page"], o && ["/exam/teacher.html?admin", "لوحة المطور", "Developer dashboard"], (t || o) && ["/exam/teacher.html", "لوحة الأستاذ", "Teacher dashboard"],
  (r.crd || r.dep || r.head || o) && ["/exam/coordinator.html", r.head ? "لوحة رئيس القسم" : r.dep ? "لوحة وكيل المقرر" : "لوحة مقرر القسم", r.head ? "Head's dashboard" : r.dep ? "Deputy's dashboard" : "Coordinator dashboard"], (r.exc || o) && ["/exam/committee.html", "اللجنة الامتحانية", "Exam committee"],
  r.k === "stu" && ["/exam/my-section.html", "صفحة الشعبة", "Section page"], r.rep && ["/exam/dept.html#rep", "تمثيل الشعبة", "Representative"], (t || r.k === "stu") && ["/exam/dept.html", "خدمات القسم", "Department services"]].filter(Boolean); };
// the magnifier of the quick jump (exam/quick.js) in that row, and the file behind it
X.quickBtn = () => `<button type="button" data-quick aria-keyshortcuts="Control+K"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5"/></svg>${X.bi("الانتقال السريع", "Quick jump")}<kbd>Ctrl K</kbd></button>`;
// what a page says when the database does not answer (assets/db.js): the truth, and a button to try again; the role is never doubted
X.down = () => { const w = window.MHKDown, main = document.querySelector("main"), old = document.getElementById("mhk-dn"); document.body.classList.toggle("mhk-nr", !!(w && w.role)); if (!w || !main) { if (old) old.remove(); return; }
  let back = ""; try { const t = new Date(), h = new Intl.DateTimeFormat("en-GB", {timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit", hourCycle: "h23"}).format(t).split(":"); back = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", {timeZone: "Asia/Baghdad", hour: "numeric", minute: "2-digit"}).format(new Date(t.getTime() + ((23 - h[0]) * 60 + 60 - h[1]) * 6e4)); } catch (e) {}
  const q = /exhausted/.test(w.code), slow = w.code === "slow", T = q ? ["بلغت البوابة حدّها اليومي من القراءة", "The portal reached its daily reading limit"] : slow ? ["قاعدة البيانات تتأخر في الرد", "The database is slow to answer"] : ["تعذّر الاتصال بقاعدة البيانات", "Could not reach the database"],
    P = q ? [`صفتك وبياناتك محفوظة ولم يتغيّر منها شيء. يتجدد الحد نحو الساعة ${back} بتوقيت بغداد.`, "Your role and your data are safe and unchanged. The limit renews at midnight Pacific time (about 10 to 11 am in Baghdad)."] : slow ? ["ما زلنا نحاول. تستطيع الانتظار أو إعادة المحاولة.", "Still trying. You can wait or try again."] : ["تحقق من الإنترنت ثم أعد المحاولة. وإن كان الإنترنت يعمل فقد تكون البوابة بلغت حدّها اليومي. صفتك وبياناتك محفوظة ولم يتغيّر منها شيء.", "Check your connection and try again. If you are online, the portal may have reached its daily limit. Your role and your data are safe and unchanged."];
  const d = old || document.createElement("section"); d.id = "mhk-dn"; d.setAttribute("role", "status"); d.innerHTML = `<b>${X.bi(...T)}</b><p>${X.bi(...P)}</p><button class="btn" type="button">${X.bi("إعادة المحاولة", "Try again")}</button>${w.role ? "" : ` <button class="btn ghost" type="button">${X.bi("إغلاق", "Close")}</button>`}`;
  { const c = d.querySelector(".ghost"); if (c) c.onclick = () => { d.remove(); }; }
  d.querySelector("button").onclick = () => { const U = window.MHKAppUpdate; if (!U || U.manualAllowed()) location.reload(); };
  if (!old) { const s = document.createElement("style"); s.textContent = `#mhk-dn{border:1.5px solid #c98a2b;border-inline-start-width:6px;border-radius:14px;background:#fff8ea;color:#3d2a05;padding:14px 16px;margin:0 0 14px;font-size:16px;line-height:1.7}#mhk-dn b{font-size:17.5px}#mhk-dn p{margin:2px 0 10px}[data-theme=dark] #mhk-dn{background:#2b2210;color:#ffe9bd}body.mhk-nr.desk main>*:not(.dk-top,#mhk-dn),body.mhk-nr.pg-acct #a-in>*:not(.ahead){display:none!important}`; document.head.append(s);
    const top = main.querySelector(":scope>.dk-top"); top ? top.after(d) : main.prepend(d); if (!top && document.body.classList.contains("desk")) new MutationObserver((_, o) => { const t = main.querySelector(":scope>.dk-top"); if (t) { o.disconnect(); t.after(d); } }).observe(main, {childList: true}); } };
if (typeof addEventListener === "function") {   // not in the tests that load this file without a browser
  addEventListener("mhk-down", () => X.down()); if (window.MHKDown) setTimeout(X.down);   // the failure may come before this file
 addEventListener("online", () => { const w = window.MHKDown; if (w && w.role && !/exhausted/.test(w.code)) location.reload(); }); }
X.quickLoad = () => { if (window.MHKQuick || document.getElementById("qk-js")) return; const s = document.createElement("script"); s.id = "qk-js"; s.src = "/exam/quick.js"; document.head.append(s); };
X.isAdmin = u => !!u && X.ADMINS.includes((u.email || "").toLowerCase()) && (u.emailVerified || (u.providerData || []).some(p => p.providerId === "google.com"));
X.BASE = location.origin;
// public role card: exam project roleOf/{sha256(email)} = {r: "stu" | "tch" | "sub"} — lets every page know the role of
// someone who has not signed in to the exam section on that device (the card holds the role only, never the email)
X.sha = async t => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))), b => b.toString(16).padStart(2, "0")).join("");
// the site project keeps a copy of the role (roles/{email}; teachers also staff/{email}) so the simulators and the app know it on any device
const siteRoleCopy = async (em, r) => { try { if (!firebase.apps.some(a => a.name === "[DEFAULT]")) return; const sd = firebase.firestore(), TS = firebase.firestore.FieldValue.serverTimestamp();
  await sd.collection("roles").doc(em).set({r, at: TS});
  if (r === "tch") await sd.collection("staff").doc(em).set({at: TS}).catch(() => {}); else await sd.collection("staff").doc(em).delete().catch(() => {}); } catch (e) {} };
// a verified student or teacher is told so wherever a verification request could be sent, and sends none
X.verifiedMsg = role => `<p class="msg ok" style="margin:0 0 10px"><svg viewBox="0 0 24 24" width="1.15em" height="1.15em" aria-hidden="true" style="vertical-align:-.2em"><circle cx="12" cy="12" r="11" fill="#1d9bf0"/><path d="M7 12.4l3.3 3.3L17 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg> ${role === "tch"
  ? X.bi("حسابك <b>أستاذ موثّق ومعتمد</b>، ولا حاجة إلى إرسال طلب توثيق مرة أخرى.", "Your account is a <b>verified teacher</b>. There is no need to send a verification request again.")
  : X.bi("حسابك <b>طالب موثّق ومعتمد</b>، ولا حاجة إلى إرسال طلب توثيق مرة أخرى.", "Your account is a <b>verified student</b>. There is no need to send a verification request again.")}</p>`;
// the role on record now ("tch", "stu" or ""): read again just before a request is sent, the form may have been open since before the approval
X.verifiedRole = async (db, em) => { const has = c => db.collection(c).doc(em).get().then(d => d.exists).catch(() => false);
  const [t, a] = await Promise.all([has("teachers"), has("approved")]); return t ? "tch" : a ? "stu" : ""; };
X.roleCard = async (db, em, r) => { em = String(em || "").trim().toLowerCase(); if (!em || !/^(stu|tch|sub)$/.test(r)) return;
  try { await db.collection("roleOf").doc(await X.sha(em)).set({r, at: firebase.firestore.FieldValue.serverTimestamp()}); } catch (e) { console.warn("roleCard", e.code || e); }
  siteRoleCopy(em, r); try { dispatchEvent(new Event("mhk-settle")); } catch (e) {} };
// the academic year a date falls in; it starts on 1 September (Dec 2026 and Mar 2027 are both "2026-2027")
// a real name: at least `min` parts with letters in them (an initial such as «B.» counts) and six letters in all; marks such as «٭٭» or «...» are not a name
X.nameParts = n => String(n || "").trim().split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
X.realName = (n, min = 3) => X.nameParts(n) >= min && (String(n || "").match(/\p{L}/gu) || []).length >= 6;
// A student's request to the coordinator (depts/{did}/cases): sent in one batch with the daily count (casePace/{em}, at most 10 a
// day, checked by the rules). The day is the server's, so a clock a little off tries the next and the previous day too.
X.CASE_MAX = 10;
X.sendCase = async (D, em, o) => {
  const P = D.collection("casePace").doc(em), ref = D.collection("cases").doc(), day = Math.floor(Date.now() / 864e5), den = e => e && e.code === "permission-denied";
  let p = null; try { const s = await P.get(); p = s.exists ? s.data() : null; } catch (e) {}
  for (const d of [day, day + 1, day - 1]) {
    const c = p && p.d === d ? p.c + 1 : 1;
    if (c > X.CASE_MAX) throw {code: "case-limit"};
    try { const b = D.firestore.batch(); b.set(ref, o); b.set(P, {d, c, last: ref.id}); await b.commit(); return ref; } catch (e) { if (!den(e)) throw e; }
  }
  await ref.set(o); return ref;   // the rules before the daily count take the request alone
};
X.caseErr = e => e && e.code === "case-limit" ? X.bi(`بلغتَ الحدّ اليومي للطلبات (${X.CASE_MAX} طلبات). أرسل طلبك غداً، أو راجع المقرِّر.`, `You have reached today's limit of ${X.CASE_MAX} requests. Send it tomorrow, or see the coordinator.`) : null;
X.acadYear = (d = new Date()) => { d = d && d.toDate ? d.toDate() : new Date(d); const y = d.getFullYear(), s = d.getMonth() >= 8 ? y : y - 1; return `${s}-${s + 1}`; };
window.EXAM = X;

})();

