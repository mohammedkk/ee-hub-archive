/* App Check for both Firebase projects (loaded right after firebase-app-compat.js on every page that uses Firebase).
   Each app the page starts, the site's ([DEFAULT], ee-hub-59690) and the exam project's ("exam", exam-test2026), proves to Firebase
   that it runs on this site, with reCAPTCHA Enterprise. Once enforcement is switched on in each project's console, a script run
   from anywhere else (even with a valid account) cannot read or write the databases.
   A project without a key here is left as it is; the exam project's key is added when it is registered in its console. */
(() => {
  "use strict";
  if (typeof firebase === "undefined" || firebase.__mhkAC) return;
  firebase.__mhkAC = true;
  const KEYS = {"ee-hub-59690": "6Lfey04uAAAAACU0aT-YsXnNDorLRRINlH2iUuBY", "exam-test2026": ""};
  const done = new Set();
  let lib = null;
  const load = () => lib || (lib = new Promise(res => {
    if (firebase.appCheck) return res(true);
    const m = [...document.scripts].map(s => s.src.match(/^https:\/\/www\.gstatic\.com\/firebasejs\/([\d.]+)\/firebase-app-compat\.js$/)).find(Boolean);
    if (!m) return res(false);
    const s = document.createElement("script"); s.src = "https://www.gstatic.com/firebasejs/" + m[1] + "/firebase-app-check-compat.js";
    s.onload = () => res(!!firebase.appCheck); s.onerror = () => res(false); document.head.appendChild(s);
  }));
  const on = app => {
    const id = app && app.options && app.options.projectId, key = KEYS[id];
    if (!key || done.has(app.name)) return;
    done.add(app.name);
    // the default app is still activated by assets/account.js on pages that load it; activating twice is caught here
    const go = () => { try { firebase.appCheck(app).activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(key), true); } catch (e) {} };
    // pages load firebase-app-check-compat.js before this file, so the app is covered before its first request
    if (firebase.appCheck) go(); else load().then(ok => { if (ok) go(); });
  };
  const init = firebase.initializeApp.bind(firebase);
  firebase.initializeApp = (...a) => { const app = init(...a); on(app); return app; };
  (firebase.apps || []).forEach(on);
})();
