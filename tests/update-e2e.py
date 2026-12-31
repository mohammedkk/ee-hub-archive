# The required update from end to end, with a real service worker: the site is served once as an old version, then as a new one.
# python3 tests/update-e2e.py   (needs playwright)
import asyncio, http.server, json, os, re, sys, threading, time
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = {"n": 10, "log": []}; SHOT = os.environ.get("SHOTS")
SW = open(ROOT + "/sw.js", encoding="utf8").read()
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(s, *a): pass
    def do_GET(s):
        p = s.path.split("?")[0]; b = None
        if p == "/sw.js": b = re.sub(r"const SUM=\[.*?\];", 'const SUM=[""];', re.sub(r"const PRE=\[.*?\];", 'const PRE=["/privacy/"];', re.sub(r"const VER=.*?;", 'const VER={"n":%d,"date":""};' % V.get("sw", V["n"]), re.sub(r'const CACHE=".*?"', 'const CACHE="eehub-t%d"' % V.get("sw", V["n"]), SW)))); t = "text/javascript"
        if p == "/assets/version.json": b = json.dumps({"n": V["n"], "date": "2026-12-30 10:00", "log": V["log"]}); t = "application/json"
        if b is None: return super().do_GET()
        b = b.encode(); s.send_response(200); s.send_header("Content-Type", t); s.send_header("Cache-Control", "no-store"); s.send_header("Content-Length", str(len(b))); s.end_headers(); s.wfile.write(b)
S = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=S.serve_forever, daemon=True).start(); U = "http://127.0.0.1:%d" % S.server_port
bad = 0
def ok(name, c, extra=""):
    global bad; bad += not c; print("✓" if c else "✗", name, extra if not c else "", flush=True)
STATE = "(()=>{const q=s=>document.querySelector(s),t=e=>e?e.innerText.replace(/\\s+/g,' '):'';return {mark:!!q('#mhk-update-indicator'),bar:t(q('#mhk-update-bar')),lock:t(q('#mhk-up-lock')),mk:window.__mk||0}})()"
def publish(mins, *ns):
    now = int(time.time() * 1000); V.update(n=ns[-1], sw=ns[-1], log=[{"n": 10, "t": now - 864e5}] + [{"n": n, "t": now - m * 60000} for n, m in zip(ns, mins)])
async def fresh(br, path="/privacy/", w=390, h=844, ls=None, standalone=False):
    V.update(n=10, sw=10, log=[{"n": 10, "t": int(time.time() * 1000) - 86400000}]); c = await br.new_context(viewport={"width": w, "height": h}, locale="ar")
    await c.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
    if ls: await c.add_init_script("for(const [k,v] of Object.entries(%s))if(localStorage.getItem(k)===null)localStorage.setItem(k,v)" % json.dumps(ls))
    p = await c.new_page(); p.errs = []; await p.add_init_script("setInterval(()=>document.querySelectorAll('.mhk-ov').forEach(e=>e.remove()),50)"); p.on("pageerror", lambda e: p.errs.append(str(e))); await p.goto(U + path); await p.evaluate("navigator.serviceWorker.ready.then(()=>1)"); await p.wait_for_timeout(1500); await p.reload(); await p.wait_for_timeout(2500); await p.evaluate("window.__mk=1"); return c, p
# the clock of the page moves on, so the page is no longer «just opened»
LATER = "ms=>{const D=Date.now,n=performance.now;window.__sh=(window.__sh||0)+ms;if(!window.__d){window.__d=D;Date.now=()=>window.__d.call(Date)+window.__sh}}"
CHECK = "document.dispatchEvent(new Event('visibilitychange'))"
async def shot(p, n):
    if SHOT: await p.screenshot(path=f"{SHOT}/{n}.png")
