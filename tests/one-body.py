"""The desks work as one: a problem solved by one closes for the others, the teacher's notice reaches the section page, a live lecture for one lab
group calls up a simulator. Made-up database of tests/signed-in-audit.py. Usage: python3 tests/one-body.py"""
import asyncio, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, "signed-in-audit.py"), encoding="utf-8").read().split("CHECK = ")[0]
g = {"__file__": os.path.join(os.path.dirname(HERE), "tests", "x.py")}; exec(src, g); T = g["T"]; DID = g["DID"]; D = "depts/" + DID; A = "الأولى_أ_صباحي"
OWN = {"uid": "o1", "email": g["O"], "name": "محمد"}; TCH = {"uid": "u1", "email": "crd@x.iq", "name": "سالم كاظم حسن"}; STU = {"uid": "s1", "email": "s1@x.iq", "name": "علي حسن كريم"}
def data():
    s = g["seed"](4); e = s["exam"]; r = {"stage": "الأولى", "section": "أ", "shift": "صباحي"}
    e[D] = {**g["U"], "halls": [], "days": [0, 1, 2, 3, 4], "at": T(-1)}; e["classes/c1"] = {"name": "شعبة أ", "subjectName": "أسس الهندسة", "teacher": "سالم", "ownerEmail": "crd@x.iq", "code": "ABCDEF", **r, "at": T(-3)}
    for u in ("s1", "s9"): e["classes/c1/members/" + u] = {"uid": u, "email": u + "@x.iq", "name": u, "status": "approved", "at": T(-2)}
    e["classes/c1/meta/roster"] = {"roster": [], "labGroups": {"s1": 1, "s9": 2}, "boards": 2, "at": T(-1)}; e[D + "/people/s1@x.iq"] = {"name": "علي حسن كريم", **r, "msg": [], "at": T(-1)}
    e[D + "/tt/" + A] = {**r, "ay": "2026-2027", "cells": [{"d": 0, "s": 0, "c": "الدوائر", "t": "سالم", "te": "", "h": "1", "k": ""}], "pub": True, "at": T(-1)}
    e[D + "/ann/a1"] = {"title": "إعلان العمادة", "text": "نص", "to": "all", "src": "dean", "by": "crd@x.iq", "byName": "س", "at": T(-1)}; e[D + "/ann/a2"] = {"title": "لشعبة أخرى", "text": "", "to": "stu", "section": "ب", "by": "crd@x.iq", "byName": "س", "at": T(-1)}
    e[D + "/repReqs/q1"] = {"rid": A, "em": "s9@x.iq", "byName": "ممثل", "kind": "sec", "items": [], "text": "التبريد معطل", "st": "new", "reply": "", "at": T(-1)}
    p = lambda em, k, o={}: {"em": em, "name": em, "role": "sub", "did": DID, "k": k, "text": "", "diag": ["ver"], "tch": "", "cls": "", "to": "own", "st": "open", "ask": "", "done": [], "note": "", "ans": "", "by": em, "byName": em, "at": T(-2), **o}
    e["problems/s1@x.iq~verify"] = p("s1@x.iq", "verify"); e["problems/s2@x.iq~verify"] = p("s2@x.iq", "verify"); e["problems/s1@x.iq~mail"] = p("s1@x.iq", "mail")
    e["studentRequests/s1@x.iq"] = {**g["U"], "name": "علي حسن كريم", "status": "pending", "to": "", "at": T(-1)}
    return s
