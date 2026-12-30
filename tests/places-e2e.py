"""Halls and labs in use and their bookings, from the teacher's request to its end, with a made-up database (tests/signed-in-audit.py).
Usage: python3 tests/places-e2e.py   (SHOT=folder keeps pictures)"""
import asyncio, os, sys, datetime
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, "signed-in-audit.py"), encoding="utf-8").read().split("CHECK = ")[0]
g = {"__file__": os.path.join(os.path.dirname(HERE), "tests", "x.py")}; exec(src, g); T = g["T"]; DID = g["DID"]; D = "depts/" + DID
TCH = {"uid": "u2", "email": "t2@x.iq", "name": "نور علي حسين"}; CRD = {"uid": "u1", "email": "crd@x.iq", "name": "سالم كاظم حسن"}
t0 = (datetime.datetime.utcnow() + datetime.timedelta(hours=3)).date(); day = t0 + datetime.timedelta(days=4)
while (day.weekday() + 2) % 7 in (0, 6): day += datetime.timedelta(days=1)
wd = lambda d: (d.weekday() + 2) % 7
def data(extra={}):
    s = g["seed"](4); e = s["exam"]
    e["teachers/t2@x.iq"] = {"name": "نور علي حسين", "title": "د.", "inst": g["U"]["univ"], "dept": g["U"]["dept"], "banks": []}; e["teacherDir/t2@x.iq"] = e["teachers/t2@x.iq"]; e["profiles/u2"] = {**g["U"], "email": "t2@x.iq", "name": "نور علي حسين", "role": "tch"}
    e[D] = {**g["U"], "halls": [{"n": str(i), "cap": 40, "cols": 5} for i in range(1, 9)], "days": [1, 2, 3, 4, 5], "slots": {"صباحي": ["8:30–9:30", "9:30–10:30", "10:30–11:30", "11:30–12:30", "12:30–1:30", "1:30–2:30"], "مسائي": ["2:30–3:30", "3:30–4:30", "4:30–5:30", "5:30–6:30", "6:30–7:30", "7:30–8:30"]}, "at": T(-1)}
    C = {("الأولى", "أ", "صباحي"): [("الرياضيات", "1", 0, 2), ("مختبر القياسات", "", 2, 2), ("مختبر الروبوتات", "", 4, 2)], ("الثانية", "أ", "صباحي"): [("الدوائر الكهربائية", "2", 0, 2), ("مختبر الكترونيك", "", 2, 3)], ("الثالثة", "أ", "صباحي"): [("مختبر المكائن", "", 0, 3), ("نظم القدرة", "3", 3, 2)], ("الرابعة", "أ", "صباحي"): [("مختبر الاتصالات", "", 1, 2), ("السيطرة", "6", 3, 2)], ("الأولى", "أ", "مسائي"): [("الفيزياء الالكترونية", "1", 0, 2), ("مختبر التقنيات", "", 2, 2)], ("الثانية", "أ", "مسائي"): [("مختبر المكائن", "", 1, 3)]}
    for (st, se, sh), L in C.items(): e[f"{D}/tt/{st}_{se}_{sh}"] = {"stage": st, "section": se, "shift": sh, "ay": "2026-2027", "pub": True, "lg": "z", "at": T(-3), "cells": [{"d": d, "s": s0 + i, "c": c, "t": "م. هدى كريم سعد", "te": "", "h": h, "k": "" if h else "عملي"} for d in range(1, 6) for c, h, s0, n in L for i in range(n)]}
    e.update(extra); return s
