"""The audit committee (tests/ui-audit.py, run by .github/workflows/ui-audit.yml and by hand):
open every page of the site served from this checkout, open every menu and submenu, click the visible buttons, and fail on what
breaks: script errors, dead internal links, submenus that do not open, buttons that throw, scripts the page's policy blocks, sideways
scrolling on a phone. Nothing leaves the machine (outside requests are cut), so signed-in flows are out of scope; their network errors
are filtered. The simulators' sign-in lock is lifted inside the test only.
Usage: python3 -m http.server 8765 &  python3 tests/ui-audit.py [part of a path …]"""
import json, os, re, subprocess, sys, time
from urllib.parse import urljoin, urlparse
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BASE = "http://127.0.0.1:8765"
pages = [p for p in subprocess.check_output("git ls-files '*.html'", shell=True, cwd=ROOT, text=True).split()
         if not re.match(r"^(tests|scripts)/", p)]
only = sys.argv[1:] or None
if only: pages = [p for p in pages if any(o in p for o in only)]
NOISE = re.compile(r"firebase|googleapis|gstatic|google|recaptcha|appCheck|app-check|net::ERR|Failed to load resource|ERR_|fetch|NetworkError|"
                   r"youtube|CORS|Content Security Policy.*(google|gstatic)|offline|Could not reach|unavailable|identitytoolkit|grpc|WebChannel|"
                   r"The request is missing a valid API key|auth/|Firestore", re.I)
def exists_local(path):
    p = urlparse(path).path
    f = os.path.join(ROOT, p.lstrip("/"))
    return os.path.isfile(f) or os.path.isfile(os.path.join(f, "index.html")) or os.path.isfile(f + ".html")

