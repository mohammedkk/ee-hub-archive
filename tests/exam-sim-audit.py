"""An exam built on the simulator, from the student's side: the real exam page on a phone with a touch screen and a made-up database.
The bench is wired and set by touches alone, the reading is recorded, the results are sent, and the paper is handed in.
Usage: python3 tests/exam-sim-audit.py        (CHROME=/path/to/chrome for a browser of your own)"""
import asyncio, os, re, time
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, "exam-exit-audit.py"), encoding="utf-8").read().split("ATT = ")[0].replace("os.path.abspath(__file__)", repr(os.path.abspath(__file__))))
HIDE = "v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))}"
ATT = "__Sexam()['exams/E1/att/s1']"
fails = 0
def ok(n, c, x=""):
    global fails; fails += not c; print("✓" if c else "✗", n, "" if c else x, flush=True)
def sim(lab, x, k=1, **ex):
    s = data(att={}); s["exam"]["exams/E1"].update({"prac": {"none": 1, "sim": {"v": 2, "lab": lab, "k": k, "m": 8, "x": x}}, "nb": 1, **ex}); return s
async def main():
    async with async_playwright() as pw:
        eng = os.environ.get("ENGINE", "chromium")   # ENGINE=webkit: the engine of every browser on an iPhone
        br = await pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"]) if eng == "chromium" else await getattr(pw, eng).launch()
        async def stu(sd, w=390, h=800):
            c0 = br.new_context
            async def touch(**k): return await c0(**k, has_touch=True, is_mobile=True)
            br.new_context = touch
            try: return await page(br, STU, sd, "/exam/#j=E1", role="stu", w=w, h=h)
            finally: br.new_context = c0
        async def begin(p):
            await p.evaluate(STUB); await p.click("#b-start"); await p.wait_for_selector("#exam:not([hidden])"); await p.wait_for_timeout(900)
        async def to_sim(p):
            for _ in range(12):
                if await p.query_selector("#sim-open"): break
                await p.click("#x-next"); await p.wait_for_timeout(150)
            await p.tap("#sim-open"); await p.wait_for_timeout(2000)
            f = next(f for f in p.frames if "sim.html" in f.url); b = await f.query_selector("#xm-top .xb-shut")
            if b and await b.is_visible(): await b.tap(); await p.wait_for_timeout(250)   # the task opens over the bench first
            return f
        async def touch(p, f, sel):
            # bring the part into the middle of the stage, then tap the glass there
            await f.evaluate("""s=>{const e=document.querySelector(s),st=e.closest('.mstage'),c=x=>{const r=x.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};   // WebKit does not scroll to a part of an SVG
              scrollBy(0,st.getBoundingClientRect().top-10);const a=c(e),b=c(st);st.scrollLeft+=a[0]-b[0];st.scrollTop+=a[1]-b[1]}""", sel); await p.wait_for_timeout(150)
            x, y = await f.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", sel)
            b = await (await p.query_selector("#simx iframe")).bounding_box(); await p.touchscreen.tap(b["x"] + x, b["y"] + y); await p.wait_for_timeout(120)
        api = lambda f: f.evaluate("()=>MHKXM.api.answer()")
        async def bench(p, f):
            v = await f.evaluate("()=>MHKXM.q.set.V1")
            for a, b in (("S1+", "M2.V"), ("S1-", "M2.COM")):
                for j in (a, b): await touch(p, f, f'.fj[data-j="{j}"]')
            await touch(p, f, '.pwr[data-n="1"]'); await touch(p, f, '.disp[data-k="V1"]'); await f.fill("#xm-ask input", str(v)); await f.tap("#xm-ask [type=submit]")
            await touch(p, f, '.outb[data-n="1"]'); await p.wait_for_timeout(1500); await f.tap("#xm-rec"); await p.wait_for_timeout(600)
        # 1. the measurements bench
        p = await stu(sim("fund", [1])); await begin(p); f = await to_sim(p); e = await f.evaluate("()=>MHKXM.q.e"); print("  task", e)
        js = await f.evaluate("()=>[...document.querySelectorAll('.fj')].map(e=>e.dataset.j).filter(j=>/^[SM]/.test(j))"); print("  jacks", js)
        globals()["dbg"] = (p, f)
        if e == "e01a":
            await bench(p, f); a = await api(f); ok("bench: wired, set and recorded by touch alone", a["k"] == [1, 1, 1], a); ok("bench: exactly the two cords asked for", len(a["cords"]) == 2, a["cords"])
        w = await f.evaluate("()=>document.getElementById('fpanel').style.width"); await f.tap("#fzin"); ok("bench: + makes it larger", float((await f.evaluate("()=>document.getElementById('fpanel').style.width"))[:-2]) > float(w[:-2]), w)
        at = await p.evaluate(ATT); ok("working in the simulator is not an exit", at["exits"] == 0, at)
        await p.reload(); await p.wait_for_timeout(2000); await begin(p); f = await to_sim(p); b = await api(f); ok("a reload keeps the cords and the readings", b["cords"] == a["cords"] and len(b["rows"]) == 1 and b["k"] == [1, 1, 1], b)
        await p.tap("#sim-fin"); await p.tap("#sim-q [data-y]"); await p.wait_for_timeout(1200); at = await p.evaluate(ATT); s = json.loads(at["ans"].get("sim-1", "{}")); ok("sent: the results reach the server and the bench closes", s.get("k") == [1, 1, 1] and s.get("done") == 1 and not await p.query_selector("#simx"), at); ok("no script error", not p.errs, p.errs)
        await p.context.close()
        # 2. ended by the teacher while the bench is open
        p = await stu(sim("fund", [1])); await begin(p); f = await to_sim(p); await touch(p, f, '.fj[data-j="S1+"]'); await touch(p, f, '.fj[data-j="M2.V"]'); await p.wait_for_timeout(700)
        await p.evaluate(HIDE, True); await p.wait_for_timeout(300); at = await p.evaluate(ATT); d = json.loads(at["ans"].get("simd-1", "{}")); ok("leaving the screen: the open task's work is on the server", len(d.get("cords", [])) == 1 and "sim-1" not in at["ans"], at)
        await p.evaluate(HIDE, False)
        await p.evaluate("EXA.firestore().collection('exams').doc('E1').collection('att').doc('s1').update({done:true,forced:'teacher',endWhy:['talk']})"); await p.wait_for_timeout(700)
        ok("ended by the teacher: the bench closes", not await p.query_selector("#simx") and "أنهى المراقب" in await p.inner_text("#d-why")); ok("no script error", not p.errs, p.errs); await p.context.close()
        # what was kept is marked when the results were never sent; marks without work are not
        p = await stu(sim("fund", [1]))
        g = await p.evaluate('''()=>{const X=EXAM,b={questions:[{id:'q0',x:1,ty:'tf',a:true}]},c={n:1,filter:null,pr:0,prac:{none:1,sim:{v:2,lab:'fund',k:1,m:8,x:[1]}}},e=X.simTasks(c.prac.sim,'z')[0].e,w={k:[1,1,1],e,cords:[['a','b']],rows:[{x:'1'}]},S=a=>X.assessPaper(b,c,'z',null,a).ok,j=JSON.stringify;
          return [S({'simd-1':j(w)}),S({'sim-1':j({...w,k:[1,0,0]}),'simd-1':j(w)}),S({'sim-1':j({k:[1,1,1],e})}),S({'sim-1':j({...w,e:'zz'})}),S({'sim-1':j(w)})]}''')
        ok("marking: kept work counts, the sent answer comes first, marks without work do not", g == [3, 1, 0, 0, 3], g); await p.context.close()
        # 3. time runs out with the bench open
        p = await stu(sim("fund", [1])); await begin(p); f = await to_sim(p); await touch(p, f, '.fj[data-j="S1+"]'); await touch(p, f, '.fj[data-j="M2.V"]'); await p.wait_for_timeout(600)
        await p.evaluate("()=>{const n=Date.now.bind(Date),q=performance.now.bind(performance);Date.now=()=>n()+9*60000;performance.now=()=>q()+9*60000}"); await p.wait_for_timeout(2500); at = await p.evaluate(ATT); s = json.loads(at["ans"].get("sim-1", "{}")); ok("time up: what was wired is sent", s.get("by") == "time" and len(s.get("cords", [])) == 1, at); await p.context.close()
        # the connection drops before the bench opens: told so, the clock does not start, and another try works
        p = await stu(sim("fund", [1])); await begin(p); stop = lambda r: r.abort(); await p.route("**/exam/sim.html", stop)
        for _ in range(12):
            if await p.query_selector("#sim-open"): break
            await p.click("#x-next"); await p.wait_for_timeout(150)
        await p.tap("#sim-open"); await p.wait_for_selector("#sim-q [data-again]", timeout=14000); k = "()=>Object.keys(localStorage).filter(k=>k.includes('exam-qend-')).length"
        ok("no connection: the student is told and the task's time has not started", "لم يبدأ بعد" in await p.inner_text("#sim-q") and await p.evaluate(k) == 0)
        await p.unroute("**/exam/sim.html"); await p.tap("#sim-q [data-again]"); await p.wait_for_timeout(2500)
        ok("another try opens the bench and starts the time", any("sim.html" in f.url for f in p.frames) and await p.evaluate("()=>!!document.querySelector('#simx iframe').contentWindow.MHKXM.api&&document.getElementById('sim-q').hidden") and await p.evaluate(k) == 1); await p.context.close()
        # extra minutes from the teacher reach the open task's own clock, and a question's own clock
        for qt in (0, 60):
            p = await stu(sim("fund", [1], **({"qt": qt} if qt else {}))); await begin(p); f = await to_sim(p); sec = "()=>{const [m,s]=document.getElementById('sim-t').textContent.split(':').map(Number);return m*60+s}"; t0 = await p.evaluate(sec)
            await p.evaluate("EXA.firestore().collection('exams').doc('E1').collection('att').doc('s1').update({extra:5})"); await p.wait_for_timeout(1300); t1 = await p.evaluate(sec)
            ok(f"five more minutes reach the open task ({'a clock per question' if qt else 'one clock'})", 285 <= t1 - t0 <= 301, (t0, t1))
            if not qt:
                await f.evaluate("()=>{for(let i=0;i<130;i++)document.getElementById('frec').click()}"); ok("recording stops at 100 readings", len((await api(f))["rows"]) == 100)
            ok("no script error", not p.errs, p.errs); await p.context.close()
        # a phone whose clock is wrong gets the same time as everyone else
        for mn in (20, -20):
            for qt in (0, 60):
                p = await stu(sim("fund", [1], **({"qt": qt} if qt else {}))); await p.evaluate("m=>{const n=Date.now.bind(Date);window.__serverNow=n;Date.now=()=>n()+m*60000}", mn); await p.evaluate(STUB); await p.click("#b-start"); await p.wait_for_timeout(2500)
                a = await p.evaluate(ATT); m, s = map(int, re.sub(r"[^0-9:]", "", await p.inner_text("#x-timer") or "0:0").split(":")); ok(f"phone clock {mn:+d} min, {'a clock per question' if qt else 'one clock'}: the right time is left", not a["done"] and (440 <= m * 60 + s <= 481 if qt else abs(m * 60 + s - (1080 - (time.time() - N["__ts"] / 1000))) < 8), (m, s, a.get("forced"))); await p.context.close()
        # the student sets the clock back during the exam
        p = await stu(sim("fund", [1])); await begin(p); sec = "()=>{const [m,s]=document.getElementById('x-timer').textContent.replace(/[^0-9:]/g,'').split(':').map(Number);return m*60+s}"; t0 = await p.evaluate(sec)
        await p.evaluate("()=>{const n=Date.now.bind(Date);window.__serverNow=n;Date.now=()=>n()-9*60000}"); await p.wait_for_timeout(12500); t1 = await p.evaluate(sec); ok("setting the clock back during the exam gains nothing", t1 <= t0, (t0, t1)); await p.context.close()
        # 4. the digital trainer
        p = await stu(sim("del003", [4])); await begin(p); f = await to_sim(p); io = await f.evaluate("()=>MHKXM.q.io"); print("  digital", io); a, y = io["i"][0], io["o"][0]
        for x, z in (("VCC", "not1.14"), ("GND", "not1.7"), (a, "not1.1"), ("not1.2", y)):
            for j in (x, z):
                q = [k for k in await f.evaluate("()=>[...document.querySelectorAll('.dj')].map(e=>e.dataset.j)") if k == j or (j in ("VCC", "GND") and re.fullmatch({"VCC": r"V\d+", "GND": r"G\d+"}[j], k))]
                await touch(p, f, f'.dj[data-j="{q[0]}"]')
        await touch(p, f, ".pwr"); await p.wait_for_timeout(300); await f.tap("#xm-rec"); await touch(p, f, f'.sw[data-s="{int(a[1:]) - 1}"]'); await p.wait_for_timeout(300); await f.tap("#xm-rec"); await p.wait_for_timeout(300)
        d = await api(f); ok("digital trainer: a NOT gate wired, supplied and recorded by touch alone", d["k"] == [1, 1, 1] and len(d["cords"]) == 4, d); ok("no script error", not p.errs, p.errs)
        full = await f.evaluate("()=>MHKXM.finish()"); await p.context.close()
        # 5. the teacher's dashboard marks the tasks itself: a true answer, a forged one, and one from before the circuits were kept
        def answers(o):
            bad = json.loads(json.dumps(o)); old = json.loads(json.dumps(o))
            for x in bad["rows"]:
                if x.get("s"): x["s"]["w"] = []
            bad["cords"] = bad["cords"][:1]; [x.pop("s", None) for x in old["rows"]]; return o, bad, old
        # each student's switches and lamps come from their own seed, so each paper is answered for its own task
        p = await stu(sim("del003", [4])); bank = {"id": "b", "lab": "digital", "title": {"ar": "التقنيات", "en": "Digital"}, "subject": {"ar": "التقنيات", "en": "Digital"}, "experiments": {"4": ["بوابة NOT", "NOT gate"]}, "questions": [{"id": f"t{i}", "x": 4, "c": "t", "ty": "tf", "t": f"س{i}", "a": True} for i in range(8)]}
        g = await p.evaluate("""b=>{const X=EXAM,c={...__Sexam()['exams/E1'],review:0};return ['s1','s2','s3'].map(u=>[X.simTasks(c.prac.sim,'E1:'+u)[0].io,X.assessPaper(b,c,'E1:'+u,null,{}).ids])}""", bank); await p.context.close()
        base = json.loads(full); rows = {}
        for u, (jo, _), kind in zip(("s1", "s2", "s3"), g, (0, 1, 2)):
            m = {io["i"][0]: jo["i"][0], io["o"][0]: jo["o"][0]}; o = json.loads(full); fix = lambda w: [[m.get(j, j) for j in c] for c in w]; o["cords"] = fix(o["cords"])
            for x in o["rows"]:
                if x.get("s"): x["s"]["w"] = fix(x["s"]["w"])
            o["done"] = 1; rows[u] = answers(o)[kind]
            if u == "s1": rows[u] = {**rows[u], "cords": []}   # the board was cleared after recording
        sd = sim("del003", [4], review=0); sd["exam"]["examBanks/b"] = {"ownerEmail": "crd@x.iq", "json": json.dumps(bank)}
        at = lambda u, n: {"ids": dict(zip(("s1", "s2", "s3"), (x[1] for x in g)))[u], "uid": u, "name": n, "stage": "1", "joined": N, "started": N, "ans": {"sim-1": json.dumps(rows[u])}, "exits": 0, "done": True, "doneAt": N}
        for u, n in (("s1", "زينب علي حسن"), ("s2", "حسن كريم عبد"), ("s3", "مريم سعد جاسم")): sd["exam"][f"exams/E1/att/{u}"] = at(u, n)
        p = await page(br, TCH, sd, "/exam/teacher.html#s=E1", w=390, h=800); await p.wait_for_selector("#s-rows tr[data-u=s1]")
        await p.wait_for_timeout(9000); t = {u: await p.inner_text(f"#s-rows tr[data-u={u}]") for u in rows}; a = {u: await p.evaluate("u=>__Sexam()['exams/E1/att/'+u]", u) for u in rows}
        ok("dashboard: a true answer keeps its points, without a warning", a["s1"].get("score") == 3 and "إعادة التنفيذ" not in t["s1"] and "لم يُتحقق" not in t["s1"], (t["s1"], a["s1"].get("score")))
        ok("dashboard: a forged answer is corrected and marked", a["s2"].get("score") == 0 and "لا تطابق إعادة التنفيذ" in t["s2"], (t["s2"], a["s2"].get("score")))
        ok("dashboard: an answer without its circuits is not marked by itself; the teacher is asked", a["s3"].get("mark") is None and not await p.evaluate("()=>Object.keys(__Sexam()).some(k=>/results/.test(k)&&k.includes('s3'))") and "بانتظار قرارك" in t["s3"] and "احتساب ما ثبت هنا فقط" in t["s3"], (t["s3"], a["s3"].get("mark")))
        if os.environ.get("SHOT"): await (await p.query_selector("#s-rows tr[data-u=s3]")).screenshot(path=os.environ["SHOT"] + ".dec.png")
        sk = await p.evaluate("()=>{const d=document.getElementById('s-skills');if(!d)return '';d.open=true;return [...d.querySelectorAll('tbody tr:not(.mk-off) .simt-c')].map(e=>e.textContent)+' | '+d.querySelector('.msg').textContent}")
        ok("dashboard: the class's work is read by skill", sk.startswith("50%,50%,50%") and "متقاربة" in sk, sk)
        w = await p.evaluate("""()=>{const X=EXAM,c={prac:{sim:{v:2,lab:'fund',k:1,m:8,x:[1]}}},L=X.simSkills(c,'S',[...Array(10)].map((_,i)=>({uid:'u'+i,ans:i<9?{'sim-1':JSON.stringify({k:[1,i%2,i<2?1:0]})}:{}})));return [L.reduce((s,g)=>s+g.n,0),L.reduce((s,g)=>s+g.none,0),X.simSkillsHTML(L).includes('أضعف مهارة عند الطلاب: القراءات')]}"""); ok("skills: the weakest one is named, and a task not done counts", w == [10, 1, True], w)
        if os.environ.get("SHOT"): await p.evaluate("document.getElementById('s-skills').scrollIntoView()"); await p.screenshot(path=os.environ["SHOT"] + ".skills.png")
        await p.click("[data-see=s2]"); t = await p.inner_text("dialog[open]"); ok("dashboard: the paper says what was claimed and what is counted", "أرسل 3 من 3" in t, t[:300])
        await p.evaluate("document.querySelector('dialog[open]').close()"); await p.click("[data-see=s1]"); await p.click("dialog[open] [data-simv]"); await p.wait_for_timeout(2500); n = await next(f for f in p.frames if "sim.html" in f.url).evaluate("()=>MHKXM.api.edit.cords.length")
        ok("dashboard: a board cleared after recording is shown as it was when recorded", n == 4 and "سُجّلت عليها آخر قراءة" in await p.inner_text("dialog[open]"), n)
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"])
        ok("no script error, nothing left behind", not p.errs and not await p.query_selector("body > iframe[aria-hidden]"), p.errs)
        await p.context.close()
        # 7. the waiting room: the bench is practised by touch before any clock, closes when the exam starts, and is not offered after it
        for lab, j in (("fund", ("S1+", "M2.V")), ("del003", ("S1", "L1"))):
            s = sim(lab, [4] if lab == "del003" else [3]); s["exam"]["exams/E1"].update({"status": "open"}); s["exam"]["exams/E1"].pop("startAt", None)
            s["exam"]["exams/E1/att/s1"] = {"uid": "s1", "name": "طالب أول تجربة", "stage": "الأولى", "ans": {}, "exits": 0, "done": False}
            c = "f" if lab == "fund" else "d"; p = await stu(s); await p.wait_for_selector("#rd-sim"); before = await p.evaluate("JSON.stringify(__Sexam())"); await p.tap("#rd-sim"); await p.wait_for_timeout(2500); f = next(f for f in p.frames if "sim.html" in f.url)
            async def tap(sel):
                await f.evaluate("""s=>{const e=document.querySelector(s),st=e.closest('.mstage'),c=x=>{const r=x.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};scrollBy(0,st.getBoundingClientRect().top-10);const a=c(e),b=c(st);st.scrollLeft+=a[0]-b[0];st.scrollTop+=a[1]-b[1]}""", sel); await p.wait_for_timeout(150)
                x, y = await f.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", sel); b = await (await p.query_selector("#sim-warm iframe")).bounding_box(); await p.touchscreen.tap(b["x"] + x, b["y"] + y); await p.wait_for_timeout(400)
            on = "()=>+document.querySelector('.simt-steps').dataset.n"; ok(f"practice {lab}: opens with nothing ticked and no diagram", await p.evaluate(on) == 0 and await f.evaluate("()=>document.getElementById('xm-top').offsetHeight===0"))
            if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + f".warm-{lab}.png")
            await f.tap(f"#{c}zin"); await p.wait_for_timeout(400); a1 = await p.evaluate(on)
            for k in j: await tap(f'.{c}j[data-j="{k}"]')
            a2 = await p.evaluate(on)
            async def drop(): await f.tap(f"#{c}undo"); await p.wait_for_timeout(400)
            async def rec():
                if c == "d": await tap(".pwr")
                await f.tap("#xm-rec"); await p.wait_for_timeout(500)
                if c == "d": await tap(".pwr")
            await (drop if c == "f" else rec)(); a3 = await p.evaluate(on); await (rec if c == "f" else drop)(); t = await p.inner_text(".simt-steps")
            ok(f"practice {lab}: each step is ticked as it is done", [a1, a2, a3] == [1, 2, 3] and "أنت جاهز" in t, [a1, a2, a3, t])
            ok(f"practice {lab}: nothing reaches the database", before == await p.evaluate("JSON.stringify(__Sexam())"))
            await p.evaluate("EXA.firestore().collection('exams').doc('E1').update({status:'running',startAt:firebase.firestore.Timestamp.fromMillis(Date.now())})"); await p.wait_for_timeout(700)
            ok(f"practice {lab}: closes when the exam starts", not await p.query_selector("#sim-warm") and not await p.query_selector("#rd-sim") and await p.is_visible("#b-start"))
            await begin(p); f2 = await to_sim(p); ok(f"practice {lab}: the exam's bench starts empty and with its own task", await f2.evaluate("()=>MHKXM.api.edit.cords.length===0&&MHKXM.api.rows()===0&&!MHKXM.q.warm")); ok("no script error", not p.errs, p.errs); await p.context.close()
        # 8. once the mark is sent the student sees where it came from; before that, or when the page marked it lower, nothing is shown
        s = sim("fund", [1]); s["exam"]["exams/E1"].update({"status": "ended"}); p = await stu(s)
        r = await p.evaluate("""()=>{const X=EXAM,sm={v:2,lab:'fund',k:1,m:8,x:[1]},q=X.simTasks(sm,'E1:s1')[0],v=JSON.stringify({e:q.e,k:[1,.5,0],cords:[[1,2]],rows:[{}]}),a={ans:{'sim-1':v},mark:3,sP:1.5};
          const t=h=>{const d=document.createElement('div');d.innerHTML=h;return d.querySelector('.simr-k')?d.querySelector('.simr-k').textContent:''};return [t(X.simResult(sm,'E1:s1',a)),X.simResult(sm,'E1:s1',{...a,mark:null}),X.simResult(sm,'E1:s1',{...a,sP:0}),X.simResult(sm,'E1:s1',{...a,ans:{}}).includes('لم تنفّذ')]}""")
        ok("result: circuit, settings and readings shown only with a sent mark", all(x in r[0] for x in "✅🟡❌") and r[1:] == ["", "", True], r); await p.context.close()
        s["exam"]["exams/E1/att/s1"] = {"uid": "s1", "name": "طالب أول تجربة", "stage": "الأولى", "exits": 0, "done": True, "started": 1, "score": 1.5, "total": 7, "sP": 1.5, "nP": 3, "sT": 0, "nT": 4, "ids": ["sim-1"], "ans": {}}
        p = await stu(s); q = await p.evaluate("()=>EXAM.simTasks({v:2,lab:'fund',k:1,m:8,x:[1]},'E1:s1')[0].e"); n0 = await p.query_selector(".simr")
        await p.evaluate("v=>EXA.firestore().collection('exams').doc('E1').collection('att').doc('s1').update({mark:1,ans:{'sim-1':v}})", json.dumps({"e": q, "k": [1, .5, 0], "cords": [["a", "b"]], "rows": [{}]})); await p.wait_for_timeout(600)
        ok("result: appears on the student's page when the mark arrives", not n0 and bool(await p.query_selector(".simr")), await p.inner_text("#d-score"))
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + ".res.png", full_page=True)
        await p.tap("[data-simr]"); await p.wait_for_timeout(2500); f = next(f for f in p.frames if "sim.html" in f.url); ok("result: the student looks at the circuit and cannot change it", await f.evaluate("()=>MHKXM.view&&!document.getElementById('xm-bar')&&getComputedStyle(document.getElementById('fpanel')).pointerEvents==='none'")); await p.evaluate("document.getElementById('sim-mine').close()")
        ok("no script error", not p.errs, p.errs); await p.context.close()
        # 9. a phone, upright and on its side: the bench fills the screen, and one press brings every instrument whole into view
        for lab in ("fund", "del003"):
            for w, h, need in ((1366, 680, .4), (800, 360, .8), (390, 800, .5)):
                if w != 1366: await p.context.close()
                p = await stu(sim(lab, [3] if lab == "fund" else [4]), w, h); await begin(p); f = await to_sim(p); c = "f" if lab == "fund" else "d"
                g = await f.evaluate("""c=>{const st=document.querySelector('.mstage'),s=st.getBoundingClientRect(),P=document.getElementById(c+'panel'),A=MHKXM.api,bad=[];
                  A.places.forEach((q,i)=>{document.querySelector(`.xm-nav [data-i="${i}"]`).click();const r=P.getBoundingClientRect(),k=r.width/P.viewBox.baseVal.width,[x,y,w,h]=q[2],cx=r.left+(x+w/2)*k,cy=r.top+(y+h/2)*k,s=st.getBoundingClientRect();
                    if(cx<s.left||cx>s.right||cy<s.top||cy>s.bottom||w*k>s.width*1.02)bad.push(q[1])});
                  const b=document.getElementById('xm-bar').getBoundingClientRect();return {share:s.height/innerHeight,bad,bar:b.bottom<=innerHeight+1&&b.height>0,page:document.documentElement.scrollWidth<=innerWidth+1}}""", c)
                ok(f"phone {lab} {w}x{h}: the bench has the screen and every instrument is one press away", g["share"] > need and not g["bad"] and g["bar"] and g["page"], g)
                if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + f".{lab}-{w}.png")
            await f.tap("[data-s=task]"); v1 = await f.is_visible("#xm-task"); await f.tap("[data-s=rows]"); v2 = [await f.is_visible("#xm-task"), await f.is_visible(f"#{c}tab")]; await f.tap(".mgrid .xb-shut"); v3 = await f.is_visible(f"#{c}tab")
            ok(f"phone {lab}: the task and the table open over the bench, one at a time, and close", v1 and v2 == [False, True] and not v3, [v1, v2, v3])
            await f.tap("#xm-rec"); await p.wait_for_timeout(300); s = await f.inner_text(".xb-say"); ok(f"phone {lab}: an empty reading or no power is said plainly", ("فارغة" in s) if lab == "fund" else ("POWER" in s), s)
            # the connection drops with the bench open, then comes back
            if lab == "fund":
                await p.evaluate("()=>{Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false});dispatchEvent(new Event('offline'))}"); n = await p.inner_text("#simx .xnet"); await p.evaluate("()=>{Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});dispatchEvent(new Event('online'))}"); await p.wait_for_timeout(300); n2 = await p.inner_text("#simx .xnet"); await p.wait_for_timeout(4300)
                ok("connection: told when it drops and when it is back, then the line goes", "انقطع الاتصال" in n and "عاد الاتصال" in n2 and not await p.query_selector(".xnet"), [n, n2]); ok("connection: the bench is still open", bool(await p.query_selector("#simx iframe")))
            ok("no script error", not p.errs, p.errs); await p.context.close()
        # 10. the teacher sees who is at work on the bench now, and an open task is not counted as answered
        s = sim("fund", [1]); s["exam"]["exams/E1/att/s1"] = {"uid": "s1", "name": "طالب أول تجربة", "stage": "الأولى", "exits": 0, "done": False, "started": {"m": int(time.time() * 1000)}, "ids": ["sim-1", "q0", "q1", "q2", "q3"], "ans": {"simd-1": json.dumps({"k": [0, 0, 0], "cords": [["a", "b"], ["c", "d"]], "rows": [{}]})}}
        p = await page(br, TCH, s, "/exam/teacher.html#s=E1", w=390, h=800); await p.wait_for_selector("#s-rows tr[data-u=s1]"); await p.wait_for_timeout(800); r = await p.inner_text("#s-rows tr[data-u=s1]")
        ok("teacher: sees the open task's cords and readings live", "يعمل على المحاكي الآن" in r and "الأسلاك: 2" in r and "القراءات: 1" in r and "0/5" in r, r); ok("no script error", not p.errs, p.errs); await p.context.close()
        # 11. a busy computer: an answer whose check does not open in time is tried again and marked; one that never opens is said so, and the button checks it later
        p = await page(br, TCH, sim("fund", [1]), "/exam/teacher.html", w=1000, h=800); await p.wait_for_timeout(1200); st = {"stall": 0, "n": 0}
        async def slow(r):
            st["n"] += 1
            if st["n"] <= st["stall"]: return   # never answered
            await r.continue_()
        await p.route("**/exam/sim.html*", slow)
        RUN = """v=>new Promise(res=>{const X=EXAM,cfg={prac:{sim:{v:2,lab:'fund',k:1,m:8,x:[1]}}},q=X.simTasks(cfg.prac.sim,'z')[0];X.simWaits=[1500,2500,9000];window.__go=()=>{const r=X.simRecheck(cfg,'z',{'sim-1':JSON.stringify({e:q.e,k:[1,1,1],cords:[],rows:[],v})},window.__cb);if(!r.wait)window.__out(JSON.parse(r.ans['sim-1']))};window.__out=res;window.__cb=()=>window.__go();window.__go()})"""
        st.update(stall=2, n=0); o = await p.evaluate(RUN, 1); ok("busy computer: a late check is tried again, and the false claim is corrected", o["chk"] == "fix" and sum(o["k"]) == 0 and st["n"] == 3, (o, st))
        st.update(stall=99, n=0); o = await p.evaluate(RUN, 2); n = st["n"]; h = await p.evaluate("o=>EXAM.simChkTag(o,1)", o); ok("unreachable simulator: stops after three and offers another check", o["chk"] == "err" and n == 3 and "data-simre" in h, (o, n))
        st.update(stall=0, n=0); o = await p.evaluate("()=>new Promise(r=>{window.__out=r;EXAM.simRetry()})"); ok("check again: the answer is marked", o["chk"] == "fix" and await p.evaluate("()=>EXAM.simRetry()") == 0, o); ok("no script error", not p.errs, p.errs); await p.context.close()
        # 12. the teacher's one-press decision on points nobody could check, for a marked exam and one with review; then a second sitting
        for rev in (0, 1):
            s2 = {**sd, "exam": {**sd["exam"], "exams/E1": {**sd["exam"]["exams/E1"], "review": rev, "status": "ended"}, "approved/hasan@x.iq": {"by": "crd@x.iq", "name": "حسن كريم عبد", "stage": "1"}, "approved/ali@x.iq": {"by": "crd@x.iq", "name": "علي سعد", "stage": "1"}}}
            for pick, want in (("safe", None), ("claim", 3)):
                p = await page(br, TCH, s2, "/exam/teacher.html#s=E1", w=1200, h=900); await p.wait_for_selector("[data-dec]", timeout=20000)
                L = await p.evaluate("()=>[...document.querySelectorAll('[data-dec]')].map(b=>[b.dataset.dec,b.textContent])"); await p.click(f"[data-dec={pick}]"); await p.wait_for_timeout(1500)
                GET = "()=>{const a=__Sexam()['exams/E1/att/s3'];return [a.score,a.total,a.mark]}"; m = await p.evaluate(GET); tx = await p.inner_text("#s-rows tr[data-u=s3]")
                ok(f"decision (review {rev}): {pick} is saved as chosen", len(L) == 2 and (m[0] == want if want else m[0] < 3) and m[2] is not None and "بانتظار قرارك" not in tx, (L, m, tx))
                await p.wait_for_timeout(700); ok("decision: marking again does not undo it", m == await p.evaluate(GET)); ok("no script error", not p.errs, p.errs)
                if rev and pick == "claim":
                    await p.click("#s-redo"); await p.wait_for_selector("#redo"); await p.wait_for_timeout(400)
                    if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + ".redo.png")
                    await p.check('#redo tr:has-text("حسن كريم") [data-i]'); await p.click("#redo [data-go]"); await p.wait_for_timeout(2500)
                    v = await p.evaluate("()=>({cls:document.getElementById('f-class').value,n:(document.getElementById('rs-n')||{}).textContent,sim:document.getElementById('sx-on').checked,msg:(document.getElementById('pk-msg')||{}).textContent,open:!!document.getElementById('redo')})")
                    ok("second sitting: the exam is prepared again for the ticked student", v["cls"] == "@pick" and v["sim"] and not v["open"] and "حُدّد 1" in (v["msg"] or "") and v["n"].startswith("1 "), v)
                await p.context.close()
        # 6. before the exam: the teacher sees every task that can come and tries one as a student gets it
        p = await page(br, TCH, sd, "/exam/teacher.html", w=1240, h=860); await p.wait_for_timeout(1500)
        await p.evaluate("()=>{const c=document.getElementById('sx-on');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('sx-list').click()}"); await p.wait_for_timeout(700); n = await p.evaluate("()=>document.querySelectorAll('.simt-list [data-try]').length"); ok("teacher: the whole list of tasks", n > 10, n)
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + ".list.png")
        await p.click(".simt-list .mhk-cx"); await p.wait_for_timeout(400); await p.evaluate("()=>EXAM.simBrowse('fund',EXAM.simPool('fund',[]),8)"); await p.wait_for_timeout(500)
        await p.click(".simt-list [data-try='0']"); await p.wait_for_timeout(2500); f = next(f for f in p.frames if "sim.html" in f.url); before = await p.evaluate("JSON.stringify(__Sexam())")
        await p.click("[data-mark]"); t0 = await p.inner_text(".simt-res"); await f.evaluate("()=>{const x=MHKXM.api.edit;x.set([['S1+','M2.V'],['S1-','M2.COM']])}"); await p.click("[data-mark]"); t1 = await p.inner_text(".simt-res")
        ok("teacher: a task is tried and marked, and nothing is saved", "0 / 3" in t0 and t1 != t0 and before == await p.evaluate("JSON.stringify(__Sexam())"), (t0, t1))
        if os.environ.get("SHOT"): await p.screenshot(path=os.environ["SHOT"] + ".try.png")
        await p.click(".simt-run .mhk-cx"); await p.wait_for_timeout(400); ok("teacher: closing the trial goes back to the list", not await p.query_selector(".simt-run") and bool(await p.query_selector(".simt-list[open]"))); ok("no script error", not p.errs, p.errs); await p.context.close(); await br.close()
    print(f"{fails} problems"); sys.exit(1 if fails else 0)
asyncio.run(main())
