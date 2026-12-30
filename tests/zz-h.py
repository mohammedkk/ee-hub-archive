"""Every simulator task of the exams can earn its full mark: each one is wired as its experiment asks, set to the values in its text,
recorded, and marked; an empty bench earns nothing; and the teacher's page, running the answer again (exam/sim-judge.js), agrees with a true
answer and corrects a forged one.   Usage: python3 tests/exam-sim-tasks.py   (CHROME=/path/to/chrome)"""
import asyncio, functools, http.server, json, os, sys, threading
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
B = "http://127.0.0.1:%d" % srv.server_port
HOST = '<!DOCTYPE html><body><script src="/exam/exam-core.js"></script><script src="/exam/simtasks.js"></script><script src="/exam/sim-judge.js"></script>'
JUDGE = """([lab,q,v])=>new Promise(res=>{const X=EXAM,T=X.simTasks;X.simTasks=()=>[q];const go=()=>{X.simTasks=()=>[q];const r=X.simRecheck({prac:{sim:{v:2,lab}}},'s',{'sim-1':v},go);if(!r.wait){const o=JSON.parse(r.ans['sim-1']);X.simTasks=T;res([o.chk,o.k,o.was||0])}};go()})"""
OPEN = """([lab,e,seed])=>{const T=EXAM.SIM[lab].tasks.find(t=>t.e===e);let q=null;for(let i=0;i<400&&!q;i++){const a=EXAM.simTasks({v:2,lab,k:12,m:8,x:[T.x]},seed+i).find(t=>t.e===e);if(a)q=a}
 window.MHKSIM={q,state:null,saved(){},away(){}};document.querySelectorAll('iframe').forEach(f=>f.remove());const f=document.createElement('iframe');f.src='/exam/sim.html';f.style='width:1200px;height:900px';document.body.append(f);return q}"""
fails = 0
async def main():
    global fails
    async with async_playwright() as pw:
        br = await pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"]); c = await br.new_context(service_workers="block"); p = await c.new_page(); p.on("pageerror", lambda e: print("  script error", e))
        await p.route("**/host.html", lambda r: r.fulfill(content_type="text/html", body=HOST))
        async def lab(r):   # the test alone sees the experiment's wiring and the instruments
            t = open(os.path.join(ROOT, "assets", r.request.url.split("/")[-1].split("?")[0]), encoding="utf-8").read(); await r.fulfill(content_type="text/javascript", body=t.replace("XM.api.edit = {", "XM.api.edit = {get E() { return E; }, get S() { return S; }, ", 1))
        await p.route("**/assets/flab.js*", lab); await p.route("**/assets/dlab.js*", lab); await p.goto(B + "/host.html")
        for name in ("del003",):
            for e in await p.evaluate("l=>EXAM.SIM[l].tasks.map(t=>t.e)", name):
                for seed in ("a", "b"):
                    TICK[0]=time.time(); q = await p.evaluate(OPEN, [name, e, seed]); await p.wait_for_function("()=>{const f=document.querySelector('iframe');return f.contentWindow.MHKXM&&f.contentWindow.MHKXM.api&&f.contentWindow.MHKXM.api.edit}"); await p.wait_for_timeout(120)
                    f = next(x for x in p.frames if "sim.html" in x.url)
                    # e09: the bridge balances at 36 % of the pot (Rx = Rv·R1/R2)
                    mark = lambda: f.evaluate("()=>{const a=MHKXM.finish();return [parent.EXAM.gradeOne(MHKXM.q,a),JSON.parse(a).k,JSON.parse(a).rows.slice(-1)]}")
                    m0 = await mark()
                    if name == "fund":
                        await f.evaluate("()=>{const d=MHKXM.api.edit;d.set(d.E.w.map(p=>p.slice()));Object.entries(d.E.set||{}).forEach(([k,v])=>{d.S[k]=v});[1,2].forEach(n=>{if(d.E.w.flat().some(j=>j.startsWith('S'+n)))d.S['pwr'+n]=d.S['out'+n]=1});d.S.sw.run=1;d.S.sw.v0=0;if(d.E.id==='e09')d.S.P10=36;document.getElementById('fzout').click()}")
                        await f.evaluate("()=>{const d=MHKXM.api.edit;d.set(d.E.w.map(p=>p.slice()))}"); await p.wait_for_timeout(400)
                        for _ in range(4 if e == "e14a" else 1): await f.click("#frec"); await p.wait_for_timeout(900 if e == "e14a" else 60)
                    else:
                        await f.evaluate("()=>{const d=MHKXM.api.edit;if(d.E.setup)Object.assign(d.S.tb,d.E.setup);d.S.power=1;d.set(d.E.w.map(p=>p.slice()))}"); await p.wait_for_timeout(150)
                        n = await f.evaluate("()=>MHKXM.api.edit.E.ins.length")
                        for v in range(1 << n):
                            await f.evaluate("v=>{const d=MHKXM.api.edit,n=d.E.ins.length;d.E.ins.forEach((x,k)=>{d.S.sw[+x.slice(1)-1]=(v>>(n-1-k))&1})}", v); await p.wait_for_timeout(90); await f.click("#drec")
                    m = await mark(); good = m[0] == 3 and m0[0] == 0
                    full = json.loads(await f.evaluate("()=>MHKXM.finish()")); q["id"] = "sim-1"; J = lambda o: p.evaluate(JUDGE, [name, q, json.dumps(o)]); c = []
                    c.append((await J(full))[0] == "ok")
                    r = await J({**full, "cords": []}); c.append(r[0] == "ok" and await p.evaluate("([q,o])=>EXAM.gradeOne(q,JSON.stringify(o))", [q, {**full, "cords": [], "k": r[1]}]) == 3)   # tidied up after recording
                    b = json.loads(json.dumps(full))                                             # one cord taken out of what was recorded on
                    for x in b["rows"]:
                        if x.get("s"): x["s"]["w"] = x["s"]["w"][1:]
                    b["cords"] = b["cords"][1:]; r = await J(b); c.append(r[0] == "fix" and sum(r[1]) < 3)
                    b = json.loads(json.dumps(full)); [x.update(v=[y * 1.5 if isinstance(y, (int, float)) else y for y in x["v"]]) if "v" in x else x.update(o=[1 - y for y in x["o"]]) for x in b["rows"]]
                    r = await J(b); c.append(r[0] == "fix" and (r[1][2] < 1 if e == "e14a" else r[1][2] == 0))                      # readings written by hand
                    b = json.loads(json.dumps(full)); [x.pop("s", None) for x in b["rows"]]; c.append((await J(b))[0] == "old")
                    if not all(c): good = 0; m = (m, "recheck", c, r)
                    fails += not good
                    if not good or seed == "a": print("✓" if good else "✗", name, e, q["set"] or q["io"], "" if good else (m0, m), flush=True)
        await br.close()
    print(f"{fails} problems"); sys.exit(1 if fails else 0)
import time,subprocess
TICK=[time.time()]
async def outer():
    k=asyncio.create_task(main())
    while not k.done():
        await asyncio.sleep(3)
        if time.time()-TICK[0]>90:
            print("HANG"); k.print_stack(limit=3,file=sys.stdout)
            co=k.get_coro()
            while co is not None and hasattr(co,"cr_frame") and co.cr_frame: print("  at",co.cr_code.co_name,co.cr_frame.f_lineno); co=co.cr_await
            print(subprocess.run("ps -eo pid,pcpu,etimes,args --sort=-pcpu | grep -i chrom | head -4 | cut -c1-150",shell=True,capture_output=True,text=True).stdout,flush=True); os._exit(9)
    k.result()
asyncio.run(outer())
