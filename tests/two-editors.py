"""Two people work on the coordinator's data at once: the page of one is open while the other saves. Nobody's change may be lost.
Uses the made-up database of tests/signed-in-audit.py; every person is invented. Usage: python3 tests/two-editors.py"""
import asyncio, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, "signed-in-audit.py"), encoding="utf-8").read().split("CHECK = ")[0]
g = {"__file__": os.path.join(os.environ.get("SITE", os.path.dirname(HERE)), "tests", "x.py")}; exec(src, g)
D = "depts/" + g["DID"]; A, B = "الأولى_أ_صباحي", "الأولى_ب_صباحي"; T = g["T"]; ME = {"uid": "u1", "email": "crd@x.iq", "name": "سالم كاظم حسن"}
def data():
    s = g["seed"](4); e = s["exam"]; r = lambda sec, st: {"stage": "الأولى", "section": sec, "shift": "صباحي", "ay": "2026-2027", "mv": "", "st": st, "lg": "a", "by": "crd@x.iq", "at": T(-1)}
    x = lambda n, em="": {"n": n, "e": em, "s": "on", "w": 0, "no": ""}
    e["profiles/studentperson1"] = e.pop("profiles/s1")
    e[D] = {**g["U"], "halls": [{"n": "قاعة 1", "cap": 40, "cols": 5}], "days": [0, 1, 2, 3, 4], "at": T(-1)}
    e[D + "/rolls/" + A] = r("أ", {"k1": x("علي حسن كريم", "s1@x.iq"), "k2": x("زهراء سعد جاسم")}); e[D + "/rolls/" + B] = r("ب", {"k3": x("كريم طارق عادل")})
    e[D + "/exams/e1"] = {"title": "نهائي", "type": "final", "ay": "2026-2027", "pub": False, "lg": "a", "rows": [{"date": "2027-01-1%d" % i, "from": "09:00", "to": "12:00", "stage": "الأولى", "shift": "", "c": "مادة %d" % i, "halls": [], "inv": []} for i in (1, 2)], "at": T(-1)}
    e[D + "/cases/q1"] = {"uid": "s1", "em": "s1@x.iq", "n": "علي حسن كريم", "stage": "الأولى", "section": "أ", "shift": "صباحي", "kind": "other", "text": "طلب", "status": "new", "at": T(-1)}
    e[D + "/tt/" + A] = {"stage": "الأولى", "section": "أ", "shift": "صباحي", "ay": "2026-2027", "cells": [{"d": 0, "s": 0, "c": "الدوائر", "t": "", "te": "", "h": "", "k": ""}], "pub": False, "lg": "a", "by": "crd@x.iq", "at": T(-1)}
    return s
