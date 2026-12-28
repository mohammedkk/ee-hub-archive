/* One account for the portal and the exam system (Google Apps Script web app, runs inside the developer's own Google account).
   The two are separate Firebase projects, so each used to send its own confirmation email and ask for its own sign-in.
   Now the portal decides: the page sends the person's portal sign-in token; this script asks Google whether that token is genuine
   and its email confirmed, and only then marks the exam account with the SAME email as confirmed (making it when missing).
   It never takes an email address on trust, gives no role, and reads or writes no marks or exams.
   completeAll: every portal account with a confirmed email gets its exam-side account and its profile page by itself, once an hour. A page that
   exists is never written over.
   Setup (once): new script project, paste this file, Project settings > show appsscript.json, with
     "oauthScopes": ["https://www.googleapis.com/auth/script.external_request", "https://www.googleapis.com/auth/identitytoolkit", "https://www.googleapis.com/auth/datastore", "https://www.googleapis.com/auth/script.scriptapp"]
   run «setup», then «everyHour» (accounts are then completed without waiting for the person's next visit), then Deploy > Web app: execute as me, access: anyone. Put the /exec address in assets/link.js.
   stop: empty the address in assets/link.js, or archive the deployment; the site goes back to asking for the exam sign-in. */
var SITE = {id: 'ee-hub-59690', key: 'AIzaSyDAB8jvnaWjUvURoD-__YdEizhzx_jVDSU'}, EXAM = {id: 'exam-test2026', key: 'AIzaSyC3b99ygVIeJUlly9amj1MCodZhj5eA4iA'};
var OWNER = 'mhmdhmazahkut@gmail.com', API = 'https://identitytoolkit.googleapis.com/v1/', HOME = 'https://mohammedkk.github.io/';

function setup() {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('SECRET')) P.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid());
  admin_(SITE, 'accounts:lookup', {email: [OWNER]}); admin_(EXAM, 'accounts:lookup', {email: [OWNER]});
  Logger.log('OK. Both projects answer.');
}
function doGet() { return out_({ok: false, why: 'post'}); }
function doPost(e) {
  try { var b = JSON.parse(e.postData.contents); return out_(link_(String(b.t || ''), String(b.x || ''))); }
  catch (x) { console.error(String(x && x.message || x)); return out_({ok: false, why: 'error'}); }
}