async def main():
    fails = 0
    def ok(name, good, more=""):
        nonlocal fails; fails += not good; print("✓" if good else "✗", name, more if not good else "", flush=True)
    async with g["async_playwright"]() as pw:
        br = await pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        read = lambda p, js: p.evaluate("([D,A])=>{const S=__Sexam();return " + js + "}", [D, A])
        async def at(u, role, url, w=1200): p = await g["page"](br, u, data(), url, role=role, w=w); await p.wait_for_timeout(1500); return p
        p = await at(OWN, "own", "/exam/teacher.html?admin#tab=prob"); await p.wait_for_timeout(5500)
        r = await read(p, "[S['problems/s1@x.iq~verify'].st,S['problems/s2@x.iq~verify'].st,S['problems/s1@x.iq~mail'].st,S['studentRequests/s1@x.iq'].status]"); ok("developer: the verified student's problem and request close, the others stay", r == ["done", "open", "open", "approved"], r)
        x = await p.evaluate("(document.getElementById('c-prob')||document.body).textContent"); ok("developer: solved problems are listed with the reply", "حُلّت خلال آخر 7 أيام (1)" in x, x[:200]); ok("no script error", not p.errs, p.errs); await p.context.close()
        p = await at(OWN, "own", "/exam/dept.html"); await p.wait_for_timeout(5000); r = await read(p, "S['problems/s1@x.iq~verify'].st"); ok("developer: closed from any page, without opening the list", r == "done", r); await p.context.close()
        p = await at(STU, "stu", "/exam/dept.html"); await p.wait_for_timeout(3500); r = await read(p, "S['problems/s1@x.iq~verify'].st"); ok("student: own request closes once verified", r == "done", r); await p.context.close()
        p = await at(STU, "stu", "/exam/my-section.html"); x = await p.inner_text("#ms-root"); ok("student: deanship's notice, week, course and the section's request", all(k in x for k in ("إعلان العمادة", "عمادة الكلية", "الدوائر", "أسس الهندسة", "التبريد معطل")), x[:500]); ok("student: another section's notice is not shown, nor a form", "لشعبة أخرى" not in x and not await p.query_selector("[data-go]")); ok("no script error", not p.errs, p.errs)
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + "/stu.png", full_page=True)
        await p.context.close()
        p = await at(TCH, "tch", "/exam/my-section.html#c=c1"); await p.fill("[data-t]", "امتحان قصير يوم الأحد"); await p.fill("[data-x]", "الفصل الثالث"); await p.click("[data-go]"); await p.wait_for_timeout(900); x = await p.inner_text("#ms-bd"); ok("teacher: the notice is posted", "امتحان قصير يوم الأحد" in x and "أستاذ المقرر الدراسي" in x, x[:300]); ok("teacher: a start button for each lab group", await p.locator("#ms-lv a[href*='grp=']").count() == 2); ok("no script error", not p.errs, p.errs)
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + "/tch.png", full_page=True)
        await p.context.close()
        p = await at(TCH, "tch", "/exam/live.html?start=1&cls=c1&grp=1"); await p.wait_for_selector("#lv-g"); ok("live: the group is chosen from the link", await p.input_value("#lv-g") == "1"); await p.fill("#lv-tt", "التجربة 3"); await p.select_option("#lv-pg", "/vlab/"); await p.click("#lv-go"); await p.wait_for_timeout(3500)
        r = await read(p, "Object.entries(S).filter(([k])=>/^live\\/[^/]+$/.test(k)).map(([k,v])=>[v.uids,v.grp])"); ok("live: only the group's members are invited", r == [[["s1"], "مجموعة المختبر 1"]], r)
        await p.click(".mhl-bar [data-a=sims]"); await p.fill(".mhl-sims input", "DEL"); 
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + "/live.png")
        await p.click(".mhl-sims [data-u*='del003']"); await p.wait_for_timeout(5000); ok("live: the simulator opens and the session goes on", "/vlab/del003/" in p.url and await p.query_selector(".mhl-bar") is not None, p.url)
        r = await read(p, "Object.entries(S).filter(([k])=>/^live\\/.+\\/s\\/now$/.test(k)).map(([k,v])=>v.p)"); ok("live: the followers are sent to it", len(r) == 1 and r[0].startswith("/vlab/del003/"), r); await p.context.close()
        # a simulator that is not free, in a lecture: open to the invited while the teacher shows it, closed otherwise
        def lect(**o):
            d = data(); d["site"].update({"config/sims": {"all": True, "open": ["fund"], "paid": [], "trial": {}, "locked": []}, "roles/s1@x.iq": {"r": "stu"}}); e = d["exam"]
            e["live/L1"] = {"code": "123456", "title": "م", "host": "crd@x.iq", "hostName": "س", "kind": "cls", "cls": ["c1"], "clsNames": ["أ"], "did": "", "meet": "", "page": "/vlab/net/", "state": "live", "at": T(-0.01), "until": T(0.05), **o.get("d", {})}
            e["live/L1/s/now"] = {"p": "/vlab/net/", "ok": 1, "pn": "", "y": 0, "t": T(0), **o.get("s", {})}; return d
        async def stu(d, joined=True, wait=6000):
            p = await g["page"](br, STU, d, "/exam/tasks.html", ss={}, role="stu"); await p.evaluate("([j,s])=>{if(j)sessionStorage.setItem('mhk-live-join',JSON.stringify({id:'L1',code:'123456',title:'م',hostName:'س',meet:'',follow:false}))}", [joined, 0]); await p.goto(g["B"] + "/vlab/net/"); await p.wait_for_timeout(wait); return p
        locked = "document.documentElement.classList.contains('mhk-locked')"
        p = await stu(lect()); ok("lecture: the teacher's simulator opens to an invited student", not await p.evaluate(locked), await p.evaluate("(document.querySelector('.mhk-ov')||{}).innerText")); ok("no script error", not p.errs, p.errs)
        await p.evaluate("()=>{const S=__Sexam();S['live/L1'].state='ended'}"); await p.evaluate("()=>firebase.app('exam').firestore().collection('live').doc('L1').update({state:'ended'})"); 
        for _ in range(30):   # a busy machine takes longer
            await p.wait_for_timeout(1000)
            if await p.evaluate(locked): break
        ok("lecture: it closes when the lecture ends", await p.evaluate(locked)); await p.context.close()
        p = await stu(lect(), joined=False); ok("lecture: closed to one who did not join", await p.evaluate(locked)); await p.context.close()
        for name, o in (("another lab group", {"d": {"uids": ["s9"]}}), ("a lecture hosted by a student", {"d": {"req": "q1"}}), ("another section", {"d": {"cls": ["c9"]}})):
            p = await stu(lect(**o)); ok("lecture: closed for " + name, await p.evaluate(locked)); await p.context.close()
        for name, o in (("the teacher has another page open", {"s": {"p": "/vlab/comm/"}}), ("the teacher has no access to it either", {"s": {"ok": 0}})):
            p = await stu(lect(**o), wait=23500); ok("lecture: closed while " + name, await p.evaluate(locked)); await p.context.close()
        await br.close()
    print(f"{fails} problems"); sys.exit(1 if fails else 0)
asyncio.run(main())
