/* The simulator inside an exam (exam/sim.html, opened only by exam/student.js, or by exam/teacher.js to look at a wiring).
   It defines window.MHKXM before the lab script loads. The lab script then leaves out every aid: auto-wiring, the step by
   step mode, the wiring list, hints, "right cord" sounds and the theory column. The host page is window.parent.MHKSIM:
   {q, state, view, saved(json, localOnly), away()}. */
(() => {
const $ = id => document.getElementById(id), bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`;
let H = null; try { H = window.parent !== window ? (window.frameElement && window.frameElement.MHKSIM) || window.parent.MHKSIM : null; } catch (e) {}
if (!H || !H.q) {
  document.addEventListener("DOMContentLoaded", () => { ["fl", "dl", "xm-top"].forEach(k => $(k) && $(k).remove()); $("xm-none").hidden = false; });
  window.MHKXM = {off: 1, state: {}, q: {}}; return;
}
const q = H.q, st = H.state || null;
const XM = window.MHKXM = {
  q, view: !!H.view, state: st || {},
  // the lab hands over its state here after every change; a recorded reading also goes to the exam page at once
  track: () => track(),
  save() { track(); clearTimeout(XM.t); XM.t = setTimeout(() => XM.push(1), 400); },
  push(local) { clearTimeout(XM.t); if (!XM.view && XM.api && H.saved) H.saved(JSON.stringify(XM.api.answer()), !!local); },
  finish() { return XM.api ? JSON.stringify(XM.api.answer()) : null; },
  rows: () => (XM.api ? XM.api.rows() : 0),
  // a value typed on the supply's display: a box in the page, because a browser prompt would leave the full screen
  ask(label, val, cb) {
    const d = $("xm-ask"); d.innerHTML = `<form><label>${label}<input type="text" inputmode="decimal" dir="ltr" autocomplete="off" value="${val}"></label><button type="submit">${bi("تثبيت", "Set")}</button><button type="button" data-x>${bi("إلغاء", "Cancel")}</button></form>`;
    d.hidden = false; const i = d.querySelector("input"), close = () => { d.hidden = true; d.innerHTML = ""; }; i.focus(); i.select();
    d.querySelector("form").onsubmit = e => { e.preventDefault(); const v = i.value.replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660).replace(/[,\u066B]/g, "."); close(); if (v.trim() !== "" && isFinite(+v)) cb(+v); };
    d.querySelector("[data-x]").onclick = close; }
};
// ---------- cords: a step back, and removing one cord ----------
// every change of the cords keeps the state before it; changing a test-board chip starts afresh (the old cords belong to the old chip)
let hist = [], was = null, sig = "";
const ED = () => XM.api && XM.api.edit, btn = k => $("f" + k) || $("d" + k);
function track() { const e = ED(); if (!e) return; const now = JSON.stringify(e.cords), s = e.sig();
  if (was === null || s !== sig) hist = []; else if (now !== was) { hist.push(was); if (hist.length > 60) hist.shift(); }
  was = now; sig = s; sync(); }
function sync() { const e = ED(), b = btn("clear"); if (!e || !b || XM.view) return; const one = e.sel >= 0;
  btn("undo").disabled = !hist.length && !e.pick; if (b.dataset.sure && !one) return;
  delete b.dataset.sure; b.classList.toggle("one", one); b.innerHTML = one ? "✕ " + bi("إزالة السلك المحدد", "Remove selected cord") : "🗑️ " + bi("إزالة كل الأسلاك", "Remove all cords"); }
function undo() { const e = ED(); if (!e) return; if (e.pick) { e.set(e.cords); return sync(); }   // a cord with one end in the hand: drop it
  if (!hist.length || !e.off()) return; const h = hist.pop(); was = h; e.snd("unplug"); e.set(JSON.parse(h)); }
function dropOne() { const e = ED(); if (!e.off()) return; const k = e.sel; e.snd("unplug"); e.set(e.cords.filter((c, i) => i !== k)); }
document.addEventListener("pointerdown", () => setTimeout(sync, 0));
document.addEventListener("click", e => { if (e.target.closest("#fundo,#dundo")) undo(); });
// removing every cord asks for a second press on the same button instead of a browser dialog
window.confirm = () => true;
document.addEventListener("click", e => { const b = e.target.closest("#fclear,#dclear,#frst,#drst"); if (!b) return;
  if (/clear$/.test(b.id) && ED() && ED().sel >= 0) { e.preventDefault(); e.stopImmediatePropagation(); return dropOne(); }
  if (b.dataset.sure) return;
  e.preventDefault(); e.stopImmediatePropagation(); const h = b.innerHTML; b.dataset.sure = 1; b.innerHTML = "⚠️ " + bi("اضغط مرة ثانية للتأكيد", "Press again to confirm"); setTimeout(() => { if (b.dataset.sure) { delete b.dataset.sure; b.innerHTML = h; sync(); } }, 2500); }, true);
["contextmenu", "copy", "cut", "paste", "selectstart"].forEach(t => document.addEventListener(t, e => { if (!e.target.closest || !e.target.closest("input")) e.preventDefault(); }));
addEventListener("blur", () => { if (!XM.view && H.away) setTimeout(H.away, 2500); });
document.addEventListener("DOMContentLoaded", () => {
  const f = q.lab === "fund"; $(f ? "dl" : "fl").remove(); document.body.classList.add("xm-" + q.lab); if (XM.view) document.body.classList.add("xm-view");
  if (q.warm) $("xm-top").hidden = true;   // the steps stand above the bench
  $("xm-task").innerHTML = `<b>🧪 ${bi("المطلوب تنفيذه", "Your task")}</b><p dir="auto"><span lang="ar" dir="rtl">${window.EXAM.rtlHTML(q.t)}</span><span lang="en">${window.EXAM.esc(q.te)}</span></p>`;
});
// after the lab script has started: the circuit diagram of a bench task (the trainer's tasks ask the student to work it out);
// drawn as a picture, so that its styles do not reach the bench
addEventListener("load", () => { try { const g = q.lab === "fund" && !q.warm && window.SCHEM && XM.api && window.SCHEM.draw(XM.api.circuit()); if (g) { const im = new Image(); im.alt = "circuit"; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(g.svg || g.s); $("xm-sch").appendChild(im); $("xm-schw").hidden = false; } } catch (e) { console.warn(e); } });

// opened out of sight by the teacher's dashboard (exam/sim-judge.js): mark the answer again and hand the result back
addEventListener("load", () => { if (!H.judged) return; let r = null; try { XM.judging = 1; r = XM.api.judge(st || {}); } catch (e) { console.warn(e); } H.judged(r); });

// ---------- zoom and touch ----------
// The panel's width in pixels runs from "the whole bench is visible" to 2600: by the buttons, two fingers, or Ctrl + wheel.
// On a touch screen one finger moves the bench, and a tap acts only when the finger lifts without having moved,
// so scrolling or pinching never plugs a cord or presses a switch. Knobs and pulse buttons act at once.
addEventListener("load", () => {
  const c = $("fpanel") ? "f" : "d", P = $(c + "panel"), st = P && P.closest(".mstage"); if (!st) return;
  const vb = P.viewBox.baseVal, MAX = 2600, cs = getComputedStyle(st);
  const inW = () => st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const maxH = () => (parseFloat(cs.maxHeight) || innerHeight * 0.76) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4;
  const fit = () => Math.max(200, Math.min(inW(), maxH() * vb.width / vb.height));
  let W = 0;
  // keep the point of the bench under (cx, cy) where it is while the size changes
  const set = (w, cx, cy) => {
    const s = st.getBoundingClientRect(), a = P.getBoundingClientRect(), lo = fit();
    if (cx === undefined) { cx = s.left + s.width / 2; cy = s.top + s.height / 2; }
    const u = (cx - a.left) / a.width, v = (cy - a.top) / a.height;
    W = Math.min(MAX, Math.max(lo, w)); P.style.width = W + "px";
    const b = P.getBoundingClientRect(); st.scrollLeft += b.left + u * b.width - cx; st.scrollTop += b.top + v * b.height - cy;
    $(c + "zpc").textContent = Math.round(W / lo * 100) + "%"; $(c + "zout").disabled = W <= lo + 1; $(c + "zin").disabled = W >= MAX - 1;
  };
  $(c + "zin").onclick = () => set(W * 1.25); $(c + "zout").onclick = () => set(W / 1.25); $(c + "zfit").onclick = () => set(0);
  set(XM.view ? 0 : Math.max(inW(), innerWidth <= 760 ? 980 : 0)); st.scrollLeft = st.scrollTop = 0;
  addEventListener("resize", () => set(W));
  st.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); set(W * Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) / 200), e.clientX, e.clientY); }, {passive: false, capture: true});
  if (XM.view) return;
  const DIRECT = ".knob,.pknob,.pbtn"; let tap = null, pin = null, held = 0;
  // a finger is much wider than a cord: a tap beside a cord selects it, unless a jack or a control is nearer
  const CTL = ".pwr,.outb,.kb,.disp,.dpos,.mstep,.kn,.swst,.swrs,.sw,.tbsel", CORD = ".fcord,.dcord";
  const aim = (x, y) => { const el = document.elementFromPoint(x, y); if (!el || !P.contains(el) || el.closest(CTL)) return el;
    let j = null, jd = 1e9, jr = 0; P.querySelectorAll(".fj,.dj").forEach(n => { const r = n.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); if (d < jd) { jd = d; j = n; jr = r.width / 2; } });
    if (jd <= Math.max(6, jr)) return j;
    for (let r = 0; r <= 14; r += 2) { if (r > jd) break; for (let i = 0; i < 12; i++) { const n = document.elementFromPoint(x + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6)), c = n && n.closest(CORD); if (c) return c; if (!r) break; } }
    return el; };
  const act = a => { const el = aim(a.x, a.y);
    if (el && P.contains(el)) el.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, cancelable: true, clientX: a.x, clientY: a.y, pointerType: "touch", isPrimary: true})); };
  // the bench is redrawn all the time, and a removed node still receives its touch: listen on the touched node itself
  const span = ts => ({d: Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY), x: (ts[0].clientX + ts[1].clientX) / 2, y: (ts[0].clientY + ts[1].clientY) / 2});
  const move = e => { const m = tap && e.touches[0]; if (m && Math.hypot(m.clientX - tap.x, m.clientY - tap.y) > 10) tap = null;
    if (!pin || e.touches.length < 2) return; if (e.cancelable) e.preventDefault(); const n = span(e.touches);
    set(pin.w * n.d / pin.d, pin.x, pin.y); st.scrollLeft -= n.x - pin.x; st.scrollTop -= n.y - pin.y; pin.x = n.x; pin.y = n.y; };
  const done = e => { if (e.touches.length < 2) pin = null;
    // a redrawn node loses its pointerup, so the tap and the release of a pulse button are taken from the touch itself
    if (!e.touches.length) { const a = tap; tap = null; if (a && e.type === "touchend") act(a); if (held) { held = 0; dispatchEvent(new PointerEvent("pointerup", {pointerType: "touch"})); } } [...e.changedTouches].forEach(t => { t.target.removeEventListener("touchmove", move); t.target.removeEventListener("touchend", done); t.target.removeEventListener("touchcancel", done); }); };
  st.addEventListener("touchstart", e => {
    [...e.changedTouches].forEach(t => { t.target.addEventListener("touchmove", move, {passive: false}); t.target.addEventListener("touchend", done); t.target.addEventListener("touchcancel", done); });
    if (e.touches.length === 2) { if (e.cancelable) e.preventDefault(); tap = null; const s = span(e.touches); pin = {w: W, d: Math.max(20, s.d), x: s.x, y: s.y}; }
    else if (e.touches.length > 2) tap = null;
    else if (e.target.closest(DIRECT)) { held = 1; if (e.cancelable) e.preventDefault(); }   // turning a knob must not scroll the bench
    else tap = {x: e.touches[0].clientX, y: e.touches[0].clientY};
  }, {passive: false});
  st.addEventListener("gesturestart", e => e.preventDefault());   // Safari's own page zoom
  st.addEventListener("pointerdown", e => { if (e.isTrusted && e.pointerType === "touch" && !(e.isPrimary && e.target.closest(DIRECT))) e.stopPropagation(); }, true);
});
})();
