/* A photo of a printed name list → names to check → Excel, or straight into a section. window.ROLLPHOTO
   Everything runs on the person's own device (Tesseract, exam/lib/tess, loaded only when a photo is chosen):
   neither the photo nor the names are sent to any service. Used by exam/coordinator.js, «قوائم الطلبة».
   read(file, onStep, col) → {rows: [{n, img, bad, tip}], cols, col}: finds the ruled table, straightens it, reads the names' column cell by cell;
   a list without ruling is read line by line. Nothing is corrected silently: a doubtful name is marked, and the person decides. */
(function (root) {
"use strict";
const P = {}, LIB = "/exam/lib/tess/";
const NAMES = new Set(("محمد احمد علي حسن حسين عباس جعفر كاظم جواد هادي مهدي صادق باقر رضا الرضا موسي عيسي يوسف يعقوب ابراهيم اسماعيل اسحاق سليمان داود يحيي زكريا نوح ادم ايوب يونس صالح هود شعيب عمر عثمان خالد وليد سعد سعيد مسعود اسعد سعدون سعدي طارق زياد انس بلال عمار ياسر مصعب حمزه خضر خضير جاسم قاسم كريم رحيم سليم حليم عظيم عليم حكيم نعيم وسيم نسيم تميم ستار جبار غفار قهار رزاق خالق واحد عبد عبدالله عبدالرحمن عبدالرحيم عبدالكريم عبدالحسين عبدالرضا عبدالزهره عبدالامير عبدالعباس عبدالواحد عبدالستار عبدالجبار عبدالرزاق عبدالخالق عبدالقادر عبدالسلام عبدالوهاب عبدالمهدي عبدالكاظم عبدالعزيز عبدالحسن عبدالنبي عبدالهادي عبدالمجيد عبدالحميد عبدالله الله الرحمن الرحيم الكريم الحسين الزهره الامير العباس الواحد الستار الجبار الرزاق الخالق القادر السلام الوهاب المهدي الكاظم العزيز الحسن النبي الهادي المجيد الحميد الصاحب صاحب " +
  "كرار حيدر مصطفي مرتضي مجتبي منتظر سجاد امير ذوالفقار ليث اسامه ايهاب ايمن اياد رياض فراس نبيل عادل ماجد مجيد حميد محمود حامد حماد حمد حمود حمدان حمدي سلمان سلام سالم سامي سمير سامر امجد ارشد راشد رشيد مرشد رائد مؤيد مهند هشام هيثم هاشم وسام حسام عصام بسام علاء ضياء بهاء سناء صفاء وفاء شفاء هناء فلاح صلاح نجاح كفاح جمال كمال جلال هلال طلال فاضل فضل فيصل ناصر نصر منصور نصير نزار نوري نور انور منير منذر باسم بشير بشار شاكر شكر شهاب جابر جبر صبر صابر صبري صباح مطر مطشر لفته داخل غازي غالب غانم غني غيث زيد زيدان زيدون مزهر زاهر زهير ازهر لطيف شريف ظريف عوده عواد عوده عبيد عبود عيدان عيد عكاب عطيه عطا عناد عاشور عبدان فرحان فارس فالح فليح كامل كاطع كطوف كعيد نعمه نعمان نجم ناجي ناظم نايف خلف خليل خليفه خزعل خميس جمعه جميل جهاد حاتم حازم حبيب حسون حسوني حربي حنون راضي راهي رمضان رحمن رحمه ريسان زامل زغير ساجد ساجت سوادي سرحان شلال شنان شهيد شياع طالب طاهر طه طعمه عارف عامر عاصي عزيز عزت عقيل عماد عمران غضبان فؤاد فائز فاهم فخري قيس قصي كنعان لؤي مالك ماهر مثني محسن محيسن مخلف مزعل مشتاق مظفر معتز مناف مهدي هاني يعرب يعكوب ابو بن " +
  "فاطمه زينب مريم ساره رقيه سكينه خديجه عائشه امنه ايه ايات هدي هبه نور نوره بنين تبارك غفران شهد ضحي دعاء اسراء الاء اسماء شيماء زهراء حوراء ايناس ايمان امال احلام اسيل اية رنا رند رشا رسل رغد رؤي روان ريم مني مها منار مروه مروج مياده ميس نبا نرجس هاجر وجدان ورود ياسمين يقين زهره زهور ساجده سجي سحر سلمي سمر شذي شروق صفا طيبه عبير عذراء غدير فرح كوثر لمياء ليلي ملاك ملك مريم اماني انوار براء بتول تقي حنان حنين دنيا").split(/\s+/));
// a heading line holds one of these as a whole word («قاسم» and «العامري» are names, not headings)
const HEAD = new Set("جامعه الجامعه كليه الكليه قسم القسم قائمه القائمه قوائم اسماء الاسماء المرحله مرحله الشعبه شعبه الدراسه العام الاسم اسم الطالب الطلبه طلبه الملاحظات التوقيع التسلسل رئيس مقرر الهندسه وزاره المجموع الدراسي الرباعي الثلاثي".split(" "));
const norm = s => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
// Arabic letters and single spaces only: the serial number, ruling and stray marks go
P.clean = s => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[^\u0621-\u064A\s]/g, " ").replace(/(^|\s)[^\sو](?=\s|$)/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; };
// words that are not among the common names, with the nearest common name when there is exactly one
P.check = n => { const out = []; norm(n).split(" ").forEach((w, i) => { if (!w || NAMES.has(w)) return; const L = w.length > 3 ? [...NAMES].filter(x => x.length > 2 && near(w, x)) : []; out.push({i, tip: L.length === 1 ? L[0] : ""}); }); return out; };
P.isHead = t => P.clean(norm(t)).split(" ").some(w => HEAD.has(w));

/* ---------- the picture ---------- */
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
async function gray(file) {
  let bm; try { bm = await createImageBitmap(file, {imageOrientation: "from-image"}); } catch (e) { bm = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 5000); }; i.onerror = () => no(new Error("image")); i.src = u; }); }
  const k = Math.min(2, 2800 / Math.max(bm.width, bm.height)), c = canvas(Math.round(bm.width * k), Math.round(bm.height * k)), x = c.getContext("2d", {willReadFrequently: true}); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(bm, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
  return {g, w: c.width, h: c.height};
}
// ink = darker than its surroundings, so shadows and uneven light do not matter; flat = the same picture with the light evened out
function ink({g, w, h}) {
  const W = w + 1, I = new Float64Array(W * (h + 1)), r = Math.max(12, Math.round(w / 50)), b = new Uint8Array(w * h), soft = new Uint8Array(w * h), flat = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + s; } }
  for (let y = 0; y < h; y++) { const a = Math.max(0, y - r), z = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const l = Math.max(0, x - r), q = Math.min(w, x + r + 1), m = (I[z * W + q] - I[a * W + q] - I[z * W + l] + I[a * W + l]) / ((z - a) * (q - l)), v = g[y * w + x]; b[y * w + x] = v < m * 0.86 ? 1 : 0; soft[y * w + x] = v < m * 0.94 ? 1 : 0; flat[y * w + x] = Math.min(255, v / (m + 1) * 245); } }
  return {b, soft, flat};   // soft also holds faint, thin ruling
}
// every dot grows by one pixel each way, so a thin line broken by the camera is one piece again
function thick(b, w, h) { const o = new Uint8Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const p = y * w + x; if (b[p]) o[p] = o[p - 1] = o[p + 1] = o[p - w] = o[p + w] = o[p - w - 1] = o[p - w + 1] = o[p + w - 1] = o[p + w + 1] = 1; } return o; }
// the ruled table is one connected piece of ink. A desk, a pen or a shadow may be bigger, so the largest pieces are all returned, by their
// four corners, and the one that is really a grid is taken (table)
function corners(b, w, h) {
  const seen = new Uint8Array(w * h), st = new Int32Array(w * h), all = [];
  for (let s = 0; s < b.length; s++) { if (!b[s] || seen[s]) continue; let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; const c = {tl: [1e9], tr: [-1e9], br: [-1e9], bl: [1e9]}; st[n++] = s; seen[s] = 1;
    while (n) { const p = st[--n], x = p % w, y = (p - x) / w, a = x + y, d = x - y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (a < c.tl[0]) c.tl = [a, x, y]; if (a > c.br[0]) c.br = [a, x, y]; if (d > c.tr[0]) c.tr = [d, x, y]; if (d < c.bl[0]) c.bl = [d, x, y];
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (b[q] && !seen[q]) { seen[q] = 1; st[n++] = q; } } }
    const W = x1 - x0, H = y1 - y0; if (W > w * 0.15 && H > h * 0.12) all.push({A: W * H, c}); }
  return all.sort((a, b) => b.A - a.A).slice(0, 8).map(z => ["tl", "tr", "br", "bl"].map(k => z.c[k].slice(1)));
}
// straighten: the four corners become an upright rectangle
function warp(g, w, h, q) {
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), W = Math.round(Math.max(D(q[0], q[1]), D(q[3], q[2]))), H = Math.round(Math.max(D(q[0], q[3]), D(q[1], q[2]))), [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, dt = dx1 * dy2 - dx2 * dy1, G = (sx * dy2 - dx2 * sy) / dt, K = (dx1 * sy - sx * dy1) / dt, a = x1 - x0 + G * x1, b = x3 - x0 + K * x3, d = y1 - y0 + G * y1, e = y3 - y0 + K * y3, o = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / H, z = G * u + K * v + 1, X = (a * u + b * v + x0) / z, Y = (d * u + e * v + y0) / z, i = Math.max(0, Math.min(w - 2, X | 0)), j = Math.max(0, Math.min(h - 2, Y | 0)), f = X - i, t = Y - j, p = j * w + i; o[y * W + x] = (g[p] * (1 - f) + g[p + 1] * f) * (1 - t) + (g[p + w] * (1 - f) + g[p + w + 1] * f) * t; }
  return {g: o, w: W, h: H};
}
// ruling = places where ink fills most of a strip; near ones are one line. A strip of ±2 pixels forgives a slight bend
function rules(n, len, at, part) { const L = []; for (let i = 0; i < n; i++) { let c = 0; for (let j = 0; j < len; j += 2) if (at(i, j) || (i > 1 && at(i - 2, j)) || (i < n - 2 && at(i + 2, j))) c++; if (c * 2 > len * part) { const p = L[L.length - 1]; if (p && i - p[1] < 5) p[1] = i; else L.push([i, i]); } } return L; }
// the upright lines may lean a little after straightening (the paper was not flat): each is tried at several leans. [left end, right end]
function upLines(Z, w, h) { const F = new Float32Array(w), S = new Int16Array(w), s = Math.max(4, Math.round(w * 0.012)); for (let x = 0; x < w; x++) for (let k = -4; k <= 4; k++) { const d = k * s / 4; let c = 0; for (let y = 0; y < h; y += 2) { const X = Math.round(x + d * (y / h - 0.5)); if (X < 1 || X >= w - 1) continue; const p = y * w + X; if (Z[p] || Z[p - 1] || Z[p + 1]) c++; } c = c * 2 / h; if (c > F[x]) { F[x] = c; S[x] = d; } }
  const L = []; for (let x = 0; x < w; x++) { if (F[x] < 0.62) continue; const p = L[L.length - 1]; if (p && x - p.x < w * 0.012) { if (F[x] > p.f) Object.assign(p, {x, f: F[x], d: S[x]}); } else L.push({x, f: F[x], d: S[x]}); }
  return L.map(l => { const e = Math.ceil(Math.abs(l.d) / 2); return [l.x - e, l.x + e]; }); }