// t: the portal sign-in token. x: the exam sign-in token of the same browser, when there is one
function link_(t, x) {
  if (!t || t.length > 5000 || x.length > 5000) return {ok: false, why: 'token'};
  var su = whose_(SITE, t); if (!su || !su.email || su.disabled) return {ok: false, why: 'token'};
  var em = su.email.toLowerCase(), xu = x ? whose_(EXAM, x) : null;
  if (xu && (xu.disabled || String(xu.email || '').toLowerCase() !== em)) xu = null;
  var site = false;
  if (!sure_(su)) {
    // confirmed in the exam system before this script existed: both sign-ins are in the same hands, so it counts here too
    if (!xu || !sure_(xu)) return {ok: false, why: 'mail'};
    admin_(SITE, 'accounts:update', {localId: su.localId, emailVerified: true}); site = true;
  }
  if (xu) { if (!sure_(xu)) admin_(EXAM, 'accounts:update', {localId: xu.localId, emailVerified: true}); return {ok: true, site: site}; }
  if (em === OWNER) return {ok: false, why: 'owner'};   // the developer signs in to the exam project himself
  // no exam sign-in in this browser: open that account with a password only this script can work out
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var pw = pass_(em), old = (admin_(EXAM, 'accounts:lookup', {email: [em]}).users || [])[0];
    if (!old) admin_(EXAM, 'accounts', {email: em, password: pw, emailVerified: true, displayName: String(su.displayName || '').slice(0, 60)});
    else if (old.disabled) return {ok: false, why: 'off'};
    else if (!opens_(em, pw)) admin_(EXAM, 'accounts:update', {localId: old.localId, password: pw, emailVerified: true});
    else if (!old.emailVerified) admin_(EXAM, 'accounts:update', {localId: old.localId, emailVerified: true});
    return {ok: true, site: site, pw: pw};
  } finally { lock.releaseLock(); }
}
function sure_(u) { return u.emailVerified === true; }
function pass_(em) {
  var k = PropertiesService.getScriptProperties().getProperty('SECRET'); if (!k) throw new Error('run setup first');
  return 'L1-' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(em, k)).replace(/=+$/, '');
}
// Google itself checks the token's signature, project and expiry
function whose_(p, token) {
  var r = UrlFetchApp.fetch(API + 'accounts:lookup?key=' + p.key, {method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: {Referer: HOME}, payload: JSON.stringify({idToken: token})});
  var c = r.getResponseCode(); if (c === 200) return (JSON.parse(r.getContentText()).users || [])[0] || null;
  if (c === 400) return null; throw new Error('lookup ' + p.id + ' ' + c + ': ' + r.getContentText().slice(0, 200));
}
function opens_(em, pw) {
  return UrlFetchApp.fetch(API + 'accounts:signInWithPassword?key=' + EXAM.key, {method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: {Referer: HOME}, payload: JSON.stringify({email: em, password: pw, returnSecureToken: false})}).getResponseCode() === 200;
}
function admin_(p, path, body) {
  var r = UrlFetchApp.fetch(API + 'projects/' + p.id + '/' + path, {method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': p.id}, payload: JSON.stringify(body)});
  if (r.getResponseCode() !== 200) throw new Error(path + ' ' + p.id + ' ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText());
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- one registration is enough: the exam-side account and page of everyone, without waiting for their next visit ---------- */
function everyHour() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'completeAll') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('completeAll').timeBased().everyHours(1).create(); Logger.log(JSON.stringify(completeAll()));
}
// The two lists of accounts are read from Firebase Authentication, which costs no database reads. Pages already seen are remembered here.
function completeAll() {
  var P = PropertiesService.getScriptProperties(), site = all_(SITE), exam = {}, n = {people: site.length, unconfirmed: 0, accounts: 0, pages: 0, left: 0, failed: 0}, t0 = Date.now();
  all_(EXAM).forEach(function (u) { if (u.email) exam[u.email.toLowerCase()] = u; });
  var had = {}; for (var i = 0, v; (v = P.getProperty('PAGES' + i)); i++) v.split(',').forEach(function (k) { had[k] = 1; });
  site.forEach(function (su) {
    var em = String(su.email || '').toLowerCase(); if (!em || su.disabled || em === OWNER) return;
    if (!sure_(su)) { n.unconfirmed++; return; }
    var xu = exam[em]; if (xu && (xu.disabled || had[xu.localId.slice(0, 8)])) return;
    if (Date.now() - t0 > 240000) { n.left++; return; }   // the rest at the next hour
    try {
      if (!xu) { xu = admin_(EXAM, 'accounts', {email: em, password: pass_(em), emailVerified: true, displayName: String(su.displayName || '').slice(0, 60)}); n.accounts++; }
      if (page_(xu.localId, em, su)) n.pages++; had[xu.localId.slice(0, 8)] = 1;
    } catch (x) { n.failed++; console.error(String(x && x.message || x)); }
  });
  var K = Object.keys(had); for (var q = 0; q * 700 < K.length; q++) P.setProperty('PAGES' + q, K.slice(q * 700, q * 700 + 700).join(','));   // 9 kB a property
  console.log(JSON.stringify(n)); return n;
}
function all_(p) {
  var L = [], next = ''; do { var r = UrlFetchApp.fetch(API + 'projects/' + p.id + '/accounts:batchGet?maxResults=1000' + (next ? '&nextPageToken=' + encodeURIComponent(next) : ''), {muteHttpExceptions: true, headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': p.id}});
    if (r.getResponseCode() !== 200) throw new Error('list ' + p.id + ' ' + r.getResponseCode()); var o = JSON.parse(r.getContentText()); L = L.concat(o.users || []); next = o.nextPageToken || ''; } while (next); return L;
}
var DOCS = 'projects/' + EXAM.id + '/databases/(default)/documents';
function fs_(path, body) {
  var o = {muteHttpExceptions: true, headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': EXAM.id}}; if (body) { o.method = 'post'; o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/' + path, o), c = r.getResponseCode(); if (c === 404) return null; if (c === 409 || (c === 400 && /FAILED_PRECONDITION/.test(r.getContentText()))) return {taken: true}; if (c !== 200) throw new Error('store ' + c + ': ' + r.getContentText().slice(0, 200)); return JSON.parse(r.getContentText());
}
function rec_(col, em) { var d = fs_(DOCS + '/' + col + '/' + encodeURIComponent(em)), o = {}; if (!d || !d.fields) return null; Object.keys(d.fields).forEach(function (k) { if (d.fields[k].stringValue) o[k] = d.fields[k].stringValue; }); return o; }
// the same page the site makes at a first visit (assets/bell.js, makeProfile); true when one was made
function page_(uid, em, su) {
  if (fs_(DOCS + '/profiles/' + uid)) return false;
  var t = rec_('teachers', em), a = t ? null : rec_('approved', em), r = t || a || {}, S = function (v) { return {stringValue: String(v)}; }, when = function (ms) { return {timestampValue: new Date(+ms || Date.now()).toISOString()}; };
  var f = {email: S(em), name: S(String(r.name || su.displayName || em.split('@')[0]).trim().slice(0, 80)), bio: S(''), role: S(t ? 'tch' : a ? 'stu' : 'sub'), joined: when(su.createdAt), lastSeen: when(su.lastLoginAt)};
  var M = {univ: ['univ', 'inst'], college: ['college'], dept: ['dept'], spec: ['spec'], stage: ['stage'], section: ['section'], shift: ['shift'], title: ['title']};
  Object.keys(M).forEach(function (k) { M[k].forEach(function (x) { if (r[x] && !f[k]) f[k] = S(String(r[x]).slice(0, 100)); }); });
  var base = (em.split('@')[0].replace(/[^a-z0-9_.]/g, '').slice(0, 16) + '000').slice(0, Math.max(3, Math.min(16, em.split('@')[0].replace(/[^a-z0-9_.]/g, '').length)));
  for (var i = 0; i < 6; i++) {
    var h = i ? base.slice(0, 15) + Math.floor(Math.random() * 9000 + 1000) : base; f.handle = S(h);
    var w = fs_(DOCS + ':commit', {writes: [{update: {name: DOCS + '/handles/' + h, fields: {uid: S(uid)}}, currentDocument: {exists: false}}, {update: {name: DOCS + '/profiles/' + uid, fields: f}, currentDocument: {exists: false}}]});
    if (!w.taken) return true; if (fs_(DOCS + '/profiles/' + uid)) return false;
  }
  throw new Error('no username for a page');
}
