/* /privacy/: a signed-in person downloads a readable copy of what the portal keeps about them, or asks for the account to be deleted.
   Reads only the person's own records, with the rules that already let them; the request reaches the developer's alerts inside the site. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id), box = $("pv-act"); if (!box) return;
  const bi = (a, e) => `<span lang="ar">${a}</span><span lang="en">${e}</span>`;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const low = s => String(s || "").trim().toLowerCase();
  const val = v => v == null ? "" : v.toDate ? v.toDate().toLocaleString("en-GB", {timeZone: "Asia/Baghdad"}) : Array.isArray(v) ? v.map(val).join("، ") : typeof v === "object" ? Object.entries(v).map(([k, x]) => k + ": " + val(x)).join(" · ") : String(v);
  // [Arabic title, reader]; a part that cannot be read is named in the file instead of being left out silently
  async function collect(u) {
    const d = firebase.app().firestore(), em = low(u.email), me = d.collection("users").doc(u.uid); let x = null, xu = null;
    try { const a = firebase.app("exam"); xu = a.auth().currentUser; x = a.firestore(); } catch (e) {}
    const one = r => r.get().then(s => s.exists ? [[s.id, s.data()]] : []), many = q => q.get().then(s => s.docs.map(k => [k.id, k.data()]));
    const parts = [["الحساب في البوابة", () => one(me)], ["تقدّمي في المختبرات", () => many(me.collection("progress"))], ["ملاحظاتي", () => many(me.collection("notes"))], ["وقت استخدام المحاكيات", () => many(me.collection("usage"))], ["قائمة المراجعة الذكية", () => many(me.collection("review"))],
      ["توثيق الهاتف", () => one(d.collection("phones").doc(u.uid))], ["الرصيد", () => one(d.collection("credits").doc(em))]];
    if (x && xu) parts.push(["الملف الشخصي", () => one(x.collection("profiles").doc(xu.uid))], ["الرقم الجامعي", () => one(x.collection("profilePrivate").doc(xu.uid))], ["سجل التوثيق", () => one(x.collection("approved").doc(em))],
      ["درجات الامتحانات", () => many(x.collection("examResults").doc(xu.uid).collection("r"))], ["درجات الاختبارات الورقية", () => many(x.collection("paperMarks").doc(em).collection("r"))]);
    return Promise.all(parts.map(async ([t, f]) => { try { return [t, await f()]; } catch (e) { return [t, null]; } }));
  }
  const page = (u, P) => `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>بياناتي في بوابة الهندسة الكهربائية</title><style>body{font:16px/1.7 Tahoma,sans-serif;max-width:900px;margin:24px auto;padding:0 16px}table{width:100%;border-collapse:collapse;margin:8px 0 18px}td,th{border:1px solid #bbb;padding:6px 8px;text-align:start;vertical-align:top;overflow-wrap:anywhere}th{width:30%;background:#f3f6f8}</style>
<h1>بياناتي في بوابة الهندسة الكهربائية</h1><p>${esc(u.email)} · ${esc(new Date().toLocaleString("en-GB", {timeZone: "Asia/Baghdad"}))}</p>${P.map(([t, rows]) => `<h2>${esc(t)}</h2>${rows === null ? "<p>تعذّرت قراءة هذا الجزء الآن. أعد المحاولة وأنت متصل بالإنترنت.</p>" : !rows.length ? "<p>لا توجد بيانات.</p>"
    : rows.map(([id, r]) => `<table><tr><th>السجل</th><td>${esc(id)}</td></tr>${Object.entries(r).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(val(v))}</td></tr>`).join("")}</table>`).join("")}`).join("")}</html>`;
  function draw(u) {
    if (!u) { box.innerHTML = `<p>${bi("سجّل الدخول لتنزيل نسخة من بياناتك أو طلب حذف حسابك.", "Sign in to download a copy of your data or ask for your account to be deleted.")}</p><a class="tbtn" href="/login.html?next=/privacy/">${bi("تسجيل الدخول", "Sign in")}</a>`; return; }
    box.innerHTML = `<p>${bi("الحساب:", "Account:")} <b dir="ltr">${esc(u.email)}</b></p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="tbtn" type="button" id="pv-dl">⬇️ ${bi("تنزيل نسخة من بياناتي", "Download a copy of my data")}</button>
      <button class="tbtn ghost" type="button" id="pv-del">🗑️ ${bi("طلب حذف الحساب", "Ask to delete my account")}</button></div><p id="pv-msg" role="status" aria-live="polite"></p>`;
    const say = h => { $("pv-msg").innerHTML = h; };
    $("pv-dl").onclick = async e => { const b = e.currentTarget; b.disabled = true; say("⏳ " + bi("يجري التجهيز…", "Preparing…"));
      try { const P = await collect(u), a = document.createElement("a"), miss = P.filter(p => p[1] === null).length; a.href = URL.createObjectURL(new Blob([page(u, P)], {type: "text/html;charset=utf-8"})); a.download = "my-data.html"; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        say("✅ " + bi("نُزّل الملف my-data.html.", "my-data.html was downloaded.") + (miss ? " ⚠️ " + bi(`تعذّرت قراءة ${miss} من الأجزاء، وهي مذكورة في الملف.`, `${miss} part(s) could not be read; the file names them.`) : "")); }
      catch (x) { say("⚠️ " + bi("تعذّر تجهيز الملف. تحقق من الاتصال ثم أعد المحاولة.", "The file could not be prepared. Check your connection and try again.")); }
      b.disabled = false; };
    $("pv-del").onclick = async e => { const b = e.currentTarget, en = document.documentElement.dataset.lang === "en";
      if (!confirm(en ? "Ask the developer to delete your account and its data? This cannot be undone once it is carried out." : "هل تريد إرسال طلب إلى المطور لحذف حسابك وبياناته؟ لا يمكن التراجع بعد تنفيذ الحذف.")) return;
      b.disabled = true; let ok = false; try { ok = !!window.MHKA && await MHKA.send("helpask", "طلب حذف الحساب والبيانات", {force: 1}); } catch (x) {}
      say(ok ? "✅ " + bi("وصل طلبك إلى المطور. نزّل نسخة من بياناتك الآن إن كنت تحتاجها.", "Your request reached the developer. Download a copy of your data now if you need it.") : "⚠️ " + bi("لم يصل الطلب. أعد المحاولة، أو راسل المطور من عنوان البريد المذكور في هذه الصفحة.", "The request was not sent. Try again, or write to the address on this page."));
      if (!ok) b.disabled = false; };
  }
  let n = 0; const go = () => { try { firebase.app().auth().onAuthStateChanged(draw); } catch (e) { if (n++ < 40) setTimeout(go, 400); else draw(null); } };
  go();
})();
