"""Leaving, ending and joining an exam, on the real pages with a made-up database (nothing leaves the machine).
Usage: python3 tests/exam-exit-audit.py        (CHROME=/path/to/chrome for a browser of your own)"""
import asyncio, os, re, sys, time
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "signed-in-audit.py"), encoding="utf-8").read()
exec(src.split("P='سالم")[0].replace("os.path.abspath(__file__)", repr(os.path.abspath(__file__))))
N = {"__ts": int(time.time() * 1000)}
Q = [{"id": f"q{i}", "x": 1, "d": 1, "c": "t", "ty": "tf", "t": f"سؤال {i}"} for i in range(4)]
STUB = "EXAM.loadPack=async()=>({title:{ar:'x',en:'x'}});EXAM.decryptPack=async()=>" + json.dumps(Q)
STU = {"uid": "s1", "email": "s1@x.iq", "name": "علي حسن كريم"}; TCH = {"uid": "u1", "email": "crd@x.iq", "name": "سالم كاظم حسن"}
def data(status="running", att=None, more=None):
    s = seed(4); e = s["exam"]
    e["exams/E1"] = {"title": {"ar": "أسس", "en": "Basics"}, "type": "quiz", "n": 4, "dur": 18, "weight": 5, "maxExits": 1, "status": status, "bank": "b", "filter": None, "pr": 0, "prac": None, "classId": "", "groupId": "g", "review": 1, "paperV": 1,
        "emails": ["s1@x.iq"], "owner": "u1", "ownerEmail": "crd@x.iq", "created": N, **({"startAt": N} if status != "open" else {})}
    e["exams/E1/key/k"] = {"k": "x"}
    if att is not None: e["exams/E1/att/s1"] = {"uid": "s1", "name": STU["name"], "stage": "1", "joined": {"__ts": N["__ts"] - 60000}, "ans": {}, "exits": 0, "done": False, **att}
    e.update(more or {}); return s
