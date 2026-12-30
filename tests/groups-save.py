"""Saving the lab groups on the section dashboard (exam/section.js), signed in as the teacher with a made-up database.
The state must be beside the button, a change must never be lost silently, and a refused save must say why.
Usage: python3 tests/groups-save.py        (CHROME=/path/to/chrome; SHOTS=/folder keeps pictures)"""
import asyncio, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); __file__ = os.path.join(HERE, "signed-in-audit.py")
exec(open(__file__, encoding="utf-8").read().split("\nasync def main():")[0])
NM = ["علي حسن كريم", "زينب ماجد سالم", "حيدر كاظم جواد", "مريم عادل ناصر", "سجاد رائد علي", "نور صلاح حسن"]
def data():
    s = full(); e = s["exam"]
    for k in [k for k in e if k.startswith("classes/c1/members/")]: del e[k]
    for i, n in enumerate(NM): e["classes/c1/members/m%d" % i] = {"name": n, "email": "m%d@x.iq" % i, "status": "approved", "at": T(-9)}
    e["classes/c1/meta/roster"] = {"roster": [], "labGroups": {"m0": 1}, "boards": 10, "at": T(-1)}
    return s
async def main():
    bad = []; shots = os.environ.get("SHOTS")
    def ok(n, c): print("✓" if c else "✗", n); c or bad.append(n)
    async with async_playwright() as pw:
        br = await pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        for w in (390, 1320):
            p = await page(br, crd[0], data(), "/exam/section.html#c=c1&t=grp", role="tch", w=w, h=850); dlg = []; yes = [False]
            async def on(d): dlg.append((d.type, d.message)); await (d.accept() if yes[0] else d.dismiss())
            p._impl_obj.remove_all_listeners("dialog")   # the audit's page() accepts every dialog; here some are refused
            p.on("dialog", lambda d: asyncio.ensure_future(on(d)))
            await p.wait_for_selector("#sg-save"); await p.wait_for_timeout(700)
            st = lambda: p.evaluate("({b:document.getElementById('sg-save').innerText,off:document.getElementById('sg-save').disabled,h:document.getElementById('sg-st').hidden,t:document.getElementById('sg-st').innerText,k:document.getElementById('sg-st').className,u:MHKUnsaved()})")
            db = lambda: p.evaluate("(()=>{const r=__Sexam()['classes/c1/meta/roster'];return{g:r.labGroups,n:r.boards}})()")
            async def shot(n):
                if shots: await p.evaluate("document.getElementById('sg-save').scrollIntoView({block:'center'})"); await p.wait_for_timeout(200); await p.screenshot(path=f"{shots}/{n}-{w}.png")
            s = await st(); ok(f"{w} opens with nothing unsaved", s["h"] and not s["u"])
            NG = await p.evaluate("document.querySelectorAll('[data-g]').length"); await p.fill("#sg-nb", "3"); await p.click("#sg-auto"); s = await st(); ok(f"{w} spreading is shown as unsaved", s["u"] and "غير محفوظة" in s["t"]); ok(f"{w} one press spreads everyone, right after typing the number", await p.evaluate("[...document.querySelectorAll('[data-g]')].every(s=>+s.value>0&&+s.value<4)")); ok(f"{w} the number of boards stays as typed", await p.input_value("#sg-nb") == "3"); await shot("1-unsaved")
            await p.evaluate("[...document.querySelectorAll('[data-tab=stu]')].find(b=>b.offsetParent||1).click()"); await p.wait_for_timeout(300); ok(f"{w} leaving the tab asks first", len(dlg) == 1 and await p.query_selector("#sg-save") is not None)
            # a slow save: the button says so, and a change made meanwhile stays unsaved
            await p.evaluate("()=>{const D=EXA.firestore().doc('a/b').constructor.prototype;window.__set=D.set;D.set=async function(o,x){if(/meta\\/roster$/.test(this.path)){await new Promise(r=>window.__go=r);if(window.__err)throw Object.assign(Error('x'),{code:window.__err})}return __set.call(this,o,x)}}")
            await p.click("#sg-save"); s = await st(); ok(f"{w} says saving", s["off"] and "جارٍ الحفظ" in s["b"]); await shot("2-saving")
            await p.select_option("[data-g=m1]", "3"); await p.evaluate("__go()"); await p.wait_for_timeout(300); s = await st(); d = await db()
            ok(f"{w} saved what was there at the press", d["n"] == 3 and len(d["g"]) == NG); ok(f"{w} a change made while saving is still unsaved", s["u"] and "غير محفوظة" in s["t"])
            await p.click("#sg-save"); await p.evaluate("__go()"); await p.wait_for_timeout(300); s = await st(); ok(f"{w} says saved, on the button and under it", "حُفظت" in s["b"] and s["k"].endswith("ok") and not s["u"] and (await db())["g"]["m1"] == 3); await shot("3-saved")
            await p.select_option("[data-g=m2]", str(int(await p.input_value("[data-g=m2]")) % 3 + 1)); await p.evaluate("window.__err='permission-denied'"); await p.click("#sg-save"); await p.evaluate("__go()"); await p.wait_for_timeout(300); s = await st()
            ok(f"{w} a refused save says why and stays unsaved", s["k"].endswith("bad") and "صلاحية" in s["t"] and s["u"] and not s["off"]); await shot("4-refused")
            n = len(dlg); yes[0] = True; await p.reload(); await p.wait_for_timeout(1200); ok(f"{w} reloading asks first", any(t == "beforeunload" for t, _ in dlg[n:]))
            await p.wait_for_selector("#sg-save"); s = await st(); ok(f"{w} the saved groups are there after a reload", not s["u"] and await p.input_value("[data-g=m1]") == "3" and await p.input_value("#sg-nb") == "3")
            n = len(dlg); await p.reload(); await p.wait_for_timeout(800); ok(f"{w} with nothing unsaved it does not ask", len(dlg) == n)
            ok(f"{w} no script errors {p.errs[:2]}", not p.errs); ok(f"{w} no sideways scroll", await p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1); await p.context.close()
        await br.close()
    print(len(bad), "problems"); sys.exit(1 if bad else 0)
asyncio.run(main())
