/* The calendar (home page, #cal) and the one list of holidays the portal uses (also exam/evepay.js). window.MHKCal
   - any month: the arrows, a swipe, the arrow keys, or a choice of month and year from the heading; «اليوم» returns;
   - each day shows its Hijri date (Umm al-Qura, so it can differ by a day from the sighting in Iraq: such holidays are marked estimated);
   - holidays: the Official Holidays Law no. 12 of 2024. Other occasions, a holiday only when the Cabinet decides so, are shown as occasions;
   - a person's own lectures and exams: exam/dept.js leaves them on this device (mhk-cal), shown only to the same signed-in email;
   - the due dates of a student's assignments, left the same way by exam/tasks.js and assets/bell.js (mhk-cal-hw). */
(() => {
"use strict";
const root = typeof window === "undefined" ? globalThis : window, C = root.MHKCal = {};
const pad = n => String(n).padStart(2, "0"), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, noon = s => new Date(s + "T12:00:00");
C.iso = iso; C.noon = noon;
C.today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);   // Iraq
const HF = (() => { try { return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {day: "numeric", month: "numeric"}); } catch (e) { return null; } })();
C.hijri = d => { const o = {}; if (HF) HF.formatToParts(d).forEach(p => { o[p.type] = +p.value; }); return {d: o.day || 0, m: o.month || 0}; };
const FIX = {"01-01": ["رأس السنة الميلادية", "New Year's Day"], "01-06": ["عيد الجيش العراقي", "Iraqi Army Day"], "03-16": ["ذكرى جرائم النظام البائد", "Remembrance of the former regime's crimes"], "03-21": ["عيد نوروز", "Nowruz"], "05-01": ["عيد العمال العالمي", "Labour Day"]};
const OCC = {"07-14": ["ذكرى ثورة 14 تموز", "14 July Revolution"], "10-03": ["اليوم الوطني العراقي", "Iraqi National Day"], "12-10": ["يوم النصر", "Victory Day"], "12-25": ["عيد الميلاد المجيد", "Christmas Day"]};
const MOON = [[1, 1, 1, "رأس السنة الهجرية", "Hijri New Year"], [1, 10, 10, "يوم عاشوراء", "Ashura"], [3, 12, 12, "المولد النبوي الشريف", "The Prophet's birthday"], [10, 1, 3, "عيد الفطر المبارك", "Eid al-Fitr"], [12, 10, 13, "عيد الأضحى المبارك", "Eid al-Adha"], [12, 18, 18, "عيد الغدير", "Eid al-Ghadir"]];
const memo = {};
// "YYYY-MM-DD" → [{ar, en, k: "off" an official holiday | "occ" an occasion, est: the Hijri date is estimated}]
C.days = s => { if (memo[s]) return memo[s]; const k = s.slice(5), out = [], h = C.hijri(noon(s)); if (FIX[k]) out.push({ar: FIX[k][0], en: FIX[k][1], k: "off"});
  MOON.forEach(([m, a, b, ar, en]) => { if (h.m === m && h.d >= a && h.d <= b) out.push({ar, en, k: "off", est: true}); }); if (OCC[k]) out.push({ar: OCC[k][0], en: OCC[k][1], k: "occ"}); return memo[s] = out; };
C.off = s => C.days(s).find(x => x.k === "off") || null;
// the first official holiday after a date, on a day people work (Friday and Saturday are off anyway): {s, n days ahead, ...}
C.next = (s, max = 150) => { const d = noon(s); for (let n = 1; n <= max; n++) { d.setDate(d.getDate() + 1); const k = iso(d), h = d.getDay() !== 5 && d.getDay() !== 6 && C.off(k); if (h) return {...h, s: k, n}; } return null; };
if (typeof document === "undefined") return;

