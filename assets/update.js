/* The portal's updates, the same for every role (loaded by assets/sitenav.js; not on the exam paper or its simulator).
   What the developer asked for on 30 Dec 2026:
   - a red «!» stays in the header from the moment a newer version is out, and a notice comes back every half hour, stronger each hour;
   - three hours after the first version the device missed was published, whether the person was connected or not, the page closes for the
     update; so it does when more than two published versions were missed (those within one hour count as one);
   - a device that comes back to the network later than that is updated at once;
   - with the person's permission (asked once, changed in «حول التطبيق») the update installs by itself on Wi-Fi.
   Never taken from anyone: an exam in progress. Held for a while: unsaved writing (ten minutes to save), an open attendance register or live lecture.
   assets/version.json carries `log`: every published version and its time, written by scripts/build_pages.py. */
(() => {
"use strict";
const MIN = 60e3, HALF = 30 * MIN, LIMIT = 180 * MIN, HOLD = 360 * MIN, SAVE = 10 * MIN;
const when = v => Number.isFinite(v.t) ? v.t : Date.parse(String(v.date || "").replace(" ", "T") + ":00+03:00");
// versions published within one hour are counted as one: several batches in an evening must not close everybody's page each half hour
const steps = T => { let n = 0, at = -Infinity; for (const t of T) if (t - at >= 60 * MIN) { n++; at = t; } return n; };
// how late a device on version `run` is, at the time `now` of the server
function plan(last, run, now) {
  if (!last || !run || !(last.n > run)) return null;
  const L = (Array.isArray(last.log) ? last.log : []).filter(x => x && x.n > run && Number.isFinite(x.t)), t = L.length ? Math.min(...L.map(x => x.t)) : when(last), age = Math.max(0, now - (Number.isFinite(t) ? t : now)), missed = Math.max(1, steps(L.map(x => x.t).sort((a, b) => a - b)));
  return {n: last.n, missed, age, left: Math.max(0, LIMIT - age), slot: Math.floor(age / HALF), level: age < 60 * MIN ? 1 : age < 120 * MIN ? 2 : 3, must: age >= LIMIT || (missed > 2 && age >= HALF)};
}
if (typeof module !== "undefined" && module.exports) { module.exports = {plan}; return; }
if (window.MHKAppUpdate || window.top !== window.self || !("serviceWorker" in navigator)) return;   // inside a frame the page around it decides

const sw = navigator.serviceWorker, path = location.pathname, en = () => document.documentElement.dataset.lang === "en", tx = (a, e) => en() ? e : a, $ = id => document.getElementById(id);
const get = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const running = () => new Promise(ok => { const c = sw.controller; if (!c) return ok(0); const t = setTimeout(() => { sw.removeEventListener("message", f); ok(0); }, 2500), f = e => { if (e.data && e.data.ver) { clearTimeout(t); sw.removeEventListener("message", f); ok(e.data.ver.n || 0); } }; sw.addEventListener("message", f); c.postMessage("ver"); });

/* ---------- what must not be interrupted ---------- */
let dirty = false, seen = Date.now(), fresh = Date.now();   // fresh: the page was just opened, or the network just came back
["input", "change"].forEach(k => document.addEventListener(k, e => { if (e.isTrusted && e.target.matches && e.target.matches("input:not([type=search]),textarea,select,[contenteditable=true]") && !e.target.closest(".mhk-up,#mhk-ab")) dirty = true; }, true));
["pointerdown", "keydown", "scroll", "touchstart"].forEach(k => addEventListener(k, () => seen = Date.now(), {passive: true, capture: true}));
const exam = () => /^\/exam\/(index\.html|sim\.html)?$/.test(path) || (/^\/exam\/teacher\.html$/.test(path) && /^#(s|off)=/.test(location.hash)) || !!document.querySelector('iframe[src*="/exam/teacher"],iframe[src*="/exam/sim"]');
const register = () => /^\/exam\/(attendance|live)\.html$/.test(path);
const playing = () => [...document.querySelectorAll("video,audio")].some(m => !m.paused && !m.ended);
const writing = () => dirty || !!(window.MHKUnsaved && window.MHKUnsaved()) || !!document.querySelector("textarea:focus,[contenteditable=true]:focus,input:not([type=search]):focus");
const busy = () => exam() || register() || writing() || playing();
const manualAllowed = () => !exam() && (!writing() || confirm(tx("لديك كتابة لم تُحفظ. احفظ عملك أولاً، أو تابع التحديث وتُترك الكتابة. هل تتابع؟", "You have unsaved writing. Save it first, or continue and leave it. Continue?")));
// Wi-Fi where the device tells the kind of network (Android); any network but a data-saving one where it does not (iPhone, computers)
const wifi = () => { const c = navigator.connection; if (!navigator.onLine || (c && c.saveData)) return false; return !c || !c.type || c.type === "unknown" ? true : /^(wifi|ethernet)$/.test(c.type); };

/* ---------- the red mark, the notice, the closing screen ---------- */
let last = null, base = 0, skew = 0, P = null, shown = -1, going = false, lockAt = 0, failed = 0;
const css = () => { if ($("mhk-up-css")) return; const s = document.createElement("style"); s.id = "mhk-up-css"; s.textContent = `
.mhk-up-m{font:800 19px/1 system-ui,sans-serif;width:36px;height:36px;min-height:0;padding:0;border-radius:50%;cursor:pointer;flex:none;display:inline-flex;align-items:center;justify-content:center}#mhk-update-indicator{border:2px solid #fff!important;background:#c62828!important;color:#fff!important}
.mhk-up{font-family:"IBM Plex Sans Arabic","IBM Plex Sans",system-ui,sans-serif;font-size:16px;line-height:1.65}.mhk-up button{font:inherit;font-weight:700;border-radius:11px;min-height:46px;padding:0 18px;cursor:pointer;border:1.5px solid transparent}
#mhk-update-bar{position:fixed;inset-inline:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:2147479000;max-width:600px;margin:auto;padding:16px 18px;border-radius:16px;background:#fff;color:#10202a;border:2px solid var(--u);box-shadow:0 14px 44px #0006}
#mhk-update-bar h2{font-size:17.5px;line-height:1.5;margin:0 0 4px;padding:0;border:0;color:var(--u);display:flex;gap:10px;align-items:center}#mhk-update-bar h2 i{font:800 18px/28px system-ui;width:28px;height:28px;border-radius:50%;background:var(--u);color:#fff;text-align:center;flex:none}
#mhk-update-bar p{margin:0 0 12px}.mhk-up .r{display:flex;gap:10px;flex-wrap:wrap}.mhk-up .y{background:#a8480f;color:#fff}.mhk-up .n{background:transparent;color:#10202a;border-color:#9fb0b8}
#mhk-up-lock{position:fixed;inset:0;z-index:2147483600;background:#08222e;color:#fff;display:grid;place-items:center;padding:24px;text-align:center}#mhk-up-lock>div{max-width:460px}#mhk-up-lock h2{font-size:25px;line-height:1.45;margin:0 0 8px;color:#fff;border:0;padding:0}#mhk-up-lock p{margin:0 0 20px;color:#d5e4ea}#mhk-up-lock .y{background:#e48a52;color:#10202a;font-size:18px;min-height:54px;padding:0 30px}
#mhk-up-lock b.c{display:block;font:800 52px/1.2 system-ui;font-variant-numeric:tabular-nums}
html[data-theme=dark] #mhk-update-bar{background:#14303d;color:#e8f0f3;--u:var(--ud)!important}html[data-theme=dark] #mhk-update-bar h2 i{color:#10202a}html[data-theme=dark] #mhk-update-bar .n{color:#e8f0f3;border-color:#53707d}
@media(prefers-reduced-motion:no-preference){.mhk-up-m{animation:mhkup 2s infinite}@keyframes mhkup{0%{box-shadow:0 0 0 0 #ff6b6bb0}70%,100%{box-shadow:0 0 0 10px #ff6b6b00}}}@media print{.mhk-up,.mhk-up-m{display:none!important}}`; document.head.append(s); };
function mark() {
  css(); let m = $("mhk-update-indicator"); const host = $("acc") || $("acct") || document.querySelector("header.top .acts,[data-aboutmenu]"); if (!host) return;
  if (!m) { m = document.createElement("button"); m.type = "button"; m.id = "mhk-update-indicator"; m.className = "mhk-up-m"; m.textContent = "!"; m.onclick = e => { e.preventDefault(); e.stopPropagation(); bar(true); }; }
  m.title = tx("نسختك غير محدّثة. اضغط للتحديث", "Your version is out of date. Press to update"); m.setAttribute("aria-label", m.title);
  if (!m.isConnected) host.before(m); if (navigator.setAppBadge) navigator.setAppBadge(1).catch(() => {});
}
const span = ms => { const m = Math.max(1, Math.round(ms / MIN)), h = Math.floor(m / 60), r = m % 60, H = h === 1 ? "ساعة" : h === 2 ? "ساعتين" : h ? h + " ساعات" : ""; return en() ? [h && `${h} h`, r && `${r} min`].filter(Boolean).join(" ") : [H, r && (r === 1 ? "دقيقة" : r === 2 ? "دقيقتين" : `${r} ${r < 11 ? "دقائق" : "دقيقة"}`)].filter(Boolean).join(" و"); };
function text() {
  if (failed) return [tx("تعذّر إكمال التحديث", "The update did not finish"), tx("نعيد المحاولة خلال دقائق. يمكنك المتابعة الآن.", "We will try again in some minutes. You can carry on.")];
  if (P.must && lockAt) return [tx("احفظ عملك الآن", "Save your work now"), tx(`انتهت مهلة التحديث. تُغلق هذه الصفحة للتحديث خلال ${span(lockAt - Date.now())}.`, `The time to update is over. This page closes for the update in ${span(lockAt - Date.now())}.`)];
  if (P.must) return [tx("التحديث الإجباري بانتظار انتهائك", "The required update is waiting for you"), tx("تُحدَّث البوابة فور إغلاق السجل أو الجلسة المفتوحة.", "The portal updates as soon as the open register or session is closed.")];
  return [P.missed > 1 ? tx(`فاتتك ${P.missed === 2 ? "نسختان" : P.missed + " نسخ"} من البوابة`, `You missed ${P.missed} versions`) : tx("يوجد تحديث جديد ولم تُحدِّث بعد", "A new version is out and you have not updated"),
    P.missed > 2 ? tx("سيُغلق التطبيق للتحديث قريباً لأنك متأخر بأكثر من نسختين.", "The app will close for the update soon: you are more than two versions behind.") : tx(`صدر قبل ${span(P.age)}. يصبح التحديث إجبارياً بعد ${span(P.left)}.`, `It came out ${span(P.age)} ago. It becomes required in ${span(P.left)}.`)];
}
function bar(force) {
  if (!P || exam() || $("mhk-up-lock")) return; css(); let d = $("mhk-update-bar"); const ask = get("mhk-autoupd"), final = P.must && !failed;
  if (!d) { if (!force && !final && shown >= P.slot) return; d = document.createElement("section"); d.id = "mhk-update-bar"; d.className = "mhk-up"; d.setAttribute("role", "status"); d.innerHTML = `<h2><i aria-hidden="true">!</i><span></span></h2><p></p><div class="r"><button type="button" class="y"></button><button type="button" class="n"></button></div>`; document.documentElement.append(d);
    d.querySelector(".y").onclick = () => { if (manualAllowed()) { failed = 0; set("mhk-upd-try", null); go(); } }; d.querySelector(".n").onclick = () => { shown = P ? P.slot : 0; set("mhk-upd-seen", {n: base, s: shown}); d.remove(); }; }
  const k = failed ? 1 : final ? 3 : P.level, [h, p] = text(); d.style.setProperty("--u", ["", "#8a5a00", "#b3441a", "#c62828"][k]); d.style.setProperty("--ud", ["", "#ffd166", "#ffab7a", "#ff9d94"][k]);
  const w = (e, t) => { if (e.textContent !== t) e.textContent = t; }; w(d.querySelector("h2 span"), h); w(d.querySelector("p"), p); w(d.querySelector(".y"), tx("تحديث الآن", "Update now")); w(d.querySelector(".n"), tx("ذكّرني بعد نصف ساعة", "Remind me in half an hour")); d.querySelector(".n").hidden = final;
}
// on a phone or computer that allowed notifications, also when the portal is behind another window
async function notify() { try { if (document.hidden && window.Notification && Notification.permission === "granted") { const r = await sw.getRegistration(), [h, p] = text(); if (r) await r.showNotification(h, {body: p, tag: "mhk-update", renotify: true, icon: "/icons/icon-192.png", data: {url: "/"}}); } } catch (e) {} }

const screen = (h, p, count) => { css(); let d = $("mhk-up-lock"); if (!d) { const b = $("mhk-update-bar"); if (b) b.remove(); d = document.createElement("div"); d.id = "mhk-up-lock"; d.className = "mhk-up"; d.setAttribute("role", "alertdialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "mhk-up-h"); d.innerHTML = `<div><h2 id="mhk-up-h"></h2><p></p><b class="c"></b><button type="button" class="y"></button></div>`; document.documentElement.append(d); d.querySelector(".y").onclick = go; }
  d.querySelector("h2").textContent = h; d.querySelector("p").textContent = p; d.querySelector(".c").textContent = count || ""; const y = d.querySelector(".y"); y.textContent = tx("تحديث الآن", "Update now"); y.hidden = !count; if (count && document.activeElement !== y) y.focus(); };
function lock() { if ($("mhk-up-lock") || going) return; let s = 60; const step = () => { if (going) return clearInterval(t); if (!navigator.onLine) { clearInterval(t); const d = $("mhk-up-lock"); if (d) d.remove(); return; } if (s <= 0) { clearInterval(t); return go(); }
    screen(tx("يجب تحديث البوابة للمتابعة", "Update the portal to continue"), P.missed > 2 ? tx("أنت متأخر بأكثر من نسختين.", "You are more than two versions behind.") : tx("مرّت أكثر من 3 ساعات على صدور النسخة الجديدة.", "More than 3 hours have passed since the new version came out."), s--); }; const t = setInterval(step, 1000); step(); }

/* ---------- updating ---------- */
async function go() {
  if (going || exam() || !navigator.onLine) return; const T = get("mhk-upd-try"), n = last ? last.n : 0, c = T && T.n === n ? T.c : 0;
  if (c >= 2 && Date.now() - T.at < 10 * MIN) { failed = 1; const d = $("mhk-up-lock"); if (d) d.remove(); return bar(true); }   // the new files have not reached this network yet: never a loop of reloads
  going = true; failed = 0; set("mhk-upd-try", {n, c: c >= 2 ? 1 : c + 1, at: Date.now()}); screen(tx("جارٍ التحديث", "Updating"), tx("تعود الصفحة بعد لحظات، ولا يُنزَّل إلا ما تغيّر.", "The page is back in a moment; only what changed is downloaded."), "");
  try { const r = await sw.getRegistration(); if (r) await Promise.race([r.update(), new Promise(k => setTimeout(k, 8000))]); for (let i = 0; i < 12 && n && await running() < n; i++) await new Promise(k => setTimeout(k, 2000)); } catch (e) {}
  if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); location.reload();
}
function tick() {
  P = plan(last, base, Date.now() + skew); if (!P || going) return; if (exam()) { ["mhk-update-bar", "mhk-update-indicator"].forEach(i => { const e = $(i); if (e) e.remove(); }); return; }
  mark(); if (failed) { const T = get("mhk-upd-try"); if (T && Date.now() - T.at < 10 * MIN) return bar(); failed = 0; }
  const auto = (get("mhk-autoupd") || {}).v === 1, now = Date.now();
  if (P.must && navigator.onLine) {
    if (register() && P.age < HOLD) { lockAt = 0; return bar(); }
    if (!writing() && !playing() && now - fresh < 90e3) return go();                 // just opened, or just back on the network: at once
    if ((writing() || playing()) && !lockAt) lockAt = now + SAVE;
    if (lockAt && now < lockAt && (writing() || playing())) return bar();
    return lock();
  }
  if (auto && wifi() && !busy() && (document.hidden || now - seen > MIN || now - fresh < 60e3)) return go();   // allowed: when nobody is using the page
  if ($("mhk-update-bar")) return bar(); if (P.slot > shown) { bar(); notify(); }
}
let checking = false;
async function check() {
  if (checking || !navigator.onLine) return; checking = true;
  try {
    const r = await sw.getRegistration(); if (!r) { await sw.register("/sw.js"); return; }
    const x = await fetch("/assets/version.json", {cache: "no-store"}), v = x.ok ? await x.json() : null, d = Date.parse(x.headers.get("date") || ""); if (Number.isFinite(d)) skew = Math.abs(d - Date.now()) > MIN ? d - Date.now() : 0;
    if (v && Number.isSafeInteger(v.n)) last = v;
    if (!base) { base = await running(); const s = get("mhk-upd-seen"), T = get("mhk-upd-try"); shown = s && s.n === base ? s.s : -1; if (T && base >= T.n) { set("mhk-upd-try", null); done(); } }
    tick(); if (!going) r.update().catch(() => {});
  } catch (e) {} finally { checking = false; }
}
function done() { css(); const d = document.createElement("section"); d.id = "mhk-update-bar"; d.className = "mhk-up"; d.setAttribute("role", "status"); d.style.cssText = "--u:#166534;--ud:#7ddc9f"; d.innerHTML = `<h2 style="margin:0"><i aria-hidden="true">✓</i><span></span></h2>`; d.querySelector("span").textContent = tx(`تم التحديث إلى الإصدار ${base}`, `Updated to version ${base}`); document.documentElement.append(d); setTimeout(() => d.remove(), 6000); if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); }

/* ---------- the permission: asked once in the installed app, or when the first update appears; «ليس الآن» is asked again after a week ---------- */
async function background(on) { try { const r = await sw.ready; if (!r.periodicSync) return; if (!on) return void await r.periodicSync.unregister("mhk-update"); const s = await navigator.permissions.query({name: "periodic-background-sync"}); if (s.state === "granted") await r.periodicSync.register("mhk-update", {minInterval: 60 * MIN}); } catch (e) {} }
function allow(v) { set("mhk-autoupd", {v: v ? 1 : 0, at: Date.now()}); background(v); if (v) tick(); }
function ask() {
  const a = get("mhk-autoupd"); if ((a && (a.v || Date.now() - a.at < 7 * 864e5)) || busy() || $("mhk-update-bar") || $("mhk-up-lock") || $("mhk-up-ask") || !base) return; if (!P && !matchMedia("(display-mode:standalone)").matches && !navigator.standalone) return;
  if (document.querySelector(".mhk-ov,dialog[open]")) return void setTimeout(ask, 15e3);   // another window is open over the page: the question waits for it
  css(); const d = document.createElement("section"); d.id = "mhk-update-bar"; d.className = "mhk-up"; d.dataset.ask = "1"; d.setAttribute("role", "dialog"); d.style.cssText = "--u:#0b4f6c;--ud:#8fd0e8";
  d.innerHTML = `<h2><span></span></h2><p></p><div class="r"><button type="button" class="y"></button><button type="button" class="n"></button></div>`; d.querySelector("span").textContent = tx("السماح بالتحديث التلقائي عبر Wi-Fi؟", "Allow automatic updates on Wi-Fi?"); d.querySelector("p").textContent = tx("تُحدَّث البوابة وحدها عند صدور نسخة جديدة وأنت متصل بشبكة Wi-Fi، من دون مقاطعة عملك.", "The portal updates itself when a new version is out and you are on Wi-Fi, without interrupting your work.");
  const [y, n] = d.querySelectorAll("button"); y.textContent = tx("السماح", "Allow"); n.textContent = tx("ليس الآن", "Not now"); y.onclick = () => { d.remove(); allow(1); }; n.onclick = () => { d.remove(); allow(0); }; document.documentElement.append(d);
}

window.MHKAppUpdate = {protectedWork: busy, manualAllowed, now: go, allow, auto: () => (get("mhk-autoupd") || {}).v === 1};
sw.addEventListener("controllerchange", () => { if (base) check(); });
const start = () => { check(); setTimeout(ask, 7000); if (MHKAppUpdate.auto()) background(1); }; document.readyState === "complete" ? start() : addEventListener("load", start);
document.addEventListener("visibilitychange", () => { if (document.hidden) tick(); else check(); });
addEventListener("online", () => { fresh = Date.now(); check(); }); if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener("change", () => check());
addEventListener("offline", () => sw.ready.then(r => r.sync && MHKAppUpdate.auto() && r.sync.register("mhk-update")).catch(() => {}));
setInterval(check, MIN); setInterval(() => { if (P && (P.must || lockAt)) tick(); }, 10e3);
})();
