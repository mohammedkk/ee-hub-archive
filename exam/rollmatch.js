/* The nearest app account to each name on an official list. window.ROLLMATCH (plain functions, tested in tests/rollmatch.test.cjs)
   People register with their father's name only, in English letters, or with a nickname while the email carries the name. Each name is
   compared with the account's name, its username and its email; Arabic and English meet in a consonant skeleton (أسامة، Osama → sm).
   It only suggests: linking is always a person's decision. Used by exam/coordinator.js, «قوائم الطلبة». */
(function (root) {
"use strict";
const M = {}, AR = {"ب": "b", "پ": "b", "ت": "t", "ث": "t", "ج": "j", "چ": "j", "ح": "h", "خ": "x", "د": "d", "ذ": "d", "ر": "r", "ز": "z", "س": "s", "ش": "c", "ص": "s", "ض": "d", "ط": "t", "ظ": "d", "غ": "g", "ف": "f", "ق": "k", "ك": "k", "گ": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h"};
const norm = s => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه").replace(/ء/g, "").replace(/[گک]/g, "ك").replace(/چ/g, "ج").replace(/پ/g, "ب").replace(/ی/g, "ي").toLowerCase();
const once = s => s.replace(/(.)\1+/g, "$1");
// consonants of a word. z: كاظم is written Kadhim and Kazem, so d and z count as one sound here
function bone(w) {
  if (/[\u0621-\u064A]/.test(w)) { w = w.replace(/ه$/, "").replace(/^ال(?=..)/, ""); let o = w[0] === "و" ? "w" : w[0] === "ي" ? "y" : ""; for (const c of w) o += AR[c] || (/[اويع]/.test(c) ? " " : ""); return once(o.replace(/([^ ])\1/g, "$1")).replace(/ /g, "").replace(/z/g, "d"); }
  w = w.replace(/^(al|el)[-_ ]?(?=...)/, "").replace(/h$/, (m, i) => (/[aeiou]/.test(w[i - 1] || "") ? "" : m)); let o = /^[wy]/.test(w) ? w[0] : "";
  w = w.replace(/sh|ch/g, "c").replace(/kh/g, "x").replace(/gh/g, "G").replace(/th/g, "t").replace(/dh/g, "d").replace(/ph/g, "f").replace(/[jg]/g, "j").replace(/G/g, "g").replace(/[qk]/g, "k").replace(/p/g, "b").replace(/v/g, "f").replace(/z/g, "d");
  for (const c of w) o += /[bcdfghjklmnrstx]/.test(c) ? c : " "; return once(o).replace(/ /g, "");
}
// the long vowel in the middle tells حسين (Hussein) from حسن (Hassan), the one pair whose consonants are the same
const mid = w => { const x = w.slice(1, -1); return /[\u0621-\u064A]/.test(w) ? (/ي/.test(x) ? "i" : /و/.test(x) ? "u" : "") : (/[iey]/.test(x) ? "i" : ""); };
const word = w => ({w, a: /[\u0621-\u064A]/.test(w), k: bone(w), v: mid(w)});
// words of a name; عبد + the next word are one name
M.words = s => norm(s).replace(/([a-z])[^\u0621-\u064Aa-z]+/g, "$1 ").replace(/[^\u0621-\u064Aa-z ]+/g, " ").replace(/(^| )(عبد|abd|abdul|abdal|abdel) +(?=\S)/g, "$1$2").replace(/(^| )ام +البنين/g, "$1امالبنين").replace(/(^| )زين +(ال)?عابدين/g, "$1زينالعابدين").replace(/(^| )ابو(?=ال..)/g, "$1").replace(/(^| )(ابو|بن|ibn|bin|al|el) +(?=\S)/g, "$1").split(/ +/).filter(x => x.length > 1).map(word);
const edit = M.gap = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
function same(x, y) {
  if (x.w === y.w) return 1;
  if (x.a && y.a) { const p = x.w.replace(/^ال/, ""), q = y.w.replace(/^ال/, ""); if (p === q) return .97; return Math.min(p.length, q.length) >= 4 && edit(p, q) === 1 && p[0] === q[0] ? .82 : 0; }
  if (!x.a && !y.a && Math.min(x.w.length, y.w.length) >= 5 && edit(x.w, y.w) === 1) return .85;
  if (!x.k || x.k !== y.k) return x.k.length >= 4 && y.k.length >= 4 && edit(x.k, y.k) === 1 ? .6 : 0;
  const s = x.k.length >= 3 ? .93 : x.k.length === 2 ? .85 : .75; return x.k === "hsn" && (x.v === "i") !== (y.v === "i") ? s - .35 : s;
}
const TITLE = /^(ال)?(مهندس|مهندسه|دكتور|دكتوره|طالب|طالبه|سيد|سيده|شيخ)$|^(eng|engineer|mr|miss|dr|sayed)$/;
const W = n => n <= 2 ? [.55, .45] : n === 3 ? [.42, .33, .25] : [.4, .3, .18, .12];
// words of the account laid on the words of the name, in order; a word that contradicts the name costs
function lay(F, A) {
  if (!A.length || !F.length) return 0; const w = W(F.length), f0 = Math.max(same(F[0], A[0]), A[1] ? same(F[0], A[1]) * .8 : 0); if (f0 < .6) return 0;
  let s = f0 * w[0], at = 1, bad = 0, hits = 1; const st = same(F[0], A[0]) >= .6 ? 1 : 2;
  for (const a of A.slice(st)) { let b = 0, bi = -1; for (let i = at; i < F.length; i++) { const v = same(F[i], a); if (v > b) { b = v; bi = i; } } if (b >= .55) { s += b * (w[bi] || .1); at = bi + 1; hits++; } else bad++; }
  // a full name that ends in another family name is another person; so is one that begins with somebody else's name
  const tail = A.length >= 3 && hits < 3 && F.length >= 3 && !F.slice(1).some(f => same(f, A[A.length - 1]) >= .55); if (tail || (st === 2 && !TITLE.test(A[0].w))) s -= .2;
  if (hits < 2) return A.length === 1 ? s : s - .3; const all = at >= F.length && hits === F.length; return Math.max(0, s + (all ? 0 : hits === 2 && F.length > 2 ? .06 : 0) - bad * (hits >= F.length ? .02 : .13));
}
// the name inside a string without spaces: salimtariq22@… . Each found word counts by how telling it is
function inside(F, raw) {
  raw = norm(raw).split("@")[0]; const parts = M.words(raw.replace(/[._\-\d]+/g, " ")), flat = raw.replace(/[^a-z\u0621-\u064A]/g, ""); if (flat.length < 4) return 0;
  let by = parts.length > 1 ? lay(F, parts) * .97 : 0; const w = W(F.length), sk = bone(flat); let s = 0, n = 0, from = 0, use = 0;
  F.forEach((x, i) => { const k = x.k; if (k.length < 2) return; const j = sk.indexOf(k, from); if (j < 0) return; if (i && !n && k.length < 3) return; s += w[i] * (k.length >= 3 ? .9 : .7); n++; from = j + k.length - (sk[j + k.length] === k[k.length - 1] ? 0 : 1); use += k.length; });
  const f1 = F[0].k.length >= 2 && sk.startsWith(F[0].k); if (n >= 2 && f1) by = Math.max(by, s + (sk.startsWith(F[0].k + F[1].k) && F[0].k.length + F[1].k.length >= 5 ? .16 : .08) - Math.max(0, sk.length - use - 1) * .04);
  // the father's name first: tariqsalim
  if (F[1] && F[0].k.length >= 3 && F[1].k.length >= 2 && sk === once(F[1].k + F[0].k)) by = Math.max(by, .66); return by;
}
M.score = (name, acc) => { const F = M.words(name), A = M.words(acc.name), a = Math.max(lay(F, A), A.some(x => x.a) && A.some(x => !x.a) ? Math.max(lay(F, A.filter(x => x.a)), lay(F, A.filter(x => !x.a))) : 0, A.length === 1 && !A[0].a ? inside(F, acc.name) : 0), h = inside(F, acc.handle || ""), e = inside(F, acc.email || ""), // a full Arabic name that says another father and grandfather is another person, whatever the email looks like
    ar = A.filter(x => x.a), other = ar.length >= 3 && a < .45 && !F.slice(1).some(f => ar.slice(1).some(x => same(f, x) >= .55)), t = other ? a : Math.max(a, h, e); if (!t) return {s: 0};
  const by = a >= t - .02 ? "name" : e >= h ? "email" : "handle"; return {s: Math.min(1, t + (a > .5 && Math.max(e, h) > .5 && a < .9 ? .05 : 0)), by}; };
/* people: [{id, n, e, stage, section, shift}] (e = already linked), accounts: [{uid, name, email, handle, stage, section, shift}]
   → {id: {acc, s, by, k, alt}} k: "same" | "near" | "may" | "low". An account is offered to its best name only, and never one already linked.
   skip(person, account) = the coordinator said it is not this student. */
M.MIN = .6; M.LOW = .5;   // from .5 to .6 the likeness is partial: shown to the coordinator as such (k: "low"), never more
const SEC = {a: "أ", b: "ب", c: "ج", d: "د"};
// what an account says about its year, section or study, in the lists' own words; "" = not said
const val = M.val = (a, k) => { const v = String(a[k] || "").replace(/[\u200e\u200f]/g, "").trim(); return k === "section" ? SEC[v.toLowerCase()] || (v === "بدون شعبة" ? "" : v) : k === "stage" ? (/ول[ىي]/.test(v) ? "الأولى" : /خريج/.test(v) ? "" : v) : /^(صباحي|مسائي)$/.test(v) ? v : ""; };
// one account's own key: a person with no page yet has no uid, only an email
const key = a => a.uid || String(a.email || "").toLowerCase();
M.best = (people, accounts, skip) => {
  const low = s => String(s || "").toLowerCase(), taken = new Set(people.map(p => low(p.e)).filter(Boolean)), free = accounts.filter(a => !taken.has(low(a.email))), all = [], out = {};
  people.filter(p => !p.e).forEach(p => free.forEach(a => { if (skip && skip(p, a)) return; const r = M.score(p.n, a); if (r.s < .5) return; let s = r.s; const d = ["stage", "section", "shift"].filter(k => val(a, k)), eq = d.filter(k => val(a, k) === p[k]).length; if (d.length) s += eq === 3 ? .06 : eq === d.length ? .03 : val(a, "stage") && val(a, "stage") !== p.stage ? -.1 : -.04;
    if (s >= M.LOW) all.push({p, a, s: Math.min(1, s), raw: r.s, by: r.by}); }));
  all.sort((x, y) => y.s - x.s); const acc = {};
  all.forEach(x => { if (acc[key(x.a)] !== undefined && acc[key(x.a)] > x.s + .001) return; if (out[x.p.id]) { if (out[x.p.id].alt.length < 2) out[x.p.id].alt.push(x.a); return; } acc[key(x.a)] = x.s; out[x.p.id] = {acc: x.a, s: x.s, by: x.by, k: x.by === "name" && x.raw >= .96 ? "same" : x.s >= .78 ? "near" : x.s >= M.MIN ? "may" : "low", alt: []}; });
  return out;
};
/* The official lists beside the registered accounts, one row to each student. best = M.best(…) of the same people; mine(account) = it belongs
   to this department; scope = {} (everyone), {stage}, or {stage, section, shift}. A student whose list and account name different sections is
   seen from both sections. k: "diff" linked, the details differ · "link" linked · "sug" a near account waits for a decision · "none" on the
   list, no account · "gone" linked to an email with no account · "extra" an account whose name is on no list · "nolist" its section has no list yet */
M.compare = (people, accounts, best, mine, scope = {}) => {
  const low = s => String(s || "").trim().toLowerCase(), F = ["stage", "section", "shift"], by = new Map(accounts.map(a => [low(a.email), a])), used = new Set(), out = [], fit = g => F.every(k => !scope[k] || g(k) === scope[k]);
  const inP = p => !!p && fit(k => p[k]), inA = a => !!a && fit(k => val(a, k));
  people.forEach(p => { const b = best[p.id], a = p.e ? by.get(low(p.e)) : b && b.acc; if (a) used.add(key(a)); const diff = a ? F.filter(k => val(a, k) && p[k] !== "بدون شعبة" && val(a, k) !== p[k]) : [];
    if (inP(p) || (a && diff.length && inA(a))) out.push({k: p.e ? (!a ? "gone" : diff.length ? "diff" : "link") : a ? "sug" : "none", p, a: a || null, b: p.e ? null : b || null, diff}); });
  const has = a => people.some(p => p.stage === val(a, "stage") && (!val(a, "section") || p.section === "بدون شعبة" || p.section === val(a, "section")) && (!val(a, "shift") || p.shift === val(a, "shift")));
  accounts.forEach(a => { if (!used.has(key(a)) && mine(a) && inA(a)) out.push({k: !val(a, "stage") || has(a) ? "extra" : "nolist", p: null, a, b: null, diff: []}); });
  return out;
};
root.ROLLMATCH = M; if (typeof module !== "undefined") module.exports = M;
})(typeof window !== "undefined" ? window : globalThis);