const box = document.getElementById("cal"); if (!box) return;
const en = () => document.documentElement.dataset.lang === "en", bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`, esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const F = (l, o) => { const f = new Intl.DateTimeFormat(l, o); return d => f.format(d); }, two = (o, h) => { const a = F(h ? "ar-SA-u-ca-islamic-umalqura-nu-latn" : "ar-IQ-u-nu-latn", o), e = F(h ? "en-u-ca-islamic-umalqura-nu-latn" : "en-GB", o); return d => bi(esc(a(d)), esc(e(d))); };
const wd = two({weekday: "long"}), mon = two({month: "long"}), full = two({day: "numeric", month: "long", year: "numeric"}), hfull = two({day: "numeric", month: "long", year: "numeric"}, 1), hmon = two({month: "long", year: "numeric"}, 1);
const WK = [["سبت", "Sat"], ["أحد", "Sun"], ["اثنين", "Mon"], ["ثلاثاء", "Tue"], ["أربعاء", "Wed"], ["خميس", "Thu"], ["جمعة", "Fri"]];
const css = document.createElement("style"); css.textContent = `
#cal.cal{--c-ink:#12242e;--c-mute:#52656f;--c-line:#dfe7eb;--c-face:#fff;--c-soft:#eef4f7;--c-pet:#0b4f6c;--c-cu:#b8571f;padding:0;overflow:hidden;border-radius:18px;background:var(--c-face);color:var(--c-ink);box-shadow:0 1px 2px rgba(4,24,34,.18),0 14px 34px -14px rgba(4,24,34,.5)}
:root[data-theme=dark] #cal.cal{--c-ink:#e9f1f4;--c-mute:#a3b7c0;--c-line:#26404b;--c-face:#10222a;--c-soft:#18313b;--c-pet:#7fc0da;--c-cu:#eda06d}
#cal button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}#cal button:focus-visible{outline:3px solid #eda06d;outline-offset:1px}
#cal .k-top{display:flex;align-items:center;gap:16px;padding:18px 20px;color:#fff;background:linear-gradient(135deg,#06303f,#0b4f6c 62%,#14698a);border-bottom:3px solid #c9743a}
#cal .k-num{font-size:60px;font-weight:700;line-height:.95;letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums}
#cal .k-t{flex:1;min-width:0;line-height:1.5}#cal .k-t b{display:block;font-size:20px;line-height:1.35}#cal .k-t span.k-l{display:block;font-size:14.5px;color:#d5e8f0}#cal .k-t span.k-h{display:block;font-size:14.5px;color:#ffc79f}
#cal .k-now{align-self:center;min-height:44px;padding:0 16px;border:1.5px solid rgba(255,255,255,.6);border-radius:22px;color:#fff;font-weight:700;font-size:14.5px}#cal .k-now[disabled]{visibility:hidden}
#cal .k-bar{display:flex;align-items:center;gap:4px;padding:12px 14px 6px}#cal .k-ar{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;color:var(--c-pet)}#cal .k-ar:hover,#cal .k-ttl:hover{background:var(--c-soft)}#cal .k-ar svg{width:20px;height:20px}html[dir=ltr] #cal .k-ar svg{transform:scaleX(-1)}
#cal .k-ttl{flex:1;min-height:44px;border-radius:12px;text-align:center;line-height:1.35}#cal .k-ttl b{font-size:18px;color:var(--c-pet)}#cal .k-ttl small{display:block;font-size:13px;color:var(--c-mute)}
#cal .k-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;padding:4px 14px 12px;text-align:center;touch-action:pan-y}#cal .k-w{font-size:12.5px;font-weight:700;color:var(--c-mute);padding:4px 0}
#cal .k-d{position:relative;min-height:54px;padding-bottom:7px;border-radius:12px;line-height:1.15;border:1.5px solid transparent;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:background-color .15s}#cal .k-d:hover{background:var(--c-soft)}
#cal .k-d b{font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}#cal .k-d small{font-size:12px;color:color-mix(in srgb,var(--c-mute) 70%,var(--c-ink))}#cal .k-d.k-we b{color:color-mix(in srgb,var(--c-cu) 72%,var(--c-ink))}#cal .k-d.oth{opacity:.8}
#cal .k-d.off{background:color-mix(in srgb,var(--c-cu) 15%,transparent)}#cal .k-d.sel{border-color:var(--c-pet)}#cal .k-d.now{background:#0b4f6c;color:#fff}#cal .k-d.now b,#cal .k-d.now small{color:#fff}
#cal .k-dots{position:absolute;bottom:3px;display:flex;gap:3px}#cal .k-dots i{width:5px;height:5px;border-radius:50%;background:var(--c-cu)}#cal .k-dots i.l{background:#2a9d8f}#cal .k-dots i.x{background:#c9302c}#cal .k-d.now .k-dots i{box-shadow:0 0 0 1px #fff}
#cal .k-in{border-top:1px solid var(--c-line);padding:12px 20px 16px;font-size:15px}#cal .k-in ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}#cal .k-in li{display:grid;grid-template-columns:10px 1fr;gap:10px;align-items:baseline}#cal .k-in li i{width:9px;height:9px;border-radius:50%;background:var(--c-cu)}#cal .k-in li i.l{background:#2a9d8f}#cal .k-in li i.x{background:#c9302c}#cal .k-in small{color:var(--c-mute);font-size:13.5px}#cal .k-in p{margin:0;color:var(--c-mute)}
#cal .k-pick{padding:4px 14px 16px}#cal .k-yr{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:8px}#cal .k-yr b{font-size:22px;min-width:84px;text-align:center;color:var(--c-pet)}#cal .k-ms{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#cal .k-ms button{min-height:50px;border-radius:12px;background:var(--c-soft);font-weight:600;font-size:15px}#cal .k-ms button.on{background:#0b4f6c;color:#fff}
#cal .k-go{display:flex;gap:10px;align-items:center;margin-top:12px;font-size:14.5px;flex-wrap:wrap}#cal .k-go input{font:inherit;font-size:16px;min-height:44px;padding:0 10px;border:1.5px solid var(--c-line);border-radius:10px;background:var(--c-face);color:inherit;flex:1;min-width:150px}
@media(max-width:480px){#cal .k-top{padding:16px 14px;gap:12px}#cal .k-num{font-size:50px}#cal .k-t b{font-size:18px}#cal .k-g,#cal .k-bar{padding-inline:8px}#cal .k-g{gap:2px}#cal .k-in{padding-inline:14px}}`;
document.head.append(css);
let sel = C.today(), Y = +sel.slice(0, 4), M = +sel.slice(5, 7) - 1, pick = false, mine = null;
const ARW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>', FLP = ARW.replace("M9 5l7 7-7 7", "M15 5l-7 7 7 7");
// the person's lectures on a day (weekly timetable, inside the semester when its dates are set, otherwise this month and the next) and exams
function own(s) { if (!mine) return []; const d = noon(s), wk = (d.getDay() + 1) % 7, near = Math.abs(d - noon(C.today())) < 35 * 864e5;
  const L = C.off(s) ? [] : (mine.wk || []).filter(x => x.d === wk && ((x.in || []).length ? x.in.some(t => t[0] && s >= t[0] && (!t[1] || s <= t[1])) : near)).map(x => ({...x, k: "l"})), E = (mine.ex || []).filter(x => x.date === s).map(x => ({...x, k: "x"}));
  const H = (mine.hw || []).filter(x => x.date === s).map(x => ({...x, k: "w"}));
  return [...L, ...E, ...H].sort((a, b) => String(a.s).localeCompare(String(b.s))); }
function info(s) { const H = C.days(s), W = own(s), li = H.map(h => `<li><i></i><div><b>${bi(h.ar, h.en)}</b><br><small>${h.k === "off" ? bi("عطلة رسمية", "Official holiday") + (h.est ? " · " + bi("التاريخ تقديري حسب رؤية الهلال", "estimated, depends on the moon sighting") : "") : bi("مناسبة، تُعطَّل بقرار من مجلس الوزراء", "Occasion; a holiday only by Cabinet decision")}</small></div></li>`)
    .concat(W.map(x => `<li><i class="${x.k}"></i><div><b>${esc(x.c)}</b><br><small>${x.k === "x" ? bi("امتحان", "Exam") : x.k === "w" ? bi("آخر موعد لتسليم الواجب", "Assignment due") : bi("محاضرة", "Lecture")} · <bdi dir="ltr">${esc(x.s)}${x.e ? " – " + esc(x.e) : ""}</bdi>${x.h ? " · " + bi("قاعة", "Hall") + " " + esc(x.h) : ""}${x.g ? " · " + esc(x.g) : ""}</small></div></li>`)), g = noon(s).getDay();
  const nx = s === C.today() && C.next(s), left = n => bi(n === 1 ? "غداً" : n === 2 ? "بعد يومين" : n < 11 ? `بعد ${n} أيام` : `بعد ${n} يوماً`, n === 1 ? "tomorrow" : `in ${n} days`);
  if (nx) li.push(`<li><i></i><div><b>${bi("العطلة القادمة: " + nx.ar, "Next holiday: " + nx.en)}</b> · ${left(nx.n)}<br><small>${wd(noon(nx.s))} ${full(noon(nx.s))}${nx.est ? " · " + bi("التاريخ تقديري حسب رؤية الهلال", "estimated, depends on the moon sighting") : ""}</small></div></li>`);
  return li.length ? `<ul>${li.join("")}</ul>` : `<p>${g === 5 || g === 6 ? bi("عطلة نهاية الأسبوع", "Weekend") : bi("لا توجد عطلة أو مناسبة في هذا اليوم.", "No holiday or occasion on this day.")}</p>`; }
function draw(focus) {
  const t = C.today(), d = noon(sel), first = new Date(Y, M, 1, 12), off = (first.getDay() + 1) % 7, n = new Date(Y, M + 1, 0).getDate(), cells = Math.ceil((off + n) / 7) * 7, last = new Date(Y, M, n, 12), h1 = hmon(first), h2 = hmon(last);
  let g = ""; for (let i = 0; i < cells; i++) { const x = new Date(Y, M, 1 - off + i, 12), s = iso(x), H = C.days(s), W = own(s), cl = [x.getMonth() !== M && "oth", (x.getDay() === 5 || x.getDay() === 6) && "k-we", H.some(q => q.k === "off") && "off", s === t && "now", s === sel && "sel"].filter(Boolean).join(" ");
    const dots = [H.length && "<i></i>", W.some(q => q.k === "l") && '<i class="l"></i>', W.some(q => q.k === "x" || q.k === "w") && '<i class="x"></i>'].filter(Boolean).join("");
    g += `<button type="button" class="k-d ${cl}" data-s="${s}" tabindex="${s === sel ? 0 : -1}" aria-pressed="${s === sel}"${s === t ? ' aria-current="date"' : ""} aria-label="${esc([s, ...H.map(q => en() ? q.en : q.ar)].join(" "))}"><b>${x.getDate()}</b><small>${C.hijri(x).d || ""}</small>${dots ? `<span class="k-dots">${dots}</span>` : ""}</button>`; }
  box.innerHTML = `<div class="k-top"><div class="k-num">${d.getDate()}</div><div class="k-t"><b>${wd(d)}</b><span class="k-l">${full(d)}</span><span class="k-h">${hfull(d)}</span></div><button type="button" class="k-now" data-now${sel === t && Y === +t.slice(0, 4) && M === +t.slice(5, 7) - 1 ? " disabled" : ""}>${bi("اليوم", "Today")}</button></div>
    <div class="k-bar"><button type="button" class="k-ar" data-m="-1" aria-label="${en() ? "Previous" : "السابق"}">${ARW}</button><button type="button" class="k-ttl" data-pick aria-expanded="${pick}"><b>${mon(first)} ${Y} ▾</b><small>${h1 === h2 ? h1 : h1 + " – " + h2}</small></button><button type="button" class="k-ar" data-m="1" aria-label="${en() ? "Next" : "التالي"}">${FLP}</button></div>
    ${pick ? `<div class="k-pick"><div class="k-yr"><button type="button" class="k-ar" data-y="-1" aria-label="${en() ? "Previous year" : "السنة السابقة"}">${ARW}</button><b>${Y}</b><button type="button" class="k-ar" data-y="1" aria-label="${en() ? "Next year" : "السنة التالية"}">${FLP}</button></div><div class="k-ms">${Array.from({length: 12}, (_, i) => `<button type="button" data-mo="${i}" class="${i === M ? "on" : ""}">${mon(new Date(Y, i, 1, 12))}</button>`).join("")}</div><label class="k-go">${bi("الانتقال إلى تاريخ محدد", "Go to a date")}<input type="date" value="${sel}" min="1940-01-01" max="2075-12-31"></label></div>`
      : `<div class="k-g">${WK.map(w => `<div class="k-w">${bi(...w)}</div>`).join("")}${g}</div><div class="k-in" aria-live="polite">${info(sel)}</div>`}`;
  if (focus) { const b = box.querySelector(`[data-s="${sel}"]`); if (b) b.focus({preventScroll: true}); } }
const go = n => { const d = new Date(Y, M + n, 1, 12); if (d.getFullYear() < 1940 || d.getFullYear() > 2075) return; Y = d.getFullYear(); M = d.getMonth(); }, to = s => { sel = s; Y = +s.slice(0, 4); M = +s.slice(5, 7) - 1; };
box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const x = b.dataset;
  if (x.now !== undefined) { to(C.today()); pick = false; } else if (x.m) go(+x.m); else if (x.pick !== undefined) pick = !pick; else if (x.y) go(12 * x.y); else if (x.mo) { M = +x.mo; pick = false; } else if (x.s) return to(x.s), draw(true); else return; draw(); });
