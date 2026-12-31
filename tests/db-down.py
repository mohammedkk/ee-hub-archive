"""When the database does not answer (daily limit reached, no connection, no reply), a verified person is told exactly that, with a button to try
again. He is never told that he has no permission, no bare code is shown, and no page stays empty. Run by .github/workflows/ui-audit.yml.
Usage: python3 tests/db-down.py        (SHOTS=/folder keeps pictures)"""
import asyncio, os, re, sys
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "signed-in-audit.py"), encoding="utf-8").read()
exec(compile(src.split("async def main")[0].replace("os.path.abspath(__file__)", repr(os.path.abspath(__file__))), "signed-in-audit", "exec"))
KEY = "if(name==='exam')__C.D=Doc;"; assert FB.count(KEY) == 1
FB = FB.replace(KEY, """if(window.__FAIL){const M=window.__FAIL,er=()=>Object.assign(new Error('x'),{code:M==='quota'?'resource-exhausted':'unavailable'}),g=()=>M==='hang'?new Promise(()=>{}):Promise.reject(er()),o=(...a)=>{const f=a.filter(x=>typeof x==='function')[1];if(f&&M!=='hang')setTimeout(()=>f(er()));return()=>{}};for(const C of [Doc,Q]){C.prototype.get=g;C.prototype.onSnapshot=o}}const fr={app:{name:name==='site'?'[DEFAULT]':name,auth:()=>({currentUser:users?{uid:users.uid,email:users.email}:null})}};for(const C of [Doc,Q])Object.defineProperty(C.prototype,'firestore',{get:()=>fr});if(name==='exam')__C.Qy=Q;""" + KEY).replace("CollectionReference:__C.Q,", "CollectionReference:__C.Q,Query:__C.Qy,")   # Query: so that assets/db.js runs here as on the site
assert "Query:__C.Qy" in FB
T1 = {"uid": "u1", "email": "crd@x.iq", "name": "سالم كاظم"}; S9 = {"uid": "s1", "email": "s1@x.iq", "name": "علي حسن"}
P = [(T1, "/account.html", "tch"), (T1, "/exam/teacher.html", "tch"), (T1, "/exam/coordinator.html", "tch"), (T1, "/exam/section.html#c=c1", "tch"), (T1, "/exam/dept.html", "tch"), (T1, "/exam/committee.html", "tch"), (T1, "/exam/attendance.html", "tch"), (T1, "/exam/live.html", "tch"),
     (T1, "/exam/tasks.html", "tch"), (T1, "/exam/booking.html", "tch"), (T1, "/exam/devices.html", "tch"), (T1, "/exam/invigilator.html", "tch"), (S9, "/account.html", "stu"), (S9, "/exam/my-section.html", "stu"), (S9, "/exam/dept.html", "stu"), (S9, "/exam/tasks.html", "stu")]
SAY = {"quota": "حدّها اليومي", "off": "تعذّر الاتصال بقاعدة البيانات", "hang": "تتأخر في الرد"}
WRONG = re.compile(r"غير مخصّصة|سُجّلت هذه المحاولة|للأساتذة الموثّقين|للطلبة الموثّقين|للطلبة والأساتذة الموثّقين|هذه اللوحة لمقرر|لأعضاء اللجنة|اطلب التوثيق|resource-exhausted|\bunavailable\b|ينقصك")
async def main():
    global EXTRA; bad = 0
    async with async_playwright() as pw:
        br = await pw.chromium.launch(args=["--no-sandbox"])
        for mode in SAY:
            EXTRA = f"window.__FAIL='{mode}';"
            for u, url, r in P:
                if os.environ.get('ONLY') and os.environ['ONLY'] not in url: continue
                p = await page(br, u, full(), url, role=r, w=390, h=844); await p.wait_for_timeout(10500 if mode == "hang" else 3000)
                t = re.sub(r"\s+", " ", await p.evaluate("document.querySelector('main').innerText")); w = WRONG.search(t); ok = SAY[mode] in t and "إعادة المحاولة" in t and not w and not p.errs; bad += not ok
                print("✓" if ok else "✗", mode, r, url, "" if ok else (w and w[0], t[:200], p.errs[:1]), flush=True)
                if os.environ.get("SHOTS"): await p.screenshot(path=f"{os.environ['SHOTS']}/{mode}-{r}-{re.sub(r'[^a-z]', '', url.split('#')[0])}.png")
                await p.context.close()
        await br.close()
    print(bad, "problems"); sys.exit(1 if bad else 0)
asyncio.run(main())
