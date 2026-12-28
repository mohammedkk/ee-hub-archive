// assets/account-link.gs: who gets an exam account opened or confirmed. Run: node tests/account-link.test.cjs
const fs = require("fs"), path = require("path"), assert = require("assert"), crypto = require("crypto");
const src = fs.readFileSync(path.join(__dirname, "../assets/account-link.gs"), "utf8");
function world(site, exam) {   // accounts by email: {localId, email, emailVerified, password}
  const DB = {"ee-hub-59690": site, "exam-test2026": exam}, log = [], res = (c, o) => ({getResponseCode: () => c, getContentText: () => JSON.stringify(o)});
  const UrlFetchApp = {fetch(u, o) { const b = JSON.parse(o.payload), adm = u.match(/projects\/([\w-]+)\/(.+)$/);
    if (adm) { assert(o.headers.Authorization); const L = DB[adm[1]]; 
      if (adm[2] === "accounts:lookup") return res(200, {users: L.filter(x => b.email.includes(x.email.toLowerCase()))});
      log.push([adm[1], adm[2], b.email || b.localId, Object.keys(b).join()]);
      if (adm[2] === "accounts") { L.push({localId: "new", ...b}); return res(200, {}); }
      Object.assign(L.find(x => x.localId === b.localId), b); return res(200, {}); }
    const p = u.includes("AIzaSyDAB8") ? "ee-hub-59690" : "exam-test2026";
    if (u.includes("signInWithPassword")) return DB[p].some(x => x.email.toLowerCase() === b.email && x.password === b.password) ? res(200, {}) : res(400, {});
    const m = b.idToken.split("|"); if (m[0] !== p) return res(400, {}); return res(200, {users: DB[p].filter(x => x.localId === m[1])}); }};
  const props = {SECRET: "k"}, f = new Function("UrlFetchApp", "PropertiesService", "ScriptApp", "LockService", "Utilities", "ContentService", "console", src + "\nreturn {link_, pass_};");
  const api = f(UrlFetchApp, {getScriptProperties: () => ({getProperty: k => props[k]})}, {getOAuthToken: () => "o"}, {getScriptLock: () => ({waitLock() {}, releaseLock() {}})},
    {computeHmacSha256Signature: (t, k) => crypto.createHmac("sha256", k).update(t).digest(), base64EncodeWebSafe: b => Buffer.from(b).toString("base64url")}, {}, console);
  return {...api, log, site, exam};
}
const S = "ee-hub-59690|", X = "exam-test2026|", a = (id, v, email = "s@x.com", o = {}) => ({localId: id, email, emailVerified: v, ...o});
const T = (n, f) => { f(); console.log("ok  " + n); };
T("confirmed in the portal, no exam account: made, confirmed, no email", () => { const w = world([a("s", true)], []), r = w.link_(S + "s", ""); assert(r.ok && r.pw === w.pass_("s@x.com") && w.exam[0].emailVerified && w.exam[0].password === r.pw); });
T("confirmed in the portal, exam account waiting for its email: confirmed, password kept", () => { const w = world([a("s", true)], [a("x", false, "s@x.com", {password: "mine"})]), r = w.link_(S + "s", X + "x"); assert(r.ok && !r.pw && w.exam[0].emailVerified && w.exam[0].password === "mine"); });
T("confirmed in the exam system only, both sign-ins here: portal confirmed", () => { const w = world([a("s", false)], [a("x", true)]), r = w.link_(S + "s", X + "x"); assert(r.ok && r.site && w.site[0].emailVerified); });
T("second device: same password, nothing reset", () => { const w = world([a("s", true)], []); w.link_(S + "s", ""); w.log.length = 0; const r = w.link_(S + "s", ""); assert(r.pw && w.log.length === 0); });
T("someone took the address in the exam system first: their password stops working", () => { const w = world([a("s", true)], [a("x", false, "s@x.com", {password: "thief"})]), r = w.link_(S + "s", ""); assert(r.ok && w.exam[0].password !== "thief"); });
T("portal email not confirmed: refused, even when the real owner confirmed in the exam system", () => { const w = world([a("s", false)], [a("x", true)]), r = w.link_(S + "s", ""); assert(!r.ok && r.why === "mail" && !w.log.length && !w.site[0].emailVerified); });
T("exam sign-in of another person is ignored", () => { const w = world([a("s", false)], [a("x", true, "other@x.com")]), r = w.link_(S + "s", X + "x"); assert(!r.ok && !w.log.length); });
T("no token, forged token, exam token used as a portal one", () => { const w = world([a("s", true)], [a("x", true)]); for (const t of ["", "bad|s", X + "x"]) assert(!w.link_(t, "").ok); assert(!w.log.length); });
T("the developer's account is never opened this way", () => { const w = world([a("s", true, "mhmdhmazahkut@gmail.com")], [a("x", true, "mhmdhmazahkut@gmail.com")]), r = w.link_(S + "s", ""); assert(!r.ok && !w.log.length); });