function table(P0) {
  let best = null; const {b, soft} = ink(P0); for (const m of [b, thick(soft, P0.w, P0.h)]) for (const q of corners(m, P0.w, P0.h)) { const T = ruled(P0, q); if (T && (!best || T.n > best.n * 1.1)) best = T; } return best;
}
function ruled(P0, q) {
  const T = warp(P0.g, P0.w, P0.h, q), {b: B, soft: Z, flat} = ink(T), {w, h} = T; if (w < 100 || h < 60) return null;
  const V = upLines(Z, w, h); if (!V.length || V[0][0] > w * 0.02) V.unshift([0, 0]); if (V[V.length - 1][1] < w * 0.98) V.push([w - 1, w - 1]);
  const cols = []; for (let i = 0; i + 1 < V.length; i++) { const x0 = V[i][1] + 3, x1 = V[i + 1][0] - 2, cw = x1 - x0; if (cw < w * 0.025) continue;
    const R = rules(h, cw, (y, x) => Z[y * w + x0 + x], 0.75); if (!R.length || R[0][0] > h * 0.02) R.unshift([0, 0]); if (R[R.length - 1][1] < h * 0.98) R.push([h - 1, h - 1]);
    const cells = []; for (let j = 0; j + 1 < R.length; j++) { const y0 = R[j][1] + 2, y1 = R[j + 1][0] - 1; if (y1 - y0 < 12) continue; let l = cw, r = 0; for (let x = 2; x < cw - 2; x++) { let c = 0; for (let y = y0 + 2; y < y1 - 2; y++) c += B[y * w + x0 + x]; if (c > 1) { if (x < l) l = x; r = x; } } cells.push({x0, y0, x1, y1, ink: Math.max(0, r - l)}); }
    const s = cells.map(c => c.ink).sort((a, b) => a - b); cols.push({cells, wide: s[s.length >> 1] || 0, x0, x1}); }
  const most = Math.max(0, ...cols.map(c => c.cells.length)); if (most < 3) return null;
  // a real list has rows of one height in several columns; a desk's grain or a shadow has not
  const H = cols.flatMap(c => c.cells.map(z => z.y1 - z.y0)).sort((a, b) => a - b), mid = H[H.length >> 1];
  // a line too faint to be seen leaves two rows in one cell: it is cut back into rows of the usual height
  cols.forEach(c => { c.cells = c.cells.flatMap(z => { const k = Math.round((z.y1 - z.y0) / mid); return k < 2 || k > 15 || z.y1 - z.y0 < mid * 1.7 ? [z] : Array.from({length: k}, (_, i) => ({...z, y0: Math.round(z.y0 + (z.y1 - z.y0) * i / k), y1: Math.round(z.y0 + (z.y1 - z.y0) * (i + 1) / k)})); }); });
  const even = H.filter(v => Math.abs(v - mid) < mid * 0.3).length * (cols.length > 1 ? 1 : 0.2);
  return {flat, w, h, n: even, cols: cols.reverse()};   // right to left, as the list is read
}
function crop(T, c, pad, k) { const cw = c.x1 - c.x0, ch = c.y1 - c.y0, a = canvas(cw + pad * 2, ch + pad * 2), x = a.getContext("2d"), im = x.createImageData(cw, ch); for (let y = 0, j = 0; y < ch; y++) for (let i = 0; i < cw; i++, j += 4) { const v = T.flat[(c.y0 + y) * T.w + c.x0 + i]; im.data[j] = im.data[j + 1] = im.data[j + 2] = v; im.data[j + 3] = 255; }
  x.fillStyle = "#fff"; x.fillRect(0, 0, a.width, a.height); x.putImageData(im, pad, pad); if (k === 1) return a; const z = canvas(Math.round(a.width * k), Math.round(a.height * k)), t = z.getContext("2d"); t.imageSmoothingQuality = "high"; t.drawImage(a, 0, 0, z.width, z.height); return z; }

