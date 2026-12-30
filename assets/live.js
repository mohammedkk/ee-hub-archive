/* Live sessions (window.MHKLive), on every page of the portal.
   A teacher (his sections), a department coordinator (his department) or the developer (everyone) starts a session from
   /exam/live.html or from the 🔴 button of a lab. The host's page and simulator are sent to Firestore (project exam-test2026):
     live/{id}          code, title, host, who is invited, the Meet/Zoom/Teams link, state, until
     live/{id}/s/now    the host's page, scroll position and simulator state (once it settles, or every 3 s while it keeps changing; never more than once in 2 s)
     live/{id}/joined/{uid}  who joined
   The students it is meant for see an invitation on any page; joining (button, code or QR) opens the meeting link for voice and
   screen, and their own page then follows the host: same page, same place, same experiment, same cords and knobs.
   The follower can pause following, and leave. Nothing here sends any data of the follower beyond the join record. */
(function () {
  "use strict";
  if (window.MHKLive) return;
  const KH = "mhk-live-host", KJ = "mhk-live-join", KX = "mhk-live-hide", KM = "mhk-live-me";
  const ss = {get: k => { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (e) { return null; } },
    set: (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
  const ar = () => document.documentElement.dataset.lang !== "en";
  const bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const low = s => String(s || "").trim().toLowerCase();
  const ms = t => t && t.toMillis ? t.toMillis() : (t && t.seconds ? t.seconds * 1000 : 0);
  const here = () => { const u = new URL(location.href); ["live", "c"].forEach(k => { if (u.pathname !== "/exam/live.html") u.searchParams.delete(k); }); return u.pathname + (u.search || ""); };
  // never during an exam: the exam page itself, a simulator in exam mode, or the exam simulator
  const inExam = () => !!window.__mhkExam || /^\/exam\/(index\.html|sim\.html)?$/.test(location.pathname) || /[?&]exam=/.test(location.search);
  const MEET_OK = /^https:\/\/(meet\.google\.com|([a-z0-9-]+\.)?zoom\.us|teams\.microsoft\.com|teams\.live\.com)\//i;

  /* ---------- look ---------- */
  const css = document.createElement("style");
  /* the host answers a raised hand with one press; the student sees the answer in the live bar */
  const HA = [["ok", "✔ تمّت الإجابة", "✔ Answered"], ["re", "🔁 سأعيد الشرح الآن", "🔁 I will explain it again now"], ["wt", "⏳ سأجيبك بعد قليل", "⏳ I will answer you shortly"], ["mt", "🎧 تابع الصوت في الاجتماع", "🎧 Follow the voice in the meeting"]];
  const HQ = [["n", "❓ لم أفهم الخطوة الحالية", "❓ I did not follow this step"], ["r", "🔁 أعد الشرح من فضلك", "🔁 Please explain again"], ["s", "🐢 أبطأ قليلاً من فضلك", "🐢 A little slower, please"], ["v", "🔇 الصوت أو الشاشة لا تصلني", "🔇 Voice or screen is not reaching me"], ["d", "✅ أكملت الخطوة", "✅ I finished the step"]];
  css.textContent = `.mhl-ans{flex-basis:100%;padding:6px 8px;border-radius:8px;background:rgba(58,208,122,.18);font-size:14px}.mhl-hq{flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.18)}.mhl-hq button{font:inherit;font-size:13px}.mhl-bar{position:fixed;inset-inline:0;bottom:10px;margin:auto;width:max-content;max-width:calc(100vw - 16px);z-index:2147483000;display:flex;flex-wrap:wrap;align-items:center;gap:6px;
    padding:7px 10px;border-radius:14px;background:#12212b;color:#fff;box-shadow:0 6px 22px #0007;font:600 14px/1.3 "IBM Plex Sans Arabic","IBM Plex Sans",Tahoma,sans-serif}
  .mhl-bar b.dot{width:10px;height:10px;border-radius:50%;background:#e5372c;box-shadow:0 0 0 0 #e5372c99;animation:mhlp 1.6s infinite}
  @keyframes mhlp{0%{box-shadow:0 0 0 0 #e5372c99}70%{box-shadow:0 0 0 9px #e5372c00}100%{box-shadow:0 0 0 0 #e5372c00}}
  .mhl-bar button,.mhl-bar a{font:inherit;font-size:13px;min-height:34px;padding:3px 10px;border-radius:9px;border:1px solid #ffffff40;background:#ffffff14;color:#fff;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:4px}
  .mhl-bar .go{background:#c62828;border-color:#c62828}.mhl-bar .meet{background:#1a73e8;border-color:#1a73e8}.mhl-bar .code{font:700 17px/1 ui-monospace,Consolas,monospace;letter-spacing:2px;direction:ltr}
  .mhl-bar .t{max-width:34vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mhl-stack{position:fixed;top:118px;inset-inline-end:12px;z-index:2147483000;display:flex;flex-direction:column;gap:10px;max-width:min(380px,calc(100vw - 24px))}
  @media(max-width:760px){.mhl-stack{top:auto;bottom:max(12px,env(safe-area-inset-bottom));inset-inline:12px;max-width:none}}
  .mhl-inv{background:#fff;color:#12212b;border-radius:14px;box-shadow:0 8px 26px #0005;
    border-inline-start:5px solid #e5372c;padding:12px 14px;font:500 14px/1.45 "IBM Plex Sans Arabic","IBM Plex Sans",Tahoma,sans-serif}
  [data-theme=dark] .mhl-inv{background:#14303d;color:#fff}
  .mhl-inv h4{margin:0 0 4px;font-size:15px}.mhl-inv .row{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
  .mhl-inv button{font:inherit;font-weight:700;min-height:38px;padding:4px 12px;border-radius:9px;border:0;cursor:pointer}.mhl-inv .go{background:#c62828;color:#fff}.mhl-inv .no{background:#0000000f;color:inherit}
  .mhl-qr{position:fixed;inset:0;z-index:2147483001;background:#fff;color:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;font:600 18px "IBM Plex Sans Arabic",Tahoma,sans-serif}
  .mhl-qr .c{font:800 64px/1 ui-monospace,Consolas,monospace;letter-spacing:10px;direction:ltr}.mhl-qr button{position:absolute;top:14px;inset-inline-end:14px;font:inherit;padding:6px 14px;border-radius:9px}
  .mhl-qr #mhl-q{background:#fff;padding:10px}.mhl-qr #mhl-q img,.mhl-qr #mhl-q canvas{width:min(56vh,80vw)!important;height:auto!important;image-rendering:pixelated}
  .mhl-start{font:inherit;font-weight:700}`;
  document.head.appendChild(css);
  let bar = null;
  const putBar = html => { if (!bar) { bar = document.createElement("div"); bar.className = "mhl-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "live session"); document.body.appendChild(bar); } bar.innerHTML = html; return bar; };
  const dropBar = () => { if (bar) { bar.remove(); bar = null; } };
  const stack = () => document.querySelector(".mhl-stack") || document.body.appendChild(Object.assign(document.createElement("div"), {className: "mhl-stack"}));

  /* ---------- firebase ---------- */
  const app = () => { try { return firebase.app("exam"); } catch (e) { return null; } };
  let DB = null, EU = null;
  const ready = () => new Promise(res => {
    const t0 = Date.now(), tick = () => {
      const a = window.firebase && firebase.apps && app();
      if (a && a.firestore && a.auth) { const off = a.auth().onAuthStateChanged(u => { if (u) { off(); res({a, u}); } }, () => res(null)); return; }   // the exam sign-in may arrive later (assets/link.js): wait for it
      if (Date.now() - t0 > 20000) return res(null); setTimeout(tick, 400);
    }; tick();
  });
  const meName = () => { try { const p = JSON.parse(localStorage.getItem("mhk-me:" + low(EU.email)) || "null"); if (p && p.name) return p.name; } catch (e) {} return EU.displayName || EU.email.split("@")[0]; };

  // the department key, the same as CRD.did (exam/crd-core.js) and MHKRoster.did (assets/bell.js)
  const didOf = (univ, dept) => { if (window.CRD && CRD.did) try { return CRD.did(univ, dept) || ""; } catch (e) {}
    const f = s => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase(),
      u = f(univ).replace(/^(ال)?جامعه /, ""), d = f(dept).replace(/^قسم /, ""); return u && d ? (u + "~" + d).replace(/ /g, "-").slice(0, 200) : ""; };
  /* who am I, what may I start, and which invitations are meant for me (kept 20 minutes in this tab) */
  async function me() {
    const c = ss.get(KM); if (c && c.em === low(EU.email) && Date.now() - c.t < 20 * 60e3) return c;
    const em = low(EU.email), g = col => DB.collection(col).doc(em).get().then(d => d.exists ? d.data() : null).catch(() => null);
    const [tc, cr, ap] = await Promise.all([g("teachers"), g("coordinators"), g("approved")]);
    let own = false; try { own = !!(window.MHKA && await MHKA.isOwner(em)); } catch (e) {}
    let cls = [], did = "";
    try { const q = await DB.collectionGroup("members").where("uid", "==", EU.uid).get();
      cls = q.docs.filter(d => d.ref.parent.parent && d.ref.parent.parent.parent.id === "classes" && (d.data().status || "approved") === "approved").map(d => d.ref.parent.parent.id); } catch (e) {}
    try { const p = (await DB.collection("profiles").doc(EU.uid).get()).data() || {}; did = didOf(p.univ, p.dept); } catch (e) {}
    // the sections whose representative (ممثل الشعبة) I am: named by the section's teacher in classes/{cid}.reps
    let reps = []; try { reps = (await DB.collection("classes").where("reps", "array-contains", em).get()).docs.map(d => ({id: d.id, name: d.data().name || d.id, sub: d.data().subjectName || "", teacher: d.data().ownerEmail || "", tname: d.data().teacher || ""})); } catch (e) {}
    // and the one the coordinator named for the section (depts/{did}/reps): the same person, in every course section he belongs to
    if (did && ap) try { const R = (await DB.collection("depts").doc(did).collection("reps").where("em", "==", em).get()).docs.map(d => d.id); if (R.length) for (const c of cls.filter(c => !reps.some(r => r.id === c))) { const d = await DB.collection("classes").doc(c).get().catch(() => null), x = d && d.data(); if (x && R.includes([x.stage, x.section, x.shift].join("_"))) reps.push({id: c, name: x.name || c, sub: x.subjectName || "", teacher: x.ownerEmail || "", tname: x.teacher || "", did}); } } catch (e) {}
    const o = {t: Date.now(), em, own, tch: !!tc, crd: cr ? {did: cr.did || "", name: cr.deptName || cr.dept || ""} : null, stu: !!ap, cls, did, reps};
    ss.set(KM, o); return o;
  }
  const dept = m => !!m && (m.own || m.tch || m.crd || m.stu), open = m => { const q = DB.collection("live").where("state", "==", "live"); return dept(m) ? q : q.where("kind", "==", "all"); };   // as the rules allow
  // a session for one lab group names its members (uids); without them the whole section is invited
  const invited = (d, uid) => !(d.uids || []).length || d.uids.includes(uid);
  const mayHost = m => m && (m.own || m.tch || m.crd);
  const meantFor = (d, m) => d.state === "live" && ms(d.until) > Date.now() && d.host !== m.em
    && (d.kind === "all" || (d.kind === "dept" && d.did && d.did === m.did) || (d.kind === "cls" && (d.cls || []).some(c => m.cls.includes(c)) && invited(d, EU.uid)) || m.own);

  /* ---------- the simulators, called up during a session: the followers' pages go there with the host's ---------- */
  const simList = () => { const L = window.SiteNav && SiteNav.SIMS; return L && L.length ? L.map(x => [x[1], x[2], x[3]]) : [["/vlab/", "🧪 جميع المختبرات الافتراضية", "🧪 All virtual labs"], ["/vlab/fund/", "📏 مختبر القياسات الافتراضي", "Measurements lab"], ["/vlab/del003/", "🔢 محاكي لوحة DEL 003", "DEL 003 board"], ["/vlab/machines/", "⚙️ مختبر المكائن الافتراضي", "Machines lab"]]; };
  function simPick() { const old = document.querySelector(".mhl-sims"); if (old) return old.remove(); const L = simList(), box = document.createElement("div"); box.className = "mhl-inv mhl-sims"; box.setAttribute("role", "dialog");
    box.innerHTML = `<h4>🧪 ${bi("استدعاء محاكٍ أو مختبر افتراضي", "Call up a simulator")}</h4><div style="opacity:.85">${bi("تنتقل إليه أنت والطلبة المتابعون معاً، وتستمر الجلسة.", "You and the students who follow go there together; the session goes on.")}</div><input type="search" aria-label="${ar() ? "بحث في المحاكيات" : "Search"}" placeholder="${ar() ? "ابحث باسم المحاكي" : "Search"}" style="width:100%;box-sizing:border-box;min-height:40px;margin:8px 0;font:inherit;padding:4px 10px;border-radius:9px;border:1px solid #8886"><div class="ls" style="max-height:44vh;overflow:auto;display:grid;gap:6px"></div><div class="row"><button type="button" class="no" data-x>${bi("إغلاق", "Close")}</button></div>`;
    const q = box.querySelector("input"), ls = box.querySelector(".ls"), put = () => { const k = q.value.trim().toLowerCase(); ls.innerHTML = L.filter(x => !k || (x[1] + " " + x[2]).toLowerCase().includes(k)).map(x => `<button type="button" data-u="${esc(x[0])}" style="text-align:start;background:#8882;color:inherit">${bi(esc(x[1]), esc(x[2]))}</button>`).join("") || `<span>${bi("لا يوجد محاكٍ بهذا الاسم.", "None by that name.")}</span>`; };
    q.oninput = put; put(); stack().appendChild(box); q.focus();
    box.onclick = e => { if (e.target.closest("[data-x]")) return box.remove(); const b = e.target.closest("[data-u]"); if (!b) return; box.remove(); if (b.dataset.u !== location.pathname) location.assign(b.dataset.u); }; }

  /* ---------- the host ---------- */
  let hostOff = [];
  /* the simple simulators (/sim/*) have no state object: their inputs, lists and switches are the state, sent by id (or place) and applied with the same events a hand would fire */
  /* the host's simulator state is applied key by key onto the follower's own: no text that could be read as HTML (< > " ' & `), Sets and Maps kept (JSON cannot carry them), size bounded */
  const okStr = v => typeof v !== "string" || (v.length < 300 && !/[<>"'&`]/.test(v));
  const clean = (v, d = 0) => { if (d > 6) return undefined; if (v === null || typeof v === "number" || typeof v === "boolean") return v; if (typeof v === "string") return okStr(v) ? v : undefined;
    if (Array.isArray(v)) return v.length > 4096 ? undefined : v.map(x => clean(x, d + 1)).filter(x => x !== undefined);
    if (typeof v === "object") { const o = {}; for (const k of Object.keys(v)) { if (k === "__proto__" || k === "constructor" || !okStr(k)) continue; const c = clean(v[k], d + 1); if (c !== undefined) o[k] = c; } return o; } return undefined; };
  const xMerge = (dst, src, d = 0) => { if (!src || typeof src !== "object" || d > 5) return; for (const k of Object.keys(src)) { if (k === "__proto__" || k === "constructor" || !okStr(k)) continue; const a = dst[k], b = src[k];
    if (a instanceof Set || a instanceof Map) continue;
    if (a && typeof a === "object" && !Array.isArray(a) && b && typeof b === "object" && !Array.isArray(b)) xMerge(a, b, d + 1);
    else { const c = clean(b, d); if (c !== undefined) dst[k] = c; } } };
  const formCtl = () => /^\/sim\//.test(location.pathname) ? [...document.querySelectorAll("main input, main select, main textarea")].filter(e => !e.closest(".mhl-bar,.mhl-stack,header,nav,form[role=search]") && e.type !== "file" && e.type !== "password" && e.type !== "hidden") : [];
  const formGet = () => { const c = formCtl(); if (!c.length) return null; const o = {}; c.forEach((e, i) => { o[e.id || "#" + i] = (e.type === "checkbox" || e.type === "radio") ? (e.checked ? 1 : 0) : e.value; }); return o; };
  const formSet = f => { formCtl().forEach((e, i) => { const k = e.id || "#" + i; if (!(k in f)) return; const v = f[k];
    if (e.type === "checkbox" || e.type === "radio") { if (!!v === e.checked) return; e.checked = !!v; } else { if (e.value === String(v)) return; e.value = v; }
    e.dispatchEvent(new Event("input", {bubbles: true})); e.dispatchEvent(new Event("change", {bubbles: true})); }); };
  async function startHost(h) {
    hostOff.forEach(f => f()); hostOff = [];
    const ref = DB.collection("live").doc(h.id);
    let d = null; try { d = (await ref.get()).data(); } catch (e) {}
    if (!d || d.state !== "live" || ms(d.until) < Date.now()) { ss.set(KH, null); dropBar(); return; }
    let n = 0, hands = [], panel = null;
    const handsPanel = () => { if (panel) panel.remove(); panel = null; if (!hands.length) return;
      panel = document.createElement("div"); panel.className = "mhl-inv"; panel.innerHTML = `<h4>✋ ${bi("الأيدي المرفوعة", "Raised hands")} (${hands.length})</h4>` +
        hands.map((x, i) => `<div style="padding:6px 0;border-top:1px solid #8883">${i + 1}. <b>${esc(x.name)}</b>${x.q ? `<div style="opacity:.85">${esc(x.q)}</div>` : ""}<div class="row">${HA.map(([k, t, e]) => `<button type="button" class="${k === "ok" ? "no" : ""}" data-down="${esc(x.id)}" data-r="${k}">${bi(t, e)}</button>`).join("")}</div></div>`).join("");
      stack().appendChild(panel);
      panel.onclick = e => { const b = e.target.closest("[data-down]"); if (!b) return; const r = HA.find(x => x[0] === b.dataset.r) || HA[0]; b.disabled = true; ref.collection("joined").doc(b.dataset.down).update({hand: false, a: r[1] + " | " + r[2] + " | " + Date.now().toString(36)}).catch(x => { b.disabled = false; alert(x.code || x); }); }; };
    const paint = () => putBar(`<b class="dot"></b><span class="t" title="${esc(d.title)}">${bi("جلستك المباشرة:", "Your live session:")} ${esc(d.title)}</span>
      <span>${bi("الرمز", "Code")}</span><span class="code">${esc(d.code)}</span>
      <button type="button" data-a="qr">📱 ${bi("الباركود", "QR")}</button>
      <a href="/exam/live.html#s=${esc(h.id)}">👥 ${n} ${bi("حاضر", "joined")}</a>
      <button type="button" class="go" data-a="sims">🧪 ${bi("المحاكيات", "Simulators")}</button>
      <button type="button" data-a="hands"${hands.length ? ' class="go"' : ""}>✋ ${hands.length}</button>
      <button type="button" data-a="more" title="${ar() ? "تمديد الجلسة 30 دقيقة" : "Extend by 30 minutes"}">⏱ +30</button>
      ${d.meet ? `<a class="meet" href="${esc(d.meet)}" target="_blank" rel="noopener">🎧 ${bi("الصوت والشاشة", "Voice & screen")}</a>` : ""}
      <button type="button" class="go" data-a="end">⏹ ${bi("إنهاء", "End")}</button>`);
    paint();
    bar.onclick = async e => { const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "qr") showQR(d);
      if (a.dataset.a === "sims") simPick();
      if (a.dataset.a === "hands") { if (panel) { panel.remove(); panel = null; } else handsPanel(); }
      if (a.dataset.a === "more") { try { await ref.update({until: firebase.firestore.Timestamp.fromMillis(ms(d.until) + 30 * 60e3)}); } catch (x) { alert(x.code || x); } }
      if (a.dataset.a === "end" && confirm(ar() ? "إنهاء الجلسة المباشرة لكل الحاضرين؟" : "End the live session for everyone?")) await end(h.id); };
    hostOff.push(ref.collection("joined").onSnapshot(q => { n = q.size; const before = hands.length;
      hands = q.docs.map(x => ({id: x.id, ...x.data()})).filter(x => x.hand).sort((a, b) => ms(a.qt) - ms(b.qt)); paint();
      if (panel || hands.length > before) handsPanel(); if (hands.length > before) try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} }, () => {}));
    hostOff.push(ref.onSnapshot(s => { const x = s.data(); if (!x || x.state !== "live") { ss.set(KH, null); hostOff.forEach(f => f()); dropBar(); } else { d = x; } }, () => {}));
    // send the page, place and simulator state once it settles (0.7 s without change), at most every 2 s
    const now = ref.collection("s").doc("now"); let last = "", pend = null, changedAt = 0, pendSince = 0, sentAt = 0;
    const state = () => { const H = document.documentElement, max = Math.max(1, H.scrollHeight - innerHeight);
      // ok: the simulator is open on the host's own page (the gate in assets/account.js), so the students invited may use it now
      const o = {p: here(), ok: H.classList.contains("mhk-locked") ? 0 : 1, pn: window.mhkPanel || "", y: Math.round(Math.min(1, scrollY / max) * 100) / 100};
      try { const c = window.XLAB && XLAB.cur; if (c && c.E) o.x = {e: c.E.id, s: JSON.stringify(c.S)}; } catch (e) {}
      try { if (!o.x && window.LIVESYNC) o.g = JSON.stringify(LIVESYNC.get()); } catch (e) {}   // the other labs (assets/flab.js, dlab.js)
      try { if (!o.x && !o.g) { const f = formGet(); if (f) o.f = f; if (window.LIVEMODE) o.m = JSON.stringify(LIVEMODE.get()); } } catch (e) {}   // LIVEMODE: a simple simulator's mode buttons
      return o; };
    const loop = setInterval(() => {
      const o = state(), k = JSON.stringify(o);
      if (k !== last && (!pend || JSON.stringify(pend) !== k)) { if (!pend) pendSince = Date.now(); pend = o; changedAt = Date.now(); }
      // settled for 0.7 s, or still changing after 3 s (a running simulator): send, never more than once in 2 s
      if (pend && (Date.now() - changedAt >= 700 || Date.now() - pendSince >= 3000) && Date.now() - sentAt >= 2000) {
        const send = pend; pend = null; sentAt = Date.now(); last = JSON.stringify(send);
        if (send.x && send.x.s.length > 600000) delete send.x; if (send.g && send.g.length > 600000) delete send.g;
        now.set({...send, t: firebase.firestore.FieldValue.serverTimestamp()}).catch(() => {});
      }
    }, 350);
    hostOff.push(() => clearInterval(loop));
  }
  async function end(id) {
    try { await DB.collection("live").doc(id).update({state: "ended", ended: firebase.firestore.FieldValue.serverTimestamp()}); } catch (e) { alert(e.code || e); return; }
    ss.set(KH, null); hostOff.forEach(f => f()); hostOff = []; dropBar();
  }
  async function showQR(d) {
    const url = `${location.origin}/exam/live.html?c=${d.code}`;
    const box = document.createElement("div"); box.className = "mhl-qr";
    box.innerHTML = `<button type="button">✖ ${bi("إغلاق", "Close")}</button><b>${esc(d.title)}</b><div id="mhl-q"></div>
      <div>${bi("امسح الباركود أو افتح", "Scan, or open")} <b dir="ltr">${esc(location.host)}/exam/live.html</b> ${bi("واكتب الرمز", "and type the code")}</div><div class="c">${esc(d.code)}</div>`;
    document.body.appendChild(box); box.querySelector("button").onclick = () => box.remove();
    if (!window.QRCode) await new Promise(r => { const s = document.createElement("script"); s.src = "/exam/lib/qrcode.min.js"; s.onload = r; s.onerror = r; document.head.appendChild(s); });
    try { new QRCode(box.querySelector("#mhl-q"), {text: url, width: 512, height: 512, correctLevel: QRCode.CorrectLevel.M}); } catch (e) { box.querySelector("#mhl-q").textContent = url; }
  }

  /* ---------- the follower ---------- */
  let folOff = [], userScroll = 0;
  addEventListener("wheel", () => userScroll = Date.now(), {passive: true}); addEventListener("touchmove", () => userScroll = Date.now(), {passive: true});
  async function startFollow(j) {
    folOff.forEach(f => f()); folOff = [];
    const ref = DB.collection("live").doc(j.id);
    const paint = () => putBar(`<b class="dot"></b><span class="t" title="${esc(j.title)}">${bi("مباشر:", "Live:")} ${esc(j.title)} · ${esc(j.hostName)}</span>
      ${j.meet ? `<a class="meet" href="${esc(j.meet)}" target="_blank" rel="noopener">🎧 ${bi("الصوت والشاشة", "Voice & screen")}</a>` : ""}
      <button type="button" data-a="h"${j.hand ? ' class="go"' : ""}>✋ ${j.hand ? bi("أنزل اليد", "Lower hand") : bi("رفع اليد", "Raise hand")}</button>
      <button type="button" data-a="f">${j.follow ? "⏸ " + bi("إيقاف المتابعة", "Stop following") : "▶ " + bi("متابعة الأستاذ", "Follow the host")}</button>
      <button type="button" data-a="x">✖ ${bi("مغادرة", "Leave")}</button>`);
    paint();
    bar.onclick = e => { const a = e.target.closest("[data-a],[data-q]"); if (!a) return;
      if (a.dataset.a === "f") { j.follow = !j.follow; ss.set(KJ, j); paint(); if (j.follow && lastSt) apply(lastSt); }
      if (a.dataset.a === "x") leave();
      const send = (up, q) => ref.collection("joined").doc(EU.uid).update(up ? {hand: true, q: String(q || "").slice(0, 200), qt: firebase.firestore.FieldValue.serverTimestamp()} : {hand: false}).then(() => { j.hand = up; ss.set(KJ, j); paint(); }).catch(x => alert(x.code || x));
      /* raising a hand: one press on the usual reasons, or a question written by hand */
      if (a.dataset.a === "h") { if (j.hand) { send(false); return; } const old = bar.querySelector(".mhl-hq"); if (old) { old.remove(); return; }
        const box = document.createElement("div"); box.className = "mhl-hq"; box.setAttribute("role", "menu");
        box.innerHTML = HQ.map(([k, x, y]) => `<button type="button" data-q="${k}">${bi(x, y)}</button>`).join("") + `<button type="button" data-q="w">✍️ ${bi("سؤال أكتبه", "A question I write")}</button>`;
        bar.appendChild(box); box.querySelector("button").focus(); return; }
      if (a.dataset.q) { const k = a.dataset.q, h = HQ.find(x => x[0] === k); let q = h ? h[1] : (prompt(ar() ? "سؤالك للأستاذ:" : "Your question:") || "").trim(); bar.querySelector(".mhl-hq")?.remove(); if (!h && !q) return; send(true, q); } };
    // the host lowers my hand once answered
    let lastA; folOff.push(ref.collection("joined").doc(EU.uid).onSnapshot(s => { const x = s.data(); const newA = x && x.a !== lastA && lastA !== undefined; if (x) lastA = x.a || "";
      if (x && !x.hand && j.hand) { j.hand = false; ss.set(KJ, j); paint(); }
      const t = newA ? String(x.a || "").split(" | ")[ar() ? 0 : 1] || "" : ""; if (t) { const n = document.createElement("div"); n.className = "mhl-ans"; n.setAttribute("role", "status"); n.textContent = (ar() ? "الأستاذ: " : "Host: ") + t; bar.appendChild(n); setTimeout(() => n.remove(), 9000); } }, () => {}));
    let lastSt = null, tries = 0;
    const apply = st => {
      if (!j.follow || !st || inExam()) return;
      if (st.p && st.p !== here()) {   // another page: go there; the same simulator page with other parameters: the state below is enough
        const to = new URL(st.p, location.origin);
        if (to.pathname !== location.pathname || (!st.x && !st.g && !window.XLAB && !window.LIVESYNC)) { if (Date.now() - (+sessionStorage.getItem("mhk-live-go") || 0) > 1500) { sessionStorage.setItem("mhk-live-go", Date.now()); location.assign(st.p); } return; }
      }
      if (Date.now() - userScroll > 5000 && typeof st.y === "number") { const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
        if (Math.abs(scrollY / max - st.y) > 0.02) scrollTo({top: st.y * max, behavior: "smooth"}); }
      if (st.g) { if (!window.LIVESYNC) { if (tries++ < 30) setTimeout(() => apply(lastSt), 500); return; }
        try { const now = JSON.stringify(LIVESYNC.get()); if (now !== st.g) LIVESYNC.set(JSON.parse(st.g)); } catch (e) {} }
      if (st.m && window.LIVEMODE) try { if (JSON.stringify(LIVEMODE.get()) !== st.m) LIVEMODE.set(JSON.parse(st.m)); } catch (e) {}
      if (st.f) try { formSet(st.f); } catch (e) {}
      if (st.x) { const c = window.XLAB && XLAB.cur;
        if (!c) { if (tries++ < 30) setTimeout(() => apply(lastSt), 500); return; }
        try { if (!c.E || c.E.id !== st.x.e) { c.selectExp(st.x.e); const sel = document.getElementById("xexp"); if (sel) sel.value = st.x.e; } if (JSON.stringify(c.S) !== st.x.s) { const S2 = c.S; xMerge(S2, JSON.parse(st.x.s)); c.S = S2; } } catch (e) {} }
    };
    folOff.push(ref.collection("s").doc("now").onSnapshot(s => { lastSt = s.data() || null; apply(lastSt); }, () => {}));
    folOff.push(ref.onSnapshot(s => { const d = s.data();
      if (!d || d.state !== "live" || ms(d.until) < Date.now()) { folOff.forEach(f => f()); folOff = []; ss.set(KJ, null);
        putBar(`<b class="dot" style="animation:none;background:#888"></b>${bi("انتهت الجلسة المباشرة.", "The live session has ended.")} <button type="button" data-a="ok">✓</button>`);
        bar.onclick = () => dropBar(); } }, () => {}));
  }
  function leave() { folOff.forEach(f => f()); folOff = []; ss.set(KJ, null); dropBar(); }

  async function join(id, d, meetWin) {
    if (!d) { const s = await DB.collection("live").doc(id).get(); d = s.data(); }
    if (!d || d.state !== "live" || ms(d.until) < Date.now()) throw new Error(ar() ? "الجلسة غير متاحة أو انتهت." : "The session is not available or has ended.");
    try { await DB.collection("live").doc(id).collection("joined").doc(EU.uid).set({name: meName().slice(0, 80), email: low(EU.email), at: firebase.firestore.FieldValue.serverTimestamp()}); }
    catch (e) { if (e && e.code !== "permission-denied") throw e; }   // already joined: the record stays as first written
    const j = {id, code: d.code, title: d.title, hostName: d.hostName || d.host, meet: MEET_OK.test(d.meet || "") ? d.meet : "", follow: true};
    ss.set(KJ, j); ss.set(KX, null);
    document.querySelectorAll(".mhl-iv").forEach(x => x.remove());
    if (j.meet && !meetWin) window.open(j.meet, "_blank", "noopener");
    let st = null; try { st = (await DB.collection("live").doc(id).collection("s").doc("now").get()).data(); } catch (e) {}
    const to = st && st.p ? st.p : d.page;
    if (to && new URL(to, location.origin).pathname !== location.pathname) location.assign(to); else startFollow(j);
    return j;
  }
  async function byCode(code) {
    const q = await open(await me()).where("code", "==", String(code).trim()).limit(1).get();
    if (q.empty) throw new Error(ar() ? "لا توجد جلسة مباشرة بهذا الرمز الآن." : "No live session with this code now.");
    return {id: q.docs[0].id, d: q.docs[0].data()};
  }

  /* ---------- a simulator that is not free, during the lecture ----------
     The simulator a teacher has open in a lecture opens to the verified students invited to it, free, while the lecture lasts and the teacher
     stays on it. A part of a page with its own access ("vlab/machines:nv7012") needs the teacher to have that part open. Asked by assets/account.js (simAccess). → {ends: cb} or null. A lecture hosted by a student (req) opens nothing. */
  async function pass(path, key = "") { const j = ss.get(KJ); if (!j || !j.id) return null; const r = await ready(); if (!r) return null; DB = r.a.firestore(); EU = r.u;
    const m = await me().catch(() => null), ref = DB.collection("live").doc(j.id); if (!m || !m.stu) return null;
    const mine = d => !!d && d.state === "live" && ms(d.until) > Date.now() && !d.req && (d.kind === "all" || (d.kind === "dept" && !!d.did && d.did === m.did) || (d.kind === "cls" && (d.cls || []).some(c => m.cls.includes(c)) && invited(d, EU.uid)));
    const on = s => { try { return !!s && s.ok === 1 && (!key.includes(":") || s.pn === key) && new URL(s.p, location.origin).pathname.replace(/index\.html$/, "") === path.replace(/index\.html$/, ""); } catch (e) { return false; } };
    let d = null, s = null, over = null, gone = 0; const watch = f => { const a = ref.onSnapshot(x => { d = x.data() || null; f(); }, () => { d = null; f(); }), b = ref.collection("s").doc("now").onSnapshot(x => { s = x.data() || null; f(); }, () => { s = null; f(); }), t = setInterval(f, 5000); return () => { a(); b(); clearInterval(t); }; };
    // the teacher's page may still be opening: wait for it up to 20 s
    const good = await new Promise(res => { let off = null, end = v => { clearTimeout(t); setTimeout(() => off && off()); res(v); }; const t = setTimeout(() => end(false), 20000); off = watch(() => { if (d && !mine(d)) end(false); else if (mine(d) && on(s)) end(true); }); });
    if (!good) return null; const stop = watch(() => { if (!over) return; if (mine(d) && on(s)) { gone = 0; return; } gone = gone || Date.now(); if ((d && !mine(d)) || Date.now() - gone > 30000) { const f = over; over = null; stop(); f(); } });   // ended: at once; the teacher elsewhere or the line cut: after 30 s
    return {ends: f => { over = f; }}; }

  /* ---------- invitations ---------- */
  let invOff = null;
  function invites(m) {
    if (invOff) invOff();
    invOff = open(m).limit(20).onSnapshot(q => {
      document.querySelectorAll(".mhl-iv").forEach(x => x.remove());
      if (ss.get(KJ) || ss.get(KH) || inExam() || /\/exam\/live\.html$/.test(location.pathname)) return;
      const hide = ss.get(KX) || [];
      const d = q.docs.map(x => ({id: x.id, ...x.data()})).filter(x => meantFor(x, m) && !hide.includes(x.id)).sort((a, b) => ms(b.at) - ms(a.at))[0];
      if (!d) return;
      const box = document.createElement("div"); box.className = "mhl-inv mhl-iv"; box.setAttribute("role", "alert");
      box.innerHTML = `<h4>🔴 ${bi("جلسة مباشرة الآن", "Live now")}</h4><div><b>${esc(d.title)}</b></div><div style="opacity:.8">${esc(d.hostName || d.host)}</div>
        <div class="row"><button type="button" class="go">${bi("انضم الآن", "Join now")}</button><button type="button" class="no">${bi("لاحقاً", "Later")}</button></div>`;
      stack().appendChild(box);
      box.querySelector(".no").onclick = () => { ss.set(KX, hide.concat(d.id)); box.remove(); };
      box.querySelector(".go").onclick = () => { const w = MEET_OK.test(d.meet || "") ? window.open(d.meet, "_blank", "noopener") : null;
        join(d.id, d, true).catch(e => alert(e.message || e)); box.remove(); void w; };
    }, () => {});
  }

  /* ---------- a representative's requests: the teacher hears of new ones, the representative of the answer ---------- */
  function notice(key, html, href) {
    if (/\/exam\/live\.html$/.test(location.pathname)) return;
    let seen = []; try { seen = JSON.parse(localStorage.getItem("mhk-live-seen") || "[]"); } catch (e) {}
    if (seen.includes(key) || document.querySelector(`.mhl-inv[data-k="${key}"]`)) return;
    const box = document.createElement("div"); box.className = "mhl-inv"; box.dataset.k = key; box.setAttribute("role", "status");
    box.innerHTML = html + `<div class="row"><button type="button" class="go">${bi("عرض", "Open")}</button><button type="button" class="no">${bi("إخفاء", "Hide")}</button></div>`;
    stack().appendChild(box);
    const done = () => { try { localStorage.setItem("mhk-live-seen", JSON.stringify(seen.concat(key).slice(-200))); } catch (e) {} box.remove(); };
    box.querySelector(".no").onclick = done; box.querySelector(".go").onclick = () => { done(); location.assign(href); };
  }
  function requests(m) {
    if (m.tch || m.own) DB.collection("liveReq").where("teacher", "==", m.em).where("status", "==", "pending").limit(20).onSnapshot(q => q.docs.forEach(d => { const r = d.data();
      notice("rq:" + d.id, `<h4>📥 ${bi("طلب محاضرة أونلاين", "Online lecture request")}</h4><div><b>${esc(r.title)}</b></div><div style="opacity:.8">${esc(r.byName)} · ${bi("ممثل الشعبة", "Section representative")} · ${esc(r.clsName)}</div>
        <div style="opacity:.8">${r.kind === "propose" ? bi("يطلب موافقتك ليقدّمها بنفسه", "Asks your approval to host it himself") : bi("يطلب أن تقدّمها أنت", "Asks you to give it")}</div>`, "/exam/live.html#req"); }), () => {});
    if ((m.reps || []).length) DB.collection("liveReq").where("by", "==", m.em).limit(30).onSnapshot(q => q.docs.forEach(d => { const r = d.data(); if (!/^(approved|refused)$/.test(r.status)) return;
      notice("ra:" + d.id + ":" + r.status, `<h4>${r.status === "approved" ? "✅ " + bi("وافق الأستاذ على طلبك", "The teacher approved your request") : "❌ " + bi("اعتذر الأستاذ عن طلبك", "The teacher declined your request")}</h4><div><b>${esc(r.title)}</b></div>${r.reply ? `<div style="opacity:.8">${esc(String(r.reply).split(" | ").length === 2 ? String(r.reply).split(" | ")[ar() ? 0 : 1] : r.reply)}</div>` : ""}`, "/exam/live.html#req"); }), () => {});
  }

  /* ---------- the 🔴 button on lab pages (hosts only) ---------- */
  function labButton() {
    if (!/^\/vlab\/[^/]+\/?/.test(location.pathname) || document.querySelector(".mhl-start")) return;
    const fs = document.querySelector(".mhk-fsb") || document.querySelector("#xauto");
    if (!fs || !fs.parentNode) return;
    const b = document.createElement("a"); b.className = "tbtn mhl-start"; b.style.cssText = "background:#e5372c;color:#fff;border-color:#e5372c";
    const t = (document.querySelector("h1") || {}).textContent || document.title;
    b.href = `/exam/live.html?start=1&page=${encodeURIComponent(here())}&title=${encodeURIComponent(t.trim().slice(0, 100))}`;
    b.innerHTML = `🔴 ${bi("جلسة مباشرة", "Live session")}`;
    fs.parentNode.insertBefore(b, fs);
  }

  async function boot() {
    if (inExam()) return;
    const r = await ready(); if (!r) return;
    DB = r.a.firestore(); EU = r.u;
    const h = ss.get(KH), j = ss.get(KJ);
    if (h) startHost(h); else if (j) startFollow(j);
    const m = await me().catch(() => null); if (!m) return;
    if (mayHost(m)) labButton();
    if (!h) invites(m);
    requests(m);
  }
  window.MHKLive = {
    join: (id, d) => join(id, d), byCode, invited, pass, didOf, end, leave, me: () => me(), open, mayHost,
    host: id => { ss.set(KJ, null); ss.set(KH, {id}); return startHost({id}); },
    get db() { return DB; }, get user() { return EU; }, ready: () => ready().then(r => { if (r) { DB = r.a.firestore(); EU = r.u; } return r; })
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