async def main():
    fails = 0; shot = os.environ.get("SHOT")
    def ok(name, good, more=""):
        nonlocal fails; fails += not good; print("✓" if good else "✗", name, "" if good else more, flush=True)
    async with g["async_playwright"]() as pw:
        br = await pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        async def at(u, url, s, w=1280, h=950): p = await g["page"](br, u, s, url, role="tch", w=w, h=h); await p.wait_for_timeout(1500); return p
        rq = lambda p: p.evaluate("Object.entries(__Sexam()).filter(([k])=>k.includes('/bookReqs/')).map(([k,v])=>[k,JSON.parse(JSON.stringify(v))])"); txt = lambda p, q: p.evaluate("q=>(document.querySelector(q)||{innerText:''}).innerText", q)
        go = lambda p: p.evaluate("d=>{const i=document.querySelector('.pl-d [data-d]');i.value=d;i.dispatchEvent(new Event('change'))}", str(day))
        setv = lambda p, q, v: p.evaluate("([q,v])=>{const i=document.querySelector(q);i.value=v;i.dispatchEvent(new Event('change'))}", [q, v])
        # the teacher
        p = await at(TCH, "/exam/dept.html#places", data()); x = await txt(p, "#pl-b"); ok("teacher: 8 halls and 8 labs", await p.locator("#pl-b .pl-t").nth(0).locator("tbody tr").count() == 8 and await p.locator("#pl-b .pl-t").nth(1).locator("tbody tr").count() == 8, x[:300])
        await go(p); x = await txt(p, "#pl-b"); ok("teacher: a lab with no name says so", "بلا مكان محدد (2)" in x or "بلا مكان محدد (1)" in x, x[-400:])
        if shot: await p.screenshot(path=shot + "/teacher.png", full_page=True)
        await p.click(f'[data-b="8|{day}|08:30|09:30"]'); await setv(p, "[data-xe]", "10:30"); ok("teacher: a free hall can be booked", "لا يوجد تعارض" in await txt(p, "[data-k]") and "إرسال طلب الحجز" in await txt(p, "[data-s]"), await txt(p, "[data-form]"))
        if shot: await p.locator("[data-form]").screenshot(path=shot + "/form-free.png")
        await p.click("[data-s]"); await p.wait_for_timeout(500); R = await rq(p); ok("teacher: the request is saved", len(R) == 1 and R[0][1]["kind"] == "free" and R[0][1]["p"] == "8" and R[0][1]["e"] == "10:30", R); ok("teacher: it is listed", "بانتظار مقرر القسم" in await txt(p, "#pl-b"))
        await p.click("[data-new]"); await setv(p, "[data-xd]", str(day)); await setv(p, "[data-xf]", "08:30"); await setv(p, "[data-xe]", "10:30"); await setv(p, "[data-xp]", "1"); k = await txt(p, "[data-form]"); ok("teacher: a clash becomes a request to arrange", "المكان مشغول" in k and "الرياضيات" in k and "طلب تنسيق" in k and "أماكن شاغرة" in k, k)
        if shot: await p.locator("[data-form]").screenshot(path=shot + "/form-clash.png")
        await p.click("[data-s]"); await p.wait_for_timeout(200); ok("teacher: it needs a reason", len(await rq(p)) == 1); await p.fill("[data-nx]", "عدد الطلبة كبير"); await p.click("[data-s]"); await p.wait_for_timeout(500); R = await rq(p); ok("teacher: sent to be arranged", len(R) == 2 and any(r[1]["kind"] == "coord" for r in R), R)
        ok("teacher: no script error", not p.errs, p.errs); await p.context.close()
        p = await at(TCH, "/exam/dept.html#places", data(), w=390, h=844); await go(p); ok("phone: no sideways scroll", await p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1)
        if shot: await p.screenshot(path=shot + "/phone.png", full_page=True)
        await p.context.close()
        # the coordinator, with those requests
        E = {k: v for k, v in R}; p = await at(CRD, "/exam/coordinator.html#tab=places", data(E)); x = await txt(p, "[data-in]"); ok("coordinator: both requests wait, checked", "(2)" in x and "طلب تنسيق" in x and "المكان مشغول" in x, x)
        if shot: await p.screenshot(path=shot + "/coordinator.png", full_page=True)
        S = "Object.fromEntries(Object.entries(__Sexam()).filter(([k])=>/\\/(booked|people|bookReqs|ann|log)\\//.test(k)).map(([k,v])=>[k,JSON.parse(JSON.stringify(v))]))"; card = lambda t: p.locator("[data-ri]", has_text=t)
        await card("طلب حجز").locator("[data-ry]").click(); await p.wait_for_timeout(700); s = await p.evaluate(S); L = [b for k, v in s.items() if "/booked/" in k for b in v["L"]]; ok("coordinator: approved with one press", len(L) == 1 and L[0]["p"] == "8" and any("تمت الموافقة" in m["t"] for m in s[D + "/people/t2@x.iq"]["msg"]), s)
        await p.locator("[data-ri]").locator("[data-ry]").click(); await p.wait_for_timeout(700); s = await p.evaluate(S); L = [b for k, v in s.items() if "/booked/" in k for b in v["L"]]; ok("coordinator: the other place is given instead", len(L) == 2 and L[1]["p"] not in ("1", "8"), L); ok("coordinator: nothing waits", not await p.query_selector("[data-in]"))
        await go(p); ok("coordinator: the bookings show in the table", await p.locator(".pl-bk").count() >= 2)
        await p.click(f'[data-b="7|{day}|13:30|14:30"]'); await p.click("[data-form] [data-s]"); await p.wait_for_timeout(700); s = await p.evaluate(S); ok("coordinator: books directly", sum(len(v["L"]) for k, v in s.items() if "/booked/" in k) == 3, s)
        await p.locator("[data-bx]").first.click(); await p.wait_for_timeout(700); s = await p.evaluate(S); ok("coordinator: cancels a booking and its request", sum(len(v["L"]) for k, v in s.items() if "/booked/" in k) == 2 and any(v.get("st") == "off" for k, v in s.items() if "/bookReqs/" in k), s)
        ok("coordinator: no script error", not p.errs, p.errs)
        await p.click("[data-tab=halls]"); await p.wait_for_timeout(700); await setv(p, '[data-lc="مختبر الروبوتات"]', "مختبر الحاسبات المركزي"); await p.locator("#h-rows select").first.select_option("الثالث")
        if shot: await p.screenshot(path=shot + "/setup.png", full_page=True)
        await p.locator("[data-hsave]").first.click(); await p.wait_for_timeout(900); d = await p.evaluate("k=>JSON.parse(JSON.stringify(__Sexam()[k]))", D); lb = {l["n"]: l["c"] for l in d.get("labs", [])}; ok("set-up: the lab's courses and the floor are saved", len(lb) == 8 and lb["مختبر الحاسبات المركزي"] == ["مختبر الروبوتات"] and [l["n"] for l in d["labs"] if l.get("mt")] == ["مختبر الحاسبات المركزي"] and "مختبر التقنيات" in lb["مختبر الاتصالات والتقنيات"] and d["halls"][0].get("fl") == "الثالث", d.get("labs"))
        await p.click("[data-tab=places]"); await go(p); ok("set-up: no lecture is left without a place", "بلا مكان محدد" not in await txt(p, "#crd-body")); ok("set-up: no script error", not p.errs, p.errs); await p.context.close()
        p = await at(TCH, "/account.html", data()); ok("my page: the side list opens it", await p.locator('.sh-nav a[href="/exam/dept.html#places"]').is_visible())
        if shot: await p.screenshot(path=shot + "/account.png")
        await p.context.close(); p = await at(TCH, "/exam/teacher.html", data()); ok("teacher dashboard: the side list opens it", await p.locator('.dk-nav a[href="/exam/dept.html#places"]').is_visible()); await p.context.close(); await br.close()
    print(f"{fails} problems"); sys.exit(1 if fails else 0)
asyncio.run(main())