/* ---------- the reader ---------- */
let boot = null;
const script = u => new Promise((ok, no) => { const s = document.createElement("script"); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("lib")); }; document.head.appendChild(s); });
const reader = () => boot || (boot = (async () => { if (!root.Tesseract) await script(LIB + "tesseract.min.js"); return root.Tesseract.createWorker("ara", 1, {workerPath: LIB + "worker.min.js", corePath: LIB + "tesseract-core-simd-lstm.wasm.js", langPath: LIB.slice(0, -1), workerBlobURL: false, cacheMethod: "none"}); })().catch(e => { boot = null; throw new Error("lib"); }));
P.close = async () => { const b = boot; boot = null; if (b) try { (await b).terminate(); } catch (e) {} };
// a doubtful reading is tried again at other sizes; the one with fewer unknown words wins, then the surer one
const doubt = d => { const n = P.clean(d.text), w = n ? n.split(" ").length : 0; return P.check(n).length * 40 + (w < 2 ? 80 : w < 3 ? 25 : 0) + (100 - d.confidence); };
async function careful(W, T, c) { let best = null; const h = c.y1 - c.y0; for (const px of [64, 44, 88, 34]) { const {data} = await W.recognize(crop(T, c, 12, Math.max(0.5, Math.min(3, px / h)))); if (!best || doubt(data) < doubt(best)) best = data; if (doubt(best) < 22) break; } return best; }
// a list is evenly spaced: where the reader skipped a line, the empty place between its neighbours is read by itself
function fill(L) { if (L.length < 5) return L; const y = l => (l.bbox.y0 + l.bbox.y1) / 2, g = L.slice(1).map((l, i) => y(l) - y(L[i])).sort((a, b) => a - b), m = g[g.length >> 1], out = [L[0]];
  for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], k = Math.round((y(b) - y(a)) / m) - 1; if (k > 0 && k < 4 && !P.isHead(a.text)) for (let j = 1; j <= k; j++) { const c = y(a) + (y(b) - y(a)) * j / (k + 1); out.push({text: "", confidence: 0, gap: 1, bbox: {x0: Math.min(a.bbox.x0, b.bbox.x0), x1: Math.max(a.bbox.x1, b.bbox.x1), y0: Math.round(c - m / 2), y1: Math.round(c + m / 2)}}); } out.push(b); }
  return out; }