box.addEventListener("change", e => { const v = e.target.value; if (e.target.type === "date" && /^(19[4-9]\d|20[0-7]\d)-\d\d-\d\d$/.test(v) && v <= "2075-12-31") { to(v); pick = false; draw(); } });
box.addEventListener("keydown", e => { if (!e.target.dataset.s) return; const r = document.documentElement.dir === "ltr" ? 1 : -1, n = {ArrowRight: r, ArrowLeft: -r, ArrowDown: 7, ArrowUp: -7}[e.key]; if (e.key === "PageDown" || e.key === "PageUp") { e.preventDefault(); const k = e.key === "PageDown" ? 1 : -1, d = +sel.slice(8); go(k); sel = iso(new Date(Y, M, Math.min(d, new Date(Y, M + 1, 0).getDate()), 12)); return draw(true); } if (!n) return; e.preventDefault(); const d = noon(sel); d.setDate(d.getDate() + n); to(iso(d)); draw(true); });
let x0 = null, y0 = 0; box.addEventListener("touchstart", e => { const t = e.touches[0]; x0 = e.target.closest(".k-g") ? t.clientX : null; y0 = t.clientY; }, {passive: true});
box.addEventListener("touchend", e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0; x0 = null; if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(t.clientY - y0) * 1.5) return; go((dx > 0 ? 1 : -1) * (document.documentElement.dir === "ltr" ? -1 : 1)); draw(); }, {passive: true});
draw();
const watch = () => { try { firebase.auth().onAuthStateChanged(u => { let v = null; try { v = JSON.parse(localStorage.getItem("mhk-cal") || "null"); } catch (e) {} const em = u ? String(u.email || "").toLowerCase() : ""; let w = null; try { w = JSON.parse(localStorage.getItem("mhk-cal-hw") || "null"); } catch (e) {} let m = u && v && v.em === em ? v : null; if (u && w && w.em === em && w.L.length) m = {...(m || {}), hw: w.L}; if (m || mine) { mine = m; draw(); } }); } catch (e) {} };
document.readyState === "complete" ? watch() : addEventListener("load", watch);
// past midnight, or back to a page left open: today moves on
let was = C.today(); document.addEventListener("visibilitychange", () => { const t = C.today(); if (!document.hidden && t !== was) { if (sel === was) to(t); was = t; draw(); } });
})();
