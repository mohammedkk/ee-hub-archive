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
        rows = {"exams/E1/att/s2": {"uid": "s2", "name": "زهراء سعد جاسم", "stage": "1", "joined": {"__ts": N["__ts"] + 60000}, "started": N, "ids": ["q0", "q1", "q2", "q3"], "ans": {}, "exits": 1, "done": False, "ev": ev},
                "exams/E1/att/s3": {"uid": "s3", "name": "مريم صالح", "stage": "1", "joined": N, "started": N, "ids": ["q0", "q1", "q2", "q3"], "ans": {}, "exits": 1, "done": False, "ev": ev[:2]},
                "exams/E1/in/s1": {"email": "s1@x.iq", "name": "x", "at": N}, "exams/E1/in/s3": {"email": "s3@x.iq", "name": "y", "at": N}}
        p = await page(br, TCH, data(att={"started": N, "ids": ["q0", "q1", "q2", "q3"], "exits": 1}, more=rows), "/exam/teacher.html#s=E1", w=390, h=800); await p.wait_for_selector("[data-endx]")
        ok("late joiner is marked", "انضم بعد بدء" in await p.inner_text("#s-rows")); await p.wait_for_timeout(8000); b = await p.evaluate("__Sexam()['exams/E1/att/s2']"); a = await p.evaluate(ATT)
        ok("gone past the limit and never back: the dashboard submits", b["done"] and b["forced"] == "exits" and b["exits"] == 2, b); ok("one allowed exit is left alone", not a["done"], a)
        if os.environ.get("SHOT"): await p.locator("#s-watch").screenshot(path=os.environ["SHOT"] + ".watch.png")
        w = await p.inner_text("#s-watch"); ok("who is out now is listed with an end button", "مريم صالح" in w and "(1)" in w and await vis(p, "[data-wend=s3]"), w)
        t = await p.inner_text("#s-rows tr[data-u=s3]"); ok("outside the exam's list is marked; the listed student is not", "من خارج قائمة" in t and "من خارج قائمة" not in await p.inner_text("#s-rows tr[data-u=s1]"), t)
        t = await p.inner_text("#s-stats"); ok("the listed student counts as entered", "1 / 1" in t and "لم يدخلوا" not in t, t)
        await p.click("[data-endx=s1]"); await p.click("#endx [data-y]"); ok("a reason is required", "سبباً واحداً" in await p.inner_text("#endx"))
        await p.check("#endx [value=talk]"); await p.check("#endx [value=other]"); await p.fill("#endx [data-o] input", "سبب مكتوب"); await p.wait_for_timeout(200)
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"])
        await p.click("#endx [data-y]"); await p.wait_for_timeout(600); a = await p.evaluate(ATT); t = await p.inner_text("#s-rows")
        ok("ended with its reasons", a["done"] and a["forced"] == "teacher" and a["endWhy"] == ["talk", "other"] and "سبب مكتوب" in t, a)
        await p.evaluate("()=>{const o=HTMLIFrameElement.prototype;window.__pr=0}"); await p.click("#s-min"); await p.wait_for_timeout(100); m = await p.evaluate("document.getElementById('minutes').contentDocument.body.innerText")
        ok("the exam record prints names, endings and reasons, no marks", "محضر الامتحان" in m and "سبب مكتوب" in m and "زهراء" in m and "الدرجة" not in m, m)
        if os.environ.get("SHOT"): open(os.environ["SHOT"] + ".html", "w").write(await p.evaluate("document.getElementById('minutes').contentDocument.documentElement.outerHTML"))
        await p.click("[data-undo=s1]"); await p.wait_for_timeout(500); a = await p.evaluate(ATT); ok("taken back", a["done"] is False and "forced" not in a, a)
        ok("dashboard: no script error or sideways scroll", not p.errs and await p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1, p.errs); await p.context.close()
        # 6. before the start: who scanned and has not registered
        p = await page(br, TCH, data("open", more={"exams/E1/in/s9": {"email": "s9@x.iq", "name": "كرار ماجد", "at": N}}), "/exam/teacher.html#s=E1", w=390, h=800); await p.wait_for_timeout(1200)
        w = await p.inner_text("#s-watch"); ok("scanned but not registered: named before the start", "كرار ماجد" in w, w); await p.context.close()
        # 8. a colleague as invigilator: named by the teacher, watches and ends on a page of their own, sees no marks
        D = {"teacherDir/inv@x.iq": {"name": "رعد <img src=xq> جبار", "title": "م.م", "dept": "كهرباء"}, "teachers/inv@x.iq": {"name": "رعد جبار", "banks": []}}
        run = {"started": N, "ids": ["q0", "q1", "q2", "q3"], "exits": 1, "ans": {"q0": "سر"}, "mark": 4.25}
        p = await page(br, TCH, data(att=run, more=D), "/exam/teacher.html#s=E1", w=390, h=800); await p.click("#c-inv"); await p.fill("#iv-q", "رعد"); await p.check("#iv-l input"); await p.wait_for_timeout(100)
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + ".inv.png")
        await p.click("#iv-y"); await p.wait_for_timeout(400); e = await p.evaluate("__Sexam()['exams/E1']"); ok("the teacher names an invigilator from the list", e.get("inv") == ["inv@x.iq"] and "(1)" in await p.inner_text("#c-inv") and not p.errs, [e.get("inv"), p.errs]); await p.context.close()
        s0 = data(att={**run, "ev": ev[:2]}, more=D); s0["exam"]["exams/E1"]["inv"] = ["inv@x.iq"]
        p = await page(br, {"uid": "u7", "email": "inv@x.iq", "name": "رعد جبار"}, s0, "/exam/invigilator.html#e=E1", w=390, h=800); await p.wait_for_selector("[data-il]"); t = await p.inner_text("#inv-live")
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + ".il.png")
        ok("the invigilator sees who is out, no answer and no mark", "خارج شاشة الامتحان الآن (1)" in t and "4.25" not in t and "سر" not in t, t)
        await p.click("[data-il]"); await p.check("#endx [value=phone]"); await p.click("#endx [data-y]"); await p.wait_for_timeout(500); a = await p.evaluate(ATT); ok("the invigilator ends the exam with a reason", a["done"] and a["forced"] == "teacher" and a["endBy"] == "inv@x.iq" and not p.errs, [a, p.errs])
        await p.evaluate("EXA.firestore().collection('exams').doc('E1').update({status:'ended'})"); await p.wait_for_timeout(400); ok("the page closes with the exam", "انتهى الامتحان" in await p.inner_text("#inv-live") and not await vis(p, "#il-tb")); ok("invigilator page: no sideways scroll", await p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1); await p.context.close()
        # 9. one account on two phones
        up = lambda p, x: p.evaluate("x=>EXA.firestore().collection('exams').doc('E1').collection('att').doc('s1').update(x)", x)
        p = await stu(data(att={})); await begin(p); a = await p.evaluate(ATT); dv = await p.evaluate("JSON.parse(localStorage.getItem('exam-dev'))"); ok("the first phone holds the paper", a.get("dv") == dv, [a, dv])
        await up(p, {"dv": "other999"}); await p.wait_for_timeout(300); a = await p.evaluate(ATT); ok("moved away: this phone closes, nothing submitted", not await vis(p, "#exam") and await vis(p, "#j-dev") and not a["done"] and not p.errs, [a, p.errs]); await p.context.close()
        p = await stu(data(att={"started": N, "ids": ["q0", "q1", "q2", "q3"], "dv": "other999", "ans": {"q0": "x"}})); ok("a second phone sees no question", await vis(p, "#j-dev") and not await vis(p, "#b-start")); a = await p.evaluate(ATT); ok("and adds no exit", a["exits"] == 0, a)
        await p.click("#j-dev button"); await p.wait_for_timeout(300); a = await p.evaluate(ATT); me = await p.evaluate("JSON.parse(localStorage.getItem('exam-dev'))"); ok("it may ask the teacher", a.get("dvq") == me and "وصل طلبك" in await p.inner_text("#j-dev"), a)
        await up(p, {"dv": me, "back": 1}); await p.wait_for_timeout(2500); a = await p.evaluate(ATT); ok("approved: it may enter with its answers, no exit added", await vis(p, "#b-start") and a["exits"] == 0 and a["ans"] == {"q0": "x"}, a); await p.context.close()
        p = await page(br, TCH, data(att={"started": N, "ids": ["q0", "q1", "q2", "q3"], "dv": "aaa", "dvq": "bbb"}), "/exam/teacher.html#s=E1", w=390, h=800); await p.click("[data-mv]"); await p.wait_for_timeout(300); a = await p.evaluate(ATT); ok("the teacher moves the exam", a["dv"] == "bbb" and "dvq" not in a and not p.errs, [a, p.errs]); await p.context.close()
        # 10. the start deals each student's own questions; the phone uses them and never the bank; ending for everyone closes the phones
        bank = {"id": "b", "key": "SECRETKEY", "title": {"ar": "أسس", "en": "x"}, "questions": [{**q, "id": f"b{i}", "a": "true", "why": "سر"} for i in range(40) for q in Q[:1]]}
        o = {"exams/E1/att/s2": {"uid": "s2", "name": "زهراء سعد", "stage": "1", "joined": N, "ans": {}, "exits": 0, "done": False}, "exams/E1/priv/k": {"k": "SECRETKEY"}}
        p = await page(br, TCH, data("open", att={}, more={**o, "examBanks/b": {"json": json.dumps(bank), "ownerEmail": "crd@x.iq"}}), "/exam/teacher.html#s=E1", w=390, h=800); await p.evaluate("()=>{delete __Sexam()['exams/E1/key/k']}"); await p.evaluate("()=>{window.confirm=()=>true}"); await p.wait_for_timeout(900); await p.click("#c-start"); await p.wait_for_timeout(900)
        d = await p.evaluate("__Sexam()"); a1, a2 = (json.loads((d.get("exams/E1/paper/" + u) or {"q": "[]"})["q"]) for u in ("s1", "s2")); x = d["exams/E1"]
        ok("the start deals every student's own questions", x["status"] == "running" and x.get("pp") == 1 and len(a1) == len(a2) == 4 and [q["id"] for q in a1] != [q["id"] for q in a2], [x["status"], len(a1), p.errs])
        ok("no answer and no key leaves the teacher", "why" not in json.dumps(a1) and all("a" not in q for q in a1) and "exams/E1/key/k" not in d and not p.errs, [a1[:1], p.errs])
        r = await p.evaluate("b=>{const e=__Sexam()['exams/E1'];return EXAM.makePaper(b.questions,e.n,'E1:s1',e.filter,e.pr).map(q=>q.id)}", bank); ok("the same paper the marking expects", r == [q["id"] for q in a1], r); await p.context.close()
        p = await page(br, TCH, data("open", att={}, more=o), "/exam/teacher.html#s=E1", w=390, h=800); await p.evaluate("()=>{window.confirm=()=>true;delete __Sexam()['exams/E1/key/k']}"); await p.click("#c-start"); await p.wait_for_timeout(900); d = await p.evaluate("__Sexam()"); ok("bank not on this device: starts the older way", d["exams/E1"]["status"] == "running" and "pp" not in d["exams/E1"] and d["exams/E1/key/k"]["k"] == "SECRETKEY", d["exams/E1"]); await p.context.close()
        s0 = data(att={}, more={"exams/E1/paper/s1": {"q": json.dumps(a1)}}); s0["exam"]["exams/E1"]["pp"] = 1; del s0["exam"]["exams/E1/key/k"]
        p = await stu(s0); await p.click("#b-start"); await p.wait_for_selector("#exam:not([hidden])"); await p.wait_for_timeout(1700); a = await p.evaluate(ATT); ok("the student sits the dealt paper", a.get("ids") == [q["id"] for q in a1] and not p.errs, [a, p.errs])
        await p.evaluate("EXA.firestore().collection('exams').doc('E1').update({status:'ended'})"); await p.wait_for_timeout(700); a = await p.evaluate(ATT); t = await p.inner_text("#d-why"); ok("the teacher ends it for everyone: the phone hands in and closes", a["done"] and a["forced"] == "time" and "أنهى الأستاذ الامتحان لجميع" in t and not await vis(p, "#exam"), [a, t]); await p.context.close()
        # 11. the named invigilator is told by the bell on any page; extra minutes of a section reach its chosen students; a both-mode exam stops from any device
        s0 = data("open", att={}, more=D); s0["exam"]["exams/E1"]["inv"] = ["inv@x.iq"]
        p = await page(br, {"uid": "u7", "email": "inv@x.iq", "name": "رعد جبار"}, s0, "/exam/teacher.html", w=390, h=800); await p.wait_for_timeout(1500); await p.click("button.mhk-bell"); await p.wait_for_timeout(400); t = await p.evaluate("document.body.innerText")
        ok("the bell tells the named invigilator", "كُلّفت بمراقبة امتحان" in t and not p.errs, p.errs); ok("and so does the teacher's page", await vis(p, "#t-inv a")); await p.context.close()
        s0 = data("open", att={}, more={"classes/cx/meta/extra": {"m": {"s1": 50}}}); s0["exam"]["exams/E1"]["fromClass"] = "cx"
        p = await page(br, TCH, s0, "/exam/teacher.html#s=E1", w=390, h=800); await p.wait_for_timeout(1200); a = await p.evaluate(ATT); ok("extra minutes for a chosen student of a section", (a.get("extra") or 0) > 0 and not p.errs, [a, p.errs]); await p.context.close()
        p = await page(br, TCH, data("hybrid"), "/exam/teacher.html#s=E1", w=390, h=800); await p.evaluate("()=>{window.confirm=()=>true}"); await p.click("#c-hyb"); await p.wait_for_timeout(400); ok("a both-mode exam stops receiving from any device", await p.evaluate("__Sexam()['exams/E1'].status") == "ended" and not p.errs, p.errs); await p.context.close()
        # 7. without internet: the code expires, whoever registered may come back
        now = int(time.time() / 60); cfg = {"v": 1, "h": 0, "s": "OFF1", "b": "b", "k": "", "n": 4, "m": 10, "ty": "quiz", "w": 5, "x": 1, "t": {"ar": "أسس", "en": "Basics"}}
        def url(e): import base64; return "/exam/#o=" + base64.urlsafe_b64encode(json.dumps({**cfg, **({"e": e} if e else {})}).encode()).decode().rstrip("=")
        async def off(e): return await page(br, STU, seed(4), url(e), role="stu", w=390, h=800)
        p = await off(now - 1); ok("offline: an old code is refused", not await vis(p, "#j-form") and "انتهت صلاحية" in await p.inner_text("#j-err")); await p.context.close()
        p = await off(None); ok("offline: codes made before this version still work", await vis(p, "#j-form")); await p.context.close()
        p = await off(now + 10); ok("offline: a fresh code works", await vis(p, "#j-form")); await p.evaluate("document.getElementById('j-name').readOnly||(document.getElementById('j-name').value='علي حسن كريم')")
        await p.evaluate("()=>{const s=document.getElementById('j-stage');s.disabled=false;s.value='1';document.getElementById('j-form').requestSubmit()}"); await p.wait_for_timeout(500); ok("offline: registered", await vis(p, "#b-start"))
        await p.goto(B + "/robots.txt"); await p.goto(B + url(now - 1)); await p.wait_for_timeout(1800); ok("offline: registered on this phone, may come back with the old code", await vis(p, "#j-form")); ok("offline: no script error", not p.errs, p.errs); await p.context.close()
        ses = {"cfg": {"bank": "b", "title": cfg["t"], "type": "quiz", "n": 4, "dur": 10, "weight": 5, "maxExits": 1, "review": 1}, "results": {}, "created": N["__ts"]}
        c = await page(br, TCH, seed(4), "/exam/teacher.html", w=390, h=800); await c.evaluate("s=>{localStorage.setItem('exam-offlist:u1',JSON.stringify(['OFF1']));localStorage.setItem('exam-offsess-OFF1',JSON.stringify(s))}", ses); await c.evaluate("location.hash='off=OFF1'"); await c.reload()
        if os.environ.get("SHOT"): await c.wait_for_timeout(1500); await c.screenshot(path=os.environ["SHOT"] + ".off.png", full_page=True)
        await c.wait_for_selector("#o-join button"); ok("offline dashboard: code shown", await c.evaluate("!!document.querySelector('#s-qr svg,#s-qr img,#s-qr canvas')"))
        await c.click("#o-join button"); await c.wait_for_timeout(200); ok("offline dashboard: joining closed", "أُغلق الانضمام" in await c.inner_text("#s-qr") and not c.errs, c.errs); await c.context.close(); await br.close()
    print(fails, "problems"); sys.exit(1 if fails else 0)
asyncio.run(main())