const row = (t, conf, img) => { const n = P.clean(t), w = n.split(" ").length, k = P.check(n); return {n, img, tips: k.filter(x => x.tip), bad: conf < 75 || w < 2 || k.length > 0}; };

// quarter turns to the right
function turn({g, w, h}, k) { if (!k) return {g, w, h}; const W = k % 2 ? h : w, H = k % 2 ? w : h, o = new Uint8Array(W * H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = k === 1 ? h - 1 - y : k === 2 ? w - 1 - x : y, Y = k === 1 ? x : k === 2 ? h - 1 - y : w - 1 - x; o[Y * W + X] = g[y * w + x]; } return {g: o, w: W, h: H}; }
// how well the middle of the page reads in Arabic: the share of its words that are common names or heading words, and how many there are
async function reads(W, G) { const {flat} = ink(G), F = {flat, w: G.w, h: G.h}, c = {x0: Math.round(G.w * 0.08), x1: Math.round(G.w * 0.92), y0: Math.round(G.h * 0.35), y1: Math.round(G.h * 0.6)}, {data} = await W.recognize(crop(F, c, 8, Math.min(1, 1300 / (c.x1 - c.x0)))), w = norm(P.clean(data.text)).split(" ").filter(x => x.length > 2), hit = w.filter(x => NAMES.has(x) || HEAD.has(x)).length; return {hit, part: w.length ? hit / w.length : 0}; }
const nameCol = T => { const m = Math.max(...T.cols.map(c => c.cells.length)); let col = 0; T.cols.forEach((c, i) => { if (c.cells.length >= m * 0.6 && c.wide > T.cols[col].wide || T.cols[col].cells.length < m * 0.6) col = i; }); return col; };
// the same for a ruled table: six cells of the column that looks like the names
async function readsT(W, T) { const L = T.cols[nameCol(T)].cells.filter(c => c.ink >= 20), S = [...new Set([0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map(p => L[Math.floor(p * L.length)]).filter(Boolean))]; let hit = 0, n = 0; for (const c of S) { if (c.y1 - c.y0 > (c.x1 - c.x0) * 1.2) continue; const {data} = await W.recognize(crop(T, c, 12, Math.max(0.5, Math.min(4, 64 / (c.y1 - c.y0))))), w = norm(P.clean(data.text)).split(" ").filter(x => x.length > 2); n += w.length; hit += w.filter(x => NAMES.has(x) || HEAD.has(x)).length; } return {hit, part: n ? hit / n : 0}; }
// the page as it should be read: kept as it is when it reads well; otherwise the turn that reads best, if it is clearly better
async function upright(W, G) { const L = [0, 1, 3, 2].map(k => { const g = turn(G, k); return {k, G: g, T: k === 2 ? 0 : table(g)}; }), any = L.some(z => z.T); if (!L[0].T) { await W.setParameters({tessedit_pageseg_mode: "6"}); const r = await reads(W, G); if (r.hit >= 6 && r.part >= 0.45) return L[0]; }   // an unruled list, upright
  L[3].T = L[0].T ? table(L[3].G) : null; let best = null;
  for (const z of L) { if (any && !z.T) continue; await W.setParameters({tessedit_pageseg_mode: z.T ? "7" : "6"}); const r = z.T ? await readsT(W, z.T) : await reads(W, z.G); z.n = r.hit * r.part; if (!best || z.n > (best.k ? best.n : best.n * 1.3 + 0.5)) best = z; if (r.hit >= 5 && r.part >= 0.6) break; }
  return best; }

P.read = async (file, step, want) => {
  step && step(0, 0); const [G0, W] = await Promise.all([gray(file).catch(() => { throw new Error("image"); }), reader()]), up = await upright(W, G0), G = up.G, T = up.T, rows = [];
  if (T) {
    const col = want != null && T.cols[want] ? want : nameCol(T);
    const cells = T.cols[col].cells; await W.setParameters({tessedit_pageseg_mode: "7"});
    for (let i = 0; i < cells.length; i++) { step && step(i + 1, cells.length); const c = cells[i]; if (c.ink < 20) continue;
      const data = await careful(W, T, c); if (!i && P.isHead(data.text)) continue; rows.push(row(data.text, data.confidence, crop(T, c, 0, 1).toDataURL("image/jpeg", 0.8))); }   // an unread cell stays, empty and marked, beside its picture: no student is dropped in silence
    if (rows.length) return {rows, cols: T.cols.length, col, turn: up.k};
  }
  const {flat} = ink(G), F = {flat, w: G.w, h: G.h}; await W.setParameters({tessedit_pageseg_mode: "4"}); step && step(1, 1);
  const {data} = await W.recognize(crop(F, {x0: 0, y0: 0, x1: G.w, y1: G.h}, 0, 1), {}, {blocks: true, text: true});
  const L = fill((data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).filter(l => (l.text.match(/[\u0621-\u064A]/g) || []).length > 3).sort((a, b) => a.bbox.y0 - b.bbox.y0)); await W.setParameters({tessedit_pageseg_mode: "7"});
  for (let i = 0; i < L.length; i++) { step && step(i + 1, L.length); const l = L[i], x = l.bbox; if (P.isHead(l.text)) continue;
    const c = {x0: Math.max(0, x.x0 - 4), y0: Math.max(0, x.y0 - 4), x1: Math.min(G.w, x.x1 + 4), y1: Math.min(G.h, x.y1 + 4)}; let d = l; if (doubt(l) >= 22) { const t = await careful(W, F, c); if (doubt(t) < doubt(l)) d = t; }
    const r = row(d.text, d.confidence, crop(F, c, 0, 1).toDataURL("image/jpeg", 0.8)); if (r.n) rows.push(r); }
  return {rows, cols: 0, col: 0, turn: up.k};
};

/* ---------- a mark sheet: the names and every column of numbers beside them ----------
   sheet(file, onStep) → {rows: [{n, img, bad}], cols: [{h, v: [{m, img, bad}]}]}. A number is read at two sizes: when the readings differ, or a
   place holds ink that is no number, it is marked for the teacher to look at beside its own picture. An empty place stays empty. */
P.num = s => { const m = String(s || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,،]/g, ".").replace(/[^\d.]/g, "").replace(/^\.+|\.+$/g, ""); return /^\d{1,3}(\.\d{1,2})?$/.test(m) ? +m : null; };
async function number(W, T, c) { const got = [], h = c.y1 - c.y0;
  for (const px of [48, 72, 36]) { const {data} = await W.recognize(crop(T, c, 14, Math.max(0.5, Math.min(3, px / h)))), m = P.num(data.text); if (m !== null && data.confidence > 40) { if (got.some(g => g.m === m)) return {m, bad: false}; got.push({m, c: data.confidence}); } }
  got.sort((a, b) => b.c - a.c); return {m: got.length ? got[0].m : null, bad: true}; }