async def main():
    fails = 0
    def ok(name, good, more=""):
        nonlocal fails; fails += not good; print("✓" if good else "✗", name, more if not good else "", flush=True)
    async with g["async_playwright"]() as pw:
        br = await pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        async def at(tab, url=None): p = await g["page"](br, ME, data(), url or "/exam/coordinator.html#tab=" + tab); await p.wait_for_timeout(700); return p
        other = lambda p, js: p.evaluate("([D,A,B])=>{const S=__Sexam();" + js + "}", [D, A, B])   # the colleague's change, straight in the database
        read = lambda p, js: p.evaluate("([D,A,B])=>{const S=__Sexam();return " + js + "}", [D, A, B])
        words = lambda p: p.evaluate("(document.getElementById('crd-msg')||{}).innerText||''")
        async def warn(p): await p.click(f'[data-w$="k1"]'); await p.click("#w-ok"); await p.wait_for_timeout(500)
        p = await at("rolls"); await p.wait_for_selector('[data-w$="k1"]')
        await other(p, "S[D+'/rolls/'+A].st.k2.e='z@x.iq';S[D+'/rolls/'+A].st.k9={n:'هدى رعد سامي',e:'',s:'on',w:0};S[D+'/people/s1@x.iq']={name:'x',msg:[{t:'سطر الزميل'}]}"); await warn(p)
        r = await read(p, "S[D+'/rolls/'+A].st"); ok("a warning keeps the colleague's link and new name", r["k1"]["w"] == 1 and r["k2"]["e"] == "z@x.iq" and "k9" in r, r)
        r = await read(p, "S[D+'/people/s1@x.iq'].msg.length"); ok("the student's earlier news stays", r == 2, r); ok("the page shows the added name", "هدى رعد سامي" in await p.inner_text("main")); ok("no script error", not p.errs, p.errs); await p.context.close()
        p = await at("rolls"); await p.wait_for_selector('[data-w$="k1"]'); await other(p, "const x=S[D+'/rolls/'+A].st.k1;delete S[D+'/rolls/'+A].st.k1;S[D+'/rolls/'+B].st.k1=x"); await warn(p)
        r = await read(p, "[!!S[D+'/rolls/'+A].st.k1,S[D+'/rolls/'+B].st.k1.w,Object.keys(S).filter(k=>k.startsWith(D+'/log/')).length]"); ok("a student moved meanwhile is not brought back, and nothing is registered", r == [False, 0, 0], r); m = await words(p); ok("the page explains it", "لم يُحفظ" in m, m); await p.context.close()
        p = await at("exams"); await p.wait_for_selector('[data-xd="0"]'); await other(p, "const x=S[D+'/exams/e1'];x.lg='b';x.rows.push({date:'2027-01-15',from:'09:00',to:'12:00',stage:'الثانية',shift:'',c:'مادة الزميل',halls:[],inv:[]})"); await p.click('[data-xd="0"]'); await p.wait_for_timeout(600)
        r = await read(p, "S[D+'/exams/e1'].rows.length"); ok("the exam a colleague added stays", r == 3, r); ok("and is shown", "مادة الزميل" in await p.inner_text("main")); 
        for _ in (1, 2):
            if await p.query_selector('[data-xd="0"]'): await p.click('[data-xd="0"]'); await p.wait_for_timeout(500)
        r = await read(p, "S[D+'/exams/e1'].rows.length"); ok("deleting works afterwards, twice running", r == 1, r); ok("no script error", not p.errs, p.errs); await p.context.close()
        p = await at("cases"); await p.wait_for_selector('[data-n="q1"]'); await other(p, "Object.assign(S[D+'/cases/q1'],{status:'ok',reply:'من الزميل'})"); await p.click('[data-n="q1"]'); await p.wait_for_timeout(600)
        r = await read(p, "S[D+'/cases/q1'].status+S[D+'/cases/q1'].reply"); ok("a decided request keeps its decision", r == "okمن الزميل", r); await p.context.close()
        for yes in (False, True):
            p = await at("tt"); await p.wait_for_selector("#t-save"); await other(p, "Object.assign(S[D+'/tt/'+A],{lg:'b'});S[D+'/tt/'+A].cells[0].c='من الزميل'")
            await p.evaluate("y=>{window.__ask=0;window.confirm=()=>{__ask++;return y}}", yes); await p.click("#t-save"); await p.wait_for_timeout(600)
            r = await read(p, "[__ask,S[D+'/tt/'+A].cells[0].c]"); ok("timetable: asks before replacing (%s)" % ("yes" if yes else "no"), r == [1, "الدوائر" if yes else "من الزميل"], r)
            if yes: await p.click("#t-save"); await p.wait_for_timeout(500); r = await read(p, "__ask"); ok("a second save of one's own asks nothing", r == 1, r)
            ok("no script error", not p.errs, p.errs); await p.context.close()
        p = await at("", "/account.html?id=studentperson1"); await p.wait_for_selector("#cw-ok"); await other(p, "S[D+'/rolls/'+A].st.k2.e='z@x.iq'"); await p.click("#cw-ok"); await p.wait_for_timeout(700)
        r = await read(p, "S[D+'/rolls/'+A].st"); ok("student's page: the colleague's link stays", r["k1"]["w"] == 1 and r["k2"]["e"] == "z@x.iq", r)
        await p.click("#cl-off"); await p.wait_for_timeout(700); r = await read(p, "[S[D+'/rolls/'+A].st.k1.e,S[D+'/people/s1@x.iq'].msg.length,S[D+'/people/s1@x.iq'].msg.at(-1).t.includes('فُكّ ربط')]"); ok("unlinking tells the student", r == ["", 2, True], r); ok("no script error", not p.errs, p.errs); await p.context.close()
        await br.close()
    print(f"{fails} problems"); sys.exit(1 if fails else 0)
asyncio.run(main())