// completeAll: one registration is enough, without waiting for the person's next visit
T("every confirmed portal account gets its exam account and page; the unconfirmed and the developer do not; nothing is written over", () => {
  const site = [a("s1", true, "ali.k@x.com", {displayName: "Ali", createdAt: "1700000000000", lastLoginAt: "1700000001000"}), a("s2", false, "no@x.com"), a("s3", true, "mhmdhmazahkut@gmail.com"), a("s4", true, "old@x.com"), a("s5", true, "taken@x.com")], exam = [a("xold", true, "old@x.com"), a("xtak", true, "taken@x.com")];
  const docs = {"profiles/xold": {name: "keep"}, "approved/ali.k@x.com": {name: "علي كريم", stage: "الأولى", section: "أ"}, "handles/taken": {uid: "someone"}}, props = {SECRET: "k"}, res = (c, o) => ({getResponseCode: () => c, getContentText: () => JSON.stringify(o)}); let made = 0;
  const V = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.stringValue ?? v.timestampValue]));
  const Fetch = {fetch(u, o) { const auth = u.match(/projects\/([\w-]+)\/accounts(:batchGet)?/); if (u.includes("identitytoolkit") && auth) { const L = auth[1] === "exam-test2026" ? exam : site; if (auth[2]) return res(200, {users: L}); const b = JSON.parse(o.payload), n = {localId: "new" + (++made) + "accountid", ...b}; L.push(n); return res(200, n); }
    if (u.endsWith(":commit")) { const W = JSON.parse(o.payload).writes.map(w => [w.update.name.split("/documents/")[1], V(w.update.fields)]); if (W.some(([k]) => docs[k])) return res(409, {}); W.forEach(([k, v]) => { docs[k] = v; }); return res(200, {}); }
    const k = decodeURIComponent(u.split("/documents/")[1]), d = docs[k]; return d ? res(200, {fields: Object.fromEntries(Object.entries(d).map(([a, b]) => [a, {stringValue: b}]))}) : res(404, {}); }};
  const api = new Function("UrlFetchApp", "PropertiesService", "ScriptApp", "LockService", "Utilities", "ContentService", "console", src + "\nreturn {completeAll};")(Fetch, {getScriptProperties: () => ({getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }})}, {getOAuthToken: () => "o"}, {}, {computeHmacSha256Signature: (t, k) => crypto.createHmac("sha256", k).update(t).digest(), base64EncodeWebSafe: b => Buffer.from(b).toString("base64url")}, {}, {log() {}, error(e) { throw new Error(e); }});
  const n = api.completeAll(), p = docs["profiles/new1accountid"]; assert.deepEqual([n.accounts, n.pages, n.unconfirmed, n.failed], [1, 2, 1, 0]); assert(p.name === "علي كريم" && p.role === "stu" && p.stage === "الأولى" && p.handle === "ali.k" && docs["handles/ali.k"].uid === "new1accountid");
  assert(docs["profiles/xold"].name === "keep" && docs["profiles/xtak"].handle !== "taken" && docs["handles/taken"].uid === "someone"); const m = api.completeAll(); assert(m.accounts === 0 && m.pages === 0); });