// The digits ٠١٢٣٤٥٦٧٨٩ are few plain shapes that the reader's own data mixes up with 0-9, so they are compared with their drawings in
// the device's fonts. blobs: the separate pieces of ink in a cell, from left to right
function blobs(T, c) {
  const w = c.x1 - c.x0, h = c.y1 - c.y0, b = new Uint8Array(w * h), seen = new Uint8Array(w * h), out = []; let lo = 255; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lo = Math.min(lo, T.flat[(c.y0 + y) * T.w + c.x0 + x]); const cut = Math.min(185, (lo + 245) / 2);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) b[y * w + x] = T.flat[(c.y0 + y) * T.w + c.x0 + x] < cut ? 1 : 0;
  for (let s = 0; s < b.length; s++) { if (!b[s] || seen[s]) continue; const st = [s], P1 = []; seen[s] = 1; let x0 = w, x1 = 0, y0 = h, y1 = 0; while (st.length) { const p = st.pop(), x = p % w, y = (p - x) / w; P1.push(p); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (b[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
    const W1 = x1 - x0 + 1, H1 = y1 - y0 + 1, edge = (y0 <= 3 || y1 >= h - 4) && H1 < 6 || (x0 <= 3 || x1 >= w - 4) && W1 < 6; if (P1.length < 8 || edge) continue;
    const m = new Uint8Array(W1 * H1); P1.forEach(p => { const x = p % w; m[((p - x) / w - y0) * W1 + x - x0] = 1; }); out.push({x0, x1, y0, y1, w: W1, h: H1, n: P1.length, m}); }
  return out.sort((a, z) => a.x0 - z.x0); }
const GW = 14, GH = 20;
// a shape in a fixed grid, its proportions kept, softened so that a pixel's shift matters little
function grid(o) { const g = new Float32Array(GW * GH), k = Math.min(GW / o.w, GH / o.h), dx = (GW - o.w * k) / 2, dy = (GH - o.h * k) / 2, cnt = new Float32Array(GW * GH); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { let s = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const X = Math.floor((x + (i + .5) / 3 - dx) / k), Y = Math.floor((y + (j + .5) / 3 - dy) / k); if (X >= 0 && Y >= 0 && X < o.w && Y < o.h) s += o.m[Y * o.w + X]; } cnt[y * GW + x] = s / 9; }
  let q = 0, mean = 0; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { let s = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j, f = i || j ? (i && j ? .5 : .75) : 1; n += f; if (X >= 0 && Y >= 0 && X < GW && Y < GH) s += f * cnt[Y * GW + X]; } g[y * GW + x] = s / n; mean += s / n; } mean /= g.length; for (let i = 0; i < g.length; i++) { g[i] -= mean; q += g[i] * g[i]; } q = Math.sqrt(q) || 1; for (let i = 0; i < g.length; i++) g[i] /= q; return g; }
