// Protected lab manuals: read inside the site, never downloaded.
// Pages are WebP pictures encrypted with AES-GCM (manuals/ID/pNNN.bin). The key lives only in the exam
// project's Firestore (manualKeys/ID), readable by approved students, teachers and the owner. Pages are
// decrypted in memory and painted on canvases with the reader's name, email and date across them; no file,
// link or <img> address ever exists for a page, and saving, printing, copying and the context menu are off.
(() => {
  const X = window.EXAM, $ = id => document.getElementById(id), bi = X.bi, esc = X.esc;
  const low = s => (s || "").trim().toLowerCase();
  const mid = new URLSearchParams(location.search).get("m") || "";
  const body = $("mn-body"), card = h => `<div class="card">${h}</div>`;
  const ub64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));

  // ---- the developer activates every manual at once: one file with all the keys ({keys: [{id, v, k}, …]}) or several key files
  function bulk(L) {
    if (typeof EXA === "undefined") return;
    EXA.auth().onAuthStateChanged(async u => { const old = $("mn-bulk"); if (old) old.remove(); if (!u || !X.isAdmin(u)) return;
      const db = EXA.firestore(), box = document.createElement("div"); box.id = "mn-bulk"; body.prepend(box);
      const metas = Object.fromEntries((await Promise.all(L.map(m => fetch(`/manuals/${encodeURIComponent(m.id)}/meta.json`, {cache: "no-cache"}).then(r => r.json()).then(x => [m.id, x]).catch(() => null)))).filter(Boolean));
      let have = {}; try { (await db.collection("manualKeys").get()).docs.forEach(d => have[d.id] = d.data().v); } catch (e) { box.innerHTML = card(esc(e.code || String(e))); return; }
      const draw = msg => { const wait = L.filter(m => metas[m.id] && have[m.id] !== metas[m.id].v);
        box.innerHTML = card(`<h2 style="margin-top:0">🔑 ${bi("تفعيل الملازم", "Activate the manuals")}</h2><p>${wait.length ? bi(`ملازم تنتظر المفتاح: ${wait.length} من ${L.length}. اختر ملف المفاتيح الخاص بك لتفعيلها كلها مرة واحدة.`, `Waiting for a key: ${wait.length} of ${L.length}. Choose your private key file to activate them all at once.`) : "✅ " + bi(`كل الملازم مفعّلة (${L.length}).`, `All ${L.length} manuals are active.`)}</p>
          ${wait.length ? `<input type="file" id="mn-all" accept=".json,application/json" multiple aria-label="${document.documentElement.dataset.lang === "en" ? "Key file" : "ملف المفاتيح"}"><ol>${wait.map(m => `<li>${bi(esc(m.title.ar), esc(m.title.en))}</li>`).join("")}</ol>` : ""}${msg ? `<p class="msg ${msg[0]}" role="status">${msg[1]}</p>` : ""}`);
        if ($("mn-all")) $("mn-all").onchange = async e => { let n = 0, bad = 0; try { const K = []; for (const f of e.target.files) { const j = JSON.parse(await f.text()); K.push(...(Array.isArray(j.keys) ? j.keys : [j])); }
          const b = db.batch(); K.forEach(k => { const mt = metas[k.id]; if (!mt || k.v !== mt.v || !k.k) { bad++; return; } b.set(db.collection("manualKeys").doc(k.id), {k: k.k, v: k.v, title: mt.title, by: low(u.email), at: firebase.firestore.FieldValue.serverTimestamp()}); have[k.id] = k.v; n++; });
          if (n) await b.commit(); draw([bad ? "" : "ok", bi(`فُعّلت ${n} ملزمة.${bad ? ` مفاتيح لا تطابق النسخة الحالية: ${bad}.` : ""}`, `${n} activated.${bad ? ` Keys that do not match this version: ${bad}.` : ""}`)]);
        } catch (x) { draw(["err", esc(x.code || x.message || String(x))]); } }; };
      draw(); });
  }

  // ---- the list of manuals
  if (!mid) {
    fetch("/manuals/index.json", {cache: "no-cache"}).then(r => r.json()).then(L => {
      body.innerHTML = L.length ? `<div class="mn-list">${L.map(m => `<a class="card mn-item" href="?m=${encodeURIComponent(m.id)}"><b>📘 ${bi(esc(m.title.ar), esc(m.title.en))}</b><span>${bi(`${m.n} صفحة`, `${m.n} pages`)}</span></a>`).join("")}</div>`
        : card(bi("لا توجد ملازم منشورة بعد.", "No manuals yet."));
      bulk(L);
    }).catch(() => body.innerHTML = card(bi("تعذّر تحميل القائمة.", "Could not load the list.")));
    return;
  }
  if (typeof EXA === "undefined") { body.innerHTML = card(`<p class="msg err" style="margin:0">${bi("قراءة الملزمة تحتاج اتصالاً بالإنترنت.", "Reading a manual needs an internet connection.")}</p>`); return; }
  const db = EXA.firestore();
  let meta = null;
  const metaP = fetch(`/manuals/${encodeURIComponent(mid)}/meta.json`, {cache: "no-cache"}).then(r => r.ok ? r.json() : null).catch(() => null);

  EXA.auth().onAuthStateChanged(async u => {
    meta = await metaP;
    if (!meta) { body.innerHTML = card(`<p class="msg err" style="margin:0">${bi("هذه الملزمة غير موجودة.", "This manual does not exist.")}</p>`); return; }
    $("mn-title").innerHTML = bi(esc(meta.title.ar), esc(meta.title.en));
    if (!u) { body.innerHTML = ""; X.authBox($("mn-auth"), bi("الملازم للطلاب والأساتذة المعتمدين. سجّل الدخول بنفس حسابك في التطبيق.", "Manuals are for approved students and teachers. Sign in with your app account.")); return; }
    $("mn-auth").innerHTML = "";
    const g = X.examGate ? await X.examGate(u).catch(() => ({ok: true})) : {ok: true};
    if (g && !g.ok && g.why !== "notapproved") { body.innerHTML = card(`<p class="msg err" style="margin:0">${X.gateMsg(g)}</p>`); return; }
    let kd = null, denied = false;
    try { const d = await db.collection("manualKeys").doc(mid).get(); kd = d.exists ? d.data() : null; }
    catch (e) { denied = true; }
    if (X.isAdmin(u) && (!kd || kd.v !== meta.v)) return importKey(u, kd);
    if (!denied && !kd) { body.innerHTML = card(`<p class="msg err" style="margin:0">⏳ ${bi("لم يفعّل المطور هذه الملزمة بعد.", "The developer has not activated this manual yet.")}</p>`); return; }
    if (denied) { body.innerHTML = card(`<p class="msg err" style="margin-top:0">🔒 ${bi("هذه الملزمة متاحة للطلاب والأساتذة المعتمدين فقط.", "This manual is for approved students and teachers only.")}</p>
      <a class="btn" href="/account.html">${bi("اطلب الانضمام من صفحتي", "Ask to join from My page")}</a>`); return; }
    if (kd.v !== meta.v) { body.innerHTML = card(`<p class="msg err" style="margin:0">⏳ ${bi("هذه الملزمة قيد التحديث. أعد المحاولة لاحقاً.", "This manual is being updated. Try again later.")}</p>`); return; }
    read(u, kd.k);
  });

  // ---- the owner stores the key once, from the private file the build script wrote
  function importKey(u, old) {
    body.innerHTML = card(`<h2 style="margin-top:0">🔑 ${bi("تفعيل الملزمة", "Activate this manual")}</h2>
      <p class="lead">${old ? bi("نُشرت نسخة جديدة من الملزمة بمفتاح جديد.", "A new version was published with a new key.") : bi("الملزمة مرفوعة ومشفّرة، لكن مفتاحها لم يُخزَّن بعد.", "The manual is uploaded and encrypted, but its key is not stored yet.")}
      ${bi(`اختر الملف <b dir="ltr">${esc(mid)}.key.json</b> الخاص بك. يُحفظ المفتاح في قاعدة البيانات ولا يقرؤه إلا الطلاب والأساتذة المعتمدون.`, `Choose your private file <b dir="ltr">${esc(mid)}.key.json</b>. The key is stored where only approved students and teachers can read it.`)}</p>
      <input type="file" id="mn-kf" accept=".json,application/json"><p class="msg" id="mn-km" hidden></p>`);
    $("mn-kf").onchange = async e => { const m = $("mn-km"); m.hidden = false;
      try { const k = JSON.parse(await e.target.files[0].text());
        if (k.id !== mid || k.v !== meta.v || !k.k) throw new Error(bi("هذا الملف لا يطابق هذه النسخة من الملزمة.", "This file does not match this version of the manual."));
        await db.collection("manualKeys").doc(mid).set({k: k.k, v: k.v, title: meta.title, by: low(u.email), at: firebase.firestore.FieldValue.serverTimestamp()});
        m.className = "msg ok"; m.innerHTML = bi("✅ فُعّلت الملزمة.", "✅ Activated."); setTimeout(() => read(u, k.k), 600);
      } catch (x) { m.className = "msg err"; m.innerHTML = esc(x.code || x.message || String(x)); } };
  }

  // ---- the reader
  async function read(u, k64) {
    const key = await crypto.subtle.importKey("raw", ub64(k64), "AES-GCM", false, ["decrypt"]);
    const aad = new TextEncoder().encode(mid), N = meta.pages.length;
    const when = new Intl.DateTimeFormat("en-GB", {dateStyle: "medium", timeZone: "Asia/Baghdad"}).format(new Date());
    const mark = `${(u.displayName || "").trim() || low(u.email)} · ${low(u.email)} · ${when}`;
    body.innerHTML = `<div class="mn-bar"><span id="mn-pg">1 / ${N}</span><span><button class="btn ghost" type="button" id="mn-zo">−</button><button class="btn ghost" type="button" id="mn-zi">+</button></span></div>
      <div class="mn-pages" id="mn-pages">${meta.pages.map((p, i) => `<div class="mn-page" data-i="${i}" style="aspect-ratio:${p.w}/${p.h}"><canvas></canvas><span class="mn-wait">${i + 1}</span></div>`).join("")}</div>`;
    const wrap = $("mn-pages"); let zoom = 1;
    const setZoom = z => { zoom = Math.min(2.5, Math.max(0.6, z)); wrap.style.width = (zoom * 100) + "%"; };
    $("mn-zi").onclick = () => setZoom(zoom + 0.25); $("mn-zo").onclick = () => setZoom(zoom - 0.25);
    const done = new Set();
    const paint = async el => {
      const i = +el.dataset.i; if (done.has(i)) return; done.add(i);
      try {
        const enc = await fetch(`/manuals/${encodeURIComponent(mid)}/p${String(i + 1).padStart(3, "0")}.bin?v=${meta.v}`).then(r => r.arrayBuffer());
        const plain = await crypto.subtle.decrypt({name: "AES-GCM", iv: ub64(meta.pages[i].iv), additionalData: aad}, key, enc);
        const bmp = await createImageBitmap(new Blob([plain], {type: "image/webp"}));
        const c = el.querySelector("canvas"), x = c.getContext("2d"); c.width = bmp.width; c.height = bmp.height;
        x.drawImage(bmp, 0, 0); bmp.close();
        // the reader's name across the page, so any photo of it shows whose account it came from
        x.save(); x.globalAlpha = 0.14; x.fillStyle = "#0b4f6c"; x.font = `600 ${Math.round(c.width / 34)}px sans-serif`;
        x.translate(c.width / 2, c.height / 2); x.rotate(-Math.PI / 6);
        for (let y = -c.height; y < c.height; y += c.width / 5) for (let s = -c.width * 1.2; s < c.width * 1.2; s += x.measureText(mark).width + c.width / 8) x.fillText(mark, s, y);
        x.restore(); x.globalAlpha = 0.55; x.fillStyle = "#555"; x.font = `${Math.round(c.width / 70)}px sans-serif`;
        x.fillText(`${mark} · ${i + 1}/${N}`, c.width * 0.03, c.height - c.width * 0.02);
        el.querySelector(".mn-wait").remove();
      } catch (e) { done.delete(i); el.querySelector(".mn-wait").textContent = bi("تعذّر تحميل الصفحة", "Page failed to load"); }
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) paint(e.target); }), {rootMargin: "800px 0px"});
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $("mn-pg").textContent = `${+e.target.dataset.i + 1} / ${N}`; }), {threshold: 0.5});
    wrap.querySelectorAll(".mn-page").forEach(p => { io.observe(p); seen.observe(p); });
  }

  // ---- no saving, printing, copying or dragging; the pages hide while the window is in the background on a computer
  const stop = e => e.preventDefault();
  document.addEventListener("contextmenu", stop); document.addEventListener("dragstart", stop); document.addEventListener("copy", stop);
  document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && /^[spcau]$/i.test(e.key)) stop(e); if (e.key === "PrintScreen") { document.body.classList.add("mn-hide"); setTimeout(() => document.body.classList.remove("mn-hide"), 1500); } });
  if (!matchMedia("(pointer: coarse)").matches) { addEventListener("blur", () => document.body.classList.add("mn-hide")); addEventListener("focus", () => document.body.classList.remove("mn-hide")); }
})();