async def main():
    no = {"mhk-autoupd": json.dumps({"v": 0, "at": int(time.time() * 1000)})}
    async with async_playwright() as pw:
        br = await pw.chromium.launch(args=["--no-sandbox"])
        c, p = await fresh(br, ls=no); s = await p.evaluate(STATE); ok("up to date: nothing shown", not s["mark"] and not s["bar"] and not s["lock"], s)
        publish([5], 11); await p.evaluate(CHECK); await p.wait_for_timeout(1500); s = await p.evaluate(STATE); ok("a new version: the red mark and the notice", s["mark"] and "تحديث جديد" in s["bar"] and s["mk"] == 1, s); await shot(p, "up-1")
        await p.evaluate("document.documentElement.classList.add('mhk-locked')"); await p.click("#mhk-update-bar .n", timeout=5000); await p.evaluate(CHECK); await p.wait_for_timeout(1200); s = await p.evaluate(STATE); ok("«remind me», also while the page behind is locked by the sign-in window: the notice goes, the mark stays", s["mark"] and not s["bar"], s)
        publish([95], 11); await p.evaluate(CHECK); await p.wait_for_timeout(1200); s = await p.evaluate(STATE); ok("the notice is back in a later half hour, with the time left", "ساعة" in s["bar"], s); await shot(p, "up-2")
        await p.evaluate(LATER, 95 * 60000); await p.wait_for_timeout(200)
        publish([200], 11); await p.evaluate(CHECK); await p.wait_for_timeout(2500); s = await p.evaluate(STATE); ok("after three hours: the closing screen with a countdown", "يجب تحديث" in s["lock"] and s["mk"] == 1, s); await shot(p, "up-3")
        await p.click("#mhk-up-lock .y"); await p.wait_for_timeout(6000); s = await p.evaluate(STATE); ok("«update now» reloads on the new version", s["mk"] == 0 and not s["lock"] and not s["mark"] and "11" in s["bar"], s); ok("no script errors", not p.errs, p.errs); await c.close()
        c, p = await fresh(br, ls=no); publish([20, 15, 10], 11, 12, 13); await p.evaluate(CHECK); await p.wait_for_timeout(1200); s = await p.evaluate(STATE); ok("three versions within the hour: one step, no closing", "تحديث جديد" in s["bar"] and not s["lock"], s); await p.evaluate(LATER, 95 * 60000); publish([150, 85, 5], 11, 12, 13); await p.evaluate(CHECK); await p.wait_for_timeout(1500); s = await p.evaluate(STATE); ok("more than two versions apart: closing", "أكثر من نسختين" in s["lock"], s); await c.close()
        c, p = await fresh(br, ls=no); await p.evaluate("const t=document.createElement('textarea');t.id='zz';document.querySelector('main,body').append(t)"); await p.fill("#zz", ""); await p.type("#zz", "كتابة"); await p.evaluate(LATER, 95 * 60000); publish([200], 11); await p.evaluate(CHECK); await p.wait_for_timeout(1500); s = await p.evaluate(STATE); ok("unsaved writing: ten minutes to save, no closing", "احفظ عملك" in s["bar"] and not s["lock"] and s["mk"] == 1, s); await shot(p, "up-4")
        await p.evaluate(LATER, 11 * 60000); await p.evaluate(CHECK); await p.wait_for_timeout(1500); s = await p.evaluate(STATE); ok("then it closes", bool(s["lock"]), s); await c.close()
        c, p = await fresh(br, ls=no); await c.set_offline(True); await p.evaluate(LATER, 9 * 3600000); publish([500], 11); await p.wait_for_timeout(500); await c.set_offline(False); await p.wait_for_timeout(9000); s = await p.evaluate(STATE); ok("back on the network after hours: updated at once", s["mk"] == 0 and "11" in s["bar"] or s["mk"] == 0, s); await c.close()
        yes = {"mhk-autoupd": json.dumps({"v": 1, "at": 1})}; c, p = await fresh(br, ls=yes); await p.evaluate(LATER, 5 * 60000); publish([2], 11); await p.evaluate(CHECK); await p.wait_for_timeout(8000); s = await p.evaluate(STATE); ok("with the permission: by itself while nobody uses the page", s["mk"] == 0, s); await c.close()
        c, p = await fresh(br, ls=no); V.update(n=11, sw=10, log=[{"n": 11, "t": int(time.time() * 1000) - 4 * 3600000}]); n = 0
        await p.reload(); nav = []; p.on("framenavigated", lambda f: nav.append(1)); await p.wait_for_timeout(75000); s = await p.evaluate(STATE); ok("new files not arrived yet: no loop of reloads", len(nav) <= 2 and not s["lock"] and "تعذّر" in s["bar"], (len(nav), s)); await c.close()
        c, p = await fresh(br); publish([5], 11); await p.evaluate(CHECK); await p.wait_for_timeout(1000); await p.click("#mhk-update-bar .n"); await p.wait_for_timeout(7000); s = await p.evaluate(STATE); ok("the permission is asked for", "Wi-Fi" in s["bar"], s); await shot(p, "up-5"); await p.click("#mhk-update-bar .y"); ok("and kept", (await p.evaluate("JSON.parse(localStorage.getItem('mhk-autoupd')).v")) == 1); await c.close()
        c, p = await fresh(br, "/exam/", ls=no); publish([500], 11); await p.reload(); await p.wait_for_timeout(3000); s = await p.evaluate(STATE); ok("the exam page is never touched", not s["mark"] and not s["bar"] and not s["lock"], s); await c.close()
        await br.close()
    print(bad, "problems"); sys.exit(1 if bad else 0)
asyncio.run(main())