let SHAPES = null;
function shapes() { if (SHAPES) return SHAPES; SHAPES = []; const S = 90, c = canvas(S * 2, S * 2), x = c.getContext("2d", {willReadFrequently: true});
  for (const f of ["Arial", "Tahoma", "'Times New Roman'", "'Segoe UI'", "Calibri", "'IBM Plex Sans Arabic'", "'Noto Naskh Arabic'", "'Noto Sans Arabic'", "'Geeza Pro'", "sans-serif", "serif"]) for (const b of [400, 700]) "١٢٣٤٥٦٧٨٩".split("").forEach((ch, i) => { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000"; x.font = `${b} ${S}px ${f}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ch, S, S);
    const d = x.getImageData(0, 0, c.width, c.height).data, flat = new Uint8Array(c.width * c.height); for (let k = 0; k < flat.length; k++) flat[k] = d[k * 4]; const B = blobs({flat, w: c.width}, {x0: 0, y0: 0, x1: c.width, y1: c.height}); if (B.length === 1) { const g = grid(B[0]); if (!SHAPES.some(s => s.d === i + 1 && s.r === B[0].w / B[0].h && s.g[60] === g[60])) SHAPES.push({d: i + 1, r: B[0].w / B[0].h, g}); } });
  return SHAPES; }