ATT = "__Sexam()['exams/E1/att/s1']"
HIDE = "v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))}"
fails = 0
def ok(n, c, x=""):
    global fails; fails += not c; print("✓" if c else "✗", n, "" if c else x, flush=True)
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        async def stu(sd): return await page(br, STU, sd, "/exam/#j=E1", role="stu", w=390, h=800)
        async def begin(p): await p.evaluate(STUB); await p.click("#b-start"); await p.wait_for_selector("#exam:not([hidden])"); await p.wait_for_timeout(1700)
        vis = lambda p, s: p.evaluate("s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0}", s)
        # 1. two exits with one allowed: the second submits at once, while the student is still away
        p = await stu(data(att={})); await begin(p)
        await p.evaluate(HIDE, True); await p.wait_for_timeout(200); a = await p.evaluate(ATT); ok("first exit is counted on leaving", a["exits"] == 1 and not a["done"], a)
        await p.evaluate(HIDE, False); await p.wait_for_timeout(1800); a = await p.evaluate(ATT); ok("coming back adds no second exit", a["exits"] == 1 and await vis(p, "#warn"), a)
        await p.click("#b-back"); await p.wait_for_timeout(300); await p.evaluate(HIDE, True); await p.wait_for_timeout(400); a = await p.evaluate(ATT)
        ok("past the limit: submitted without coming back", a["done"] and a["forced"] == "exits" and a["exits"] == 2, a); ok("no script error", not p.errs, p.errs); await p.context.close()
        # 2. reloading counts once, and a reload past the limit is submitted
        p = await stu(data(att={})); await begin(p); await p.reload(); await p.wait_for_timeout(2000); a = await p.evaluate(ATT); ok("a reload is one exit", a["exits"] == 1 and not a["done"], a)
        await begin(p); await p.reload(); await p.wait_for_timeout(2000); a = await p.evaluate(ATT); ok("a second reload submits", a["done"] and a["forced"] == "exits", a); await p.context.close()
        # 3. the teacher ends the exam: closed on the phone with the reason, and can be taken back
        p = await stu(data(att={})); await begin(p)
        await p.evaluate("EXA.firestore().collection('exams').doc('E1').collection('att').doc('s1').update({done:true,forced:'teacher',endWhy:['talk','other'],endNote:'<img src=xq>'})"); await p.wait_for_timeout(400)
        t = await p.inner_text("#d-why"); ok("the student sees the ending and its reasons", "أنهى المراقب" in t and "التحدث" in t and "<img" in t and not await vis(p, "#exam"), t)
        await p.evaluate("EXA.firestore().collection('exams').doc('E1').collection('att').doc('s1').update({done:false,forced:'',back:firebase.firestore.FieldValue.serverTimestamp()})"); await p.wait_for_timeout(2500)
        a = await p.evaluate(ATT); ok("taken back: the student may enter again, with no exit added", await vis(p, "#b-start") and a["exits"] == 0, a); await p.context.close()
        # 4. joining
        p = await stu(data()); ok("not registered before the start: refused", not await vis(p, "#j-form") and "أُغلق الانضمام" in await p.inner_text("#j-err")); await p.context.close()
        p = await stu(data("open")); ok("before the start: may register", await vis(p, "#j-form")); await p.evaluate("__Sexam()['exams/E1'].status='running'"); await p.context.close()
        p = await stu(data(att={})); ok("registered before the start: may enter", await vis(p, "#b-start")); await p.context.close()
        p = await stu(data(att={"done": True, "forced": "teacher", "endWhy": ["person"]})); ok("ended before the paper opened", "أنهى المراقب" in await p.inner_text("#d-why")); await p.context.close()
        # 5. the dashboard
        ev = [f"{int(time.time()) - 60 + i}|{k}|" for i, k in enumerate(["start", "out", "back", "out"])]
        rows = {"exams/E1/att/s2": {"uid": "s2", "name": "زهراء سعد جاسم", "stage": "1", "joined": {"__ts": N["__ts"] + 60000}, "started": N, "ids": ["q0", "q1", "q2", "q3"], "ans": {}, "exits": 1, "done": False, "ev": ev}}
        p = await page(br, TCH, data(att={"started": N, "ids": ["q0", "q1", "q2", "q3"], "exits": 1}, more=rows), "/exam/teacher.html#s=E1", w=390, h=800); await p.wait_for_selector("[data-endx]")
        ok("late joiner is marked", "انضم بعد بدء" in await p.inner_text("#s-rows")); await p.wait_for_timeout(8000); b = await p.evaluate("__Sexam()['exams/E1/att/s2']"); a = await p.evaluate(ATT)
        ok("gone past the limit and never back: the dashboard submits", b["done"] and b["forced"] == "exits" and b["exits"] == 2, b); ok("one allowed exit is left alone", not a["done"], a)
        await p.click("[data-endx=s1]"); await p.click("#endx [data-y]"); ok("a reason is required", "سبباً واحداً" in await p.inner_text("#endx"))
        await p.check("#endx [value=talk]"); await p.check("#endx [value=other]"); await p.fill("#endx [data-o] input", "سبب مكتوب"); await p.wait_for_timeout(200)
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"])
        await p.click("#endx [data-y]"); await p.wait_for_timeout(600); a = await p.evaluate(ATT); t = await p.inner_text("#s-rows")
        ok("ended with its reasons", a["done"] and a["forced"] == "teacher" and a["endWhy"] == ["talk", "other"] and "سبب مكتوب" in t, a)
        await p.click("[data-undo=s1]"); await p.wait_for_timeout(500); a = await p.evaluate(ATT); ok("taken back", a["done"] is False and "forced" not in a, a)
        ok("dashboard: no script error or sideways scroll", not p.errs and await p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1, p.errs); await p.context.close(); await br.close()
    print(fails, "problems"); sys.exit(1 if fails else 0)
asyncio.run(main())