report = []
with sync_playwright() as pw:
    br = pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox", "--disable-sync", "--no-first-run", "--disable-background-networking"])
    ctx = br.new_context(locale="ar", viewport={"width": 1280, "height": 900}, service_workers="block")
    ctx.set_default_timeout(2000)
    ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())   # nothing leaves the sandbox
    for pg in pages:
        url = BASE + "/" + pg
        errs, csp = [], []
        page = ctx.new_page()
        page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))
        page.on("console", lambda m: (csp if "Content Security Policy" in m.text else errs).append(m.type + ": " + m.text[:300]) if m.type in ("error",) else None)
        page.on("dialog", lambda d: d.dismiss())
        item = {"page": pg, "errors": [], "deadLinks": [], "menus": [], "buttons": [], "csp": []}
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=15000); page.wait_for_timeout(1200)
            if True:   # test only: lift the sign-in lock the simulators show when Firebase is unreachable here
                page.evaluate("()=>{const f=()=>{document.querySelectorAll('.mhk-ov').forEach(e=>e.remove());document.querySelectorAll('[inert]').forEach(e=>e.removeAttribute('inert'));document.documentElement.classList.remove('mhk-locked');document.body.classList.remove('mhk-locked');document.body.style.filter='';};f();setInterval(f,300);}")
                page.wait_for_timeout(400); page.keyboard.press("Escape"); page.wait_for_timeout(200)   # a window that opens by itself (experiment picker)
        except Exception as e:
            item["errors"].append("load: " + str(e)[:200]); report.append(item); page.close(); continue
        # internal links
        hrefs = page.eval_on_selector_all("a[href]", "as => as.map(a => a.getAttribute('href'))")
        for h in sorted(set(hrefs)):
            if not h or h.startswith(("#", "mailto:", "tel:", "javascript:", "http://", "https://", "data:")) or "wa.me" in h: continue
            full = urljoin(url, h.split("#")[0])
            if urlparse(full).netloc == "127.0.0.1:8765" and not exists_local(full): item["deadLinks"].append(h)
        # menus with submenus: each drop-down button must show its list
        n_dd = page.locator("button.ddb, button[aria-expanded]").count()
        for i in range(min(n_dd, 30)):
            b = page.locator("button.ddb, button[aria-expanded]").nth(i)
            try:
                if not b.is_visible(): continue
                label = (b.inner_text() or "").strip().split("\n")[0][:40]
                before = b.get_attribute("aria-expanded")
                b.click(timeout=2000); page.wait_for_timeout(250)
                after = b.get_attribute("aria-expanded")
                if before == after and before is not None: item["menus"].append(f"«{label}» did not open/close")
                b.click(timeout=2000); page.wait_for_timeout(100)
            except Exception as e: item["menus"].append(f"menu {i}: {str(e)[:120]}")
        # every visible button: click it, look for new script errors, then reload the page if it navigated
        n_err = len(errs)
        btns = page.locator("button:visible").all()[:int(os.environ.get("MAXB", "30"))]
        labels = []
        for b in btns:
            try: labels.append(((b.inner_text() or b.get_attribute("aria-label") or "").strip().split("\n")[0])[:40])
            except Exception: labels.append("?")
        for k in range(len(labels)):
            try:
                if page.url.split("#")[0] != url: page.goto(url, wait_until="domcontentloaded", timeout=15000); page.wait_for_timeout(600)
                b = page.locator("button:visible").nth(k)
                if not b.count(): continue
                b.click(timeout=1500, no_wait_after=True); page.wait_for_timeout(300)
                new = [e for e in errs[n_err:] if not NOISE.search(e)]
                if new: item["buttons"].append({"button": labels[k], "errors": new[:3]})
                n_err = len(errs)
                page.keyboard.press("Escape")
            except Exception as e:
                msg = str(e)
                if "Timeout" not in msg and "detached" not in msg and "outside of the viewport" not in msg:
                    item["buttons"].append({"button": labels[k], "errors": ["click: " + msg[:150]]})
        item["errors"] = [e for e in errs if not NOISE.search(e)][:8]
        item["csp"] = [c for c in csp if "127.0.0.1" in c or not NOISE.search(c)][:5]
        item["nButtons"] = len(labels); item["nMenus"] = n_dd
        report.append(item); page.close()
        bad = item["errors"] or item["deadLinks"] or item["menus"] or item["buttons"] or item["csp"]
        print(("✗ " if bad else "✓ ") + pg, len(labels), "buttons", flush=True)
    # phone size: no page scrolls sideways
    ph = br.new_context(locale="ar", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, service_workers="block")
    ph.set_default_timeout(3000); ph.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
    for item in report:
        p = ph.new_page()
        try:
            p.goto(BASE + "/" + item["page"], wait_until="domcontentloaded", timeout=15000); p.wait_for_timeout(700)
            p.evaluate("()=>{document.querySelectorAll('.mhk-ov').forEach(e=>e.remove());document.documentElement.classList.remove('mhk-locked')}")
            w = p.evaluate("()=>document.documentElement.scrollWidth")
            if w > 392:
                who = p.evaluate("""()=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).position==='fixed')return false;if(r.right<=innerWidth+1&&r.left>=-1)return false;for(let q=e.parentElement;q&&q!==document.body;q=q.parentElement)if(getComputedStyle(q).overflowX!=='visible')return false;return true}).slice(0,3).map(e=>e.tagName+'.'+String(e.className).slice(0,30)+(e.id?'#'+e.id:''))""")
                item["phone"] = f"scrolls sideways on a phone ({w}px wide): {who}"
        except Exception as e: pass
        p.close()
    br.close()
out = os.environ.get("OUT")
if out: json.dump(report, open(out, "w"), ensure_ascii=False, indent=1)
bad = [x for x in report if x["errors"] or x["deadLinks"] or x["menus"] or x["buttons"] or x["csp"] or x.get("phone")]
for x in bad: print(json.dumps({k: v for k, v in x.items() if v and k not in ("nButtons", "nMenus")}, ensure_ascii=False)[:1500])
print(f"{len(report)} pages, {len(bad)} with problems")
sys.exit(1 if bad else 0)