// tall = the usual height of a digit on this sheet: what is much smaller is ٠ or the decimal mark
function eastern(T, c, tall) { const B = blobs(T, c).filter(o => o.h < tall * 1.9); if (!B.length) return {m: null, bad: true, s: 0}; let s = "", bad = false, sum = 0;
  const cy = o => (o.y0 + o.y1) / 2, low = (o, i) => { const R = B.filter((b, j) => j !== i && b.h >= tall * .62); return R.length && cy(o) - R.reduce((a, b) => a + cy(b), 0) / R.length > tall * .2; };
  B.forEach((o, i) => { if (i > 0 && i < B.length - 1 && !s.includes(".") && o.w < tall * .6 && o.h < tall && low(o, i)) { s += "."; sum += .8; return; }
    if (o.h < tall * .62 && o.w < tall * .62) { s += "0"; if (o.w > o.h * 2.2 || o.h > o.w * 1.8) bad = true; sum += .8; return; }
    const g = grid(o), r = o.w / o.h, best = {}; for (const q of shapes()) { let v = 0; for (let k = 0; k < g.length; k++) v += g[k] * q.g[k]; v -= Math.min(.25, Math.abs(Math.log(r / q.r)) * .15); if (!(best[q.d] >= v)) best[q.d] = v; }
    const L = Object.entries(best).sort((a, z) => z[1] - a[1]); s += L[0][0]; sum += L[0][1]; if (L[0][1] < .62 || L[0][1] - L[1][1] < .06) bad = true; });
  const m = P.num(s); return {m, bad: bad || m === null, s: sum / B.length}; }
const running = v => v.length < 3 ? 0 : v.filter((m, j) => m !== null && (m === j + 1 || (j && v[j - 1] !== null && m === v[j - 1] + 1))).length / v.length;
P.sheet = async (file, step) => {
  step && step(0, 0); const [G, W] = await Promise.all([gray(file).catch(() => { throw new Error("image"); }), reader()]); await W.setParameters({tessedit_char_whitelist: ""}); const T = (await upright(W, G)).T;
  if (!T || T.cols.length < 2) throw new Error("table");
  const most = Math.max(...T.cols.map(c => c.cells.length)); let nc = 0; T.cols.forEach((c, i) => { if (c.cells.length >= most * 0.6 && (c.wide > T.cols[nc].wide || T.cols[nc].cells.length < most * 0.6)) nc = i; });
  const pic = c => crop(T, c, 0, 1).toDataURL("image/jpeg", 0.8), rows = [], C = [], N = T.cols[nc].cells, total = N.length * T.cols.length; let k = 0, top = null;
  await W.setParameters({tessedit_pageseg_mode: "7", tessedit_char_whitelist: ""});
  for (const c of N) { step && step(++k, total); if (c.ink < 20) continue; const d = await careful(W, T, c); if (!rows.length && P.isHead(d.text)) { top = c; continue; } const r = row(d.text, d.confidence, ""); if (r.n) rows.push({...r, img: pic(c), c}); }
  const beside = (col, c) => col.cells.find(x => { const a = Math.max(x.y0, c.y0), z = Math.min(x.y1, c.y1); return z - a > (c.y1 - c.y0) * 0.5; });
  const others = T.cols.map((col, i) => ({col, i, cs: rows.map(r => { const c = beside(col, r.c); return c && c.ink >= 3 ? c : null; })})).filter(o => o.i !== nc && o.cs.some(Boolean));
  const hs = others.flatMap(o => o.cs.filter(Boolean).flatMap(c => blobs(T, c).map(b => b.h))).sort((a, b) => a - b), tall = hs[Math.floor(hs.length * .7)] || 20;
  const east = o => o.cs.map(c => c ? eastern(T, c, tall) : {m: null, bad: false, s: 0}), west = async o => { await W.setParameters({tessedit_char_whitelist: "0123456789."}); const v = []; for (const c of o.cs) { step && step(Math.min(++k, total), total); if (!c) { v.push({m: null, bad: false}); continue; } const x = await number(W, T, c); if (Number.isInteger(x.m) && blobs(T, c).some((b, i, L) => i && i < L.length - 1 && b.h < tall * .4)) x.bad = true;   // a decimal point that was not read
    v.push(x); } return v; };
  // which digits the sheet is written in: the serial column (1, 2, 3 …) tells; without one, both readings are weighed and all is marked for a look
  others.forEach(o => { o.e = east(o); }); let kind = others.some(o => running(o.e.map(x => x.m)) >= .7) ? "e" : ""; if (!kind) { for (const o of others) { o.w = await west(o); if (running(o.w.map(x => x.m)) >= .7) { kind = "w"; break; } } }
  const sure = !!kind; if (!kind) { const f = L => { const v = L.flat().filter(x => x.m !== null); return v.filter(x => !x.bad).length; }; kind = f(others.map(o => o.e)) > f(others.map(o => o.w)) ? "e" : "w"; }
  for (const o of others) { const v = kind === "e" ? o.e : o.w || await west(o); let h = ""; const n = v.filter(x => x.m !== null).length; if (!n || running(v.map(x => x.m)) >= .7 && !C.serial) { if (n) C.serial = 1; continue; } if (n < Math.min(3, rows.length * .2)) continue;
    const hc = top && beside(o.col, top); if (hc && hc.ink > 8) { await W.setParameters({tessedit_char_whitelist: ""}); h = (await careful(W, T, hc)).text.replace(/[\u200e\u200f]/g, "").replace(/\s+/g, " ").trim().slice(0, 60); }
    C.push({h, v: v.map((x, j) => ({m: x.m, bad: x.bad || !sure && x.m !== null, img: o.cs[j] ? pic(o.cs[j]) : ""}))}); }
  await W.setParameters({tessedit_char_whitelist: ""});
  return {rows: rows.map(({c, ...r}) => r), cols: [...C], kind, sure};
};

/* ---------- a real Excel file (.xlsx), right to left, written here without a library ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
function zip(files) {
  const E = new TextEncoder(), out = [], dir = []; let at = 0, dl = 0;
  const rec = (sig, n) => { const v = new DataView(new ArrayBuffer(n)); v.setUint32(0, sig, true); return v; };
  Object.entries(files).forEach(([name, s]) => { const nb = E.encode(name), b = E.encode(s), c = CRC(b), l = rec(0x04034b50, 30), d = rec(0x02014b50, 46);
    l.setUint16(4, 20, true); l.setUint16(6, 0x800, true); l.setUint16(12, 0x21, true); l.setUint32(14, c, true); l.setUint32(18, b.length, true); l.setUint32(22, b.length, true); l.setUint16(26, nb.length, true);
    d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint16(14, 0x21, true); d.setUint32(16, c, true); d.setUint32(20, b.length, true); d.setUint32(24, b.length, true); d.setUint16(28, nb.length, true); d.setUint32(42, at, true);
    out.push(l.buffer, nb, b); dir.push(d.buffer, nb); at += 30 + nb.length + b.length; dl += 46 + nb.length; });
  const n = Object.keys(files).length, e = rec(0x06054b50, 22); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, dl, true); e.setUint32(16, at, true); return new Blob([...out, ...dir, e.buffer], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
P.xlsx = (rows, widths, name = "قائمة الطلبة") => {
  const x = s => String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c])), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = "http://schemas.openxmlformats.org/", S = M + "spreadsheetml/2006/main", R = M + "officeDocument/2006/relationships", A = i => String.fromCharCode(65 + i), end = A(rows[0].length - 1) + rows.length;
  return zip({"[Content_Types].xml": `${H}<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `${H}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${H}<workbook xmlns="${S}" xmlns:r="${R}"><sheets><sheet name="${x(name).slice(0, 31)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${H}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${H}<styleSheet xmlns="${S}"><fonts count="2"><font><sz val="12"/><name val="Arial"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B4F6C"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf borderId="1" applyBorder="1"/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    "xl/worksheets/sheet1.xml": `${H}<worksheet xmlns="${S}"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((r, j) => `<row r="${j + 1}">${r.map((v, i) => typeof v === "number" ? `<c r="${A(i)}${j + 1}" s="1"><v>${v}</v></c>` : `<c r="${A(i)}${j + 1}" s="${j ? 1 : 2}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`).join("")}</row>`).join("")}</sheetData><autoFilter ref="A1:${end}"/></worksheet>`});
};
P.save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
root.ROLLPHOTO = P;
})(typeof window !== "undefined" ? window : globalThis);
