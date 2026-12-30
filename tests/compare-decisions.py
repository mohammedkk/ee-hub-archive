"""The account comparison's one-press decisions (exam/match-admin.js), signed in as the developer with a made-up database.
Each decision must write what it says, take its note away, and be undone exactly. Usage: python3 tests/compare-decisions.py [folder for pictures]"""
import asyncio, importlib.util, json, os, sys
from playwright.async_api import async_playwright
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "signed-in-audit.py"), encoding="utf-8").read().split("\nP='")[0]
exec(compile(src.replace("__file__", repr(os.path.join(os.path.dirname(os.path.abspath(__file__)), "x.py"))), "harness", "exec"))
O = 'mhmdhmazahkut@gmail.com'; SHOT = sys.argv[1] if len(sys.argv) > 1 else ""
PEOPLE = [  # email, name on the page, name in the site record, name on the official list, study details missing on the page
 ('a1@x.iq', 'سارة كريم حسن', 'سارة كريم حسن جواد', 'سارة كريم حسن', 0), ('a2@x.iq', 'نور علي سالم', 'نور علي', 'نور علي سالم', 0),
 ('a3@x.iq', 'omar1999', 'عمر خالد سعيد', '', 0), ('a4@x.iq', 'يوسف طارق جميل', 'حيدر عباس كاظم', 'يوسف طارق جميل', 0), ('a5@x.iq', 'هدى صالح مهدي', 'هدى صالح', 'هدى صالح مهدي', 1)]
def db():
    s = seed(4); e = s['exam']; st = {}
    for i, (em, n, was, li, miss) in enumerate(PEOPLE):
        e['profiles/p%d' % i] = {**U, 'email': em, 'name': n, 'role': 'stu', 'handle': 'h%d' % i, 'bio': '', 'joined': T(-5), 'lastSeen': T(-i), 'section': 'أ' if i == 1 else 'ب', 'shift': 'صباحي', **({} if miss else {'stage': 'الأولى'})}; e['handles/h%d' % i] = {'uid': 'p%d' % i}
        e['approved/' + em] = {**U, 'name': n, 'stage': 'الأولى', 'section': 'ب', 'shift': 'صباحي', 'by': O, 'at': T(-5)}; s['site']['users/w%d' % i] = {'email': em, 'name': was, 'usageMin': 20, 'lastSeen': T(-i)}
        if li: st['k%d' % i] = {'n': li, 'e': em, 's': 'on'}
    e['depts/' + DID] = {**U}; e['depts/' + DID + '/rolls/r1'] = {'stage': 'الأولى', 'section': 'ب', 'shift': 'صباحي', 'st': st}; return s
EXTRA = "localStorage.setItem('mhk-match2-day',new Date().toDateString());"   # the daily run stays out of the way
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path=os.environ.get("CHROME") or None); p = await page(br, {'uid': 'own', 'email': O, 'name': 'x'}, db(), "/exam/teacher.html?admin#tab=users", w=1134)
        async def get(k): return await p.evaluate("k=>JSON.parse(JSON.stringify(__Sexam()[k]||null))", k)
        async def row(em): return p.locator(f'td[data-e="{em}"]')
        async def press(em, a): await (await row(em)).locator(a).click(); await p.wait_for_timeout(350)
        async def undo(): await p.click("#mt-toast button"); await p.wait_for_timeout(350)
        async def acts(em): return await (await row(em)).locator("button").all_inner_texts()
        bad = []
        def ok(c, what): print(("ok   " if c else "FAIL ") + what); c or bad.append(what)
        async def shot(n):
            if SHOT: await p.locator("#c-match").screenshot(path=f"{SHOT}/{n}.png")
        async def nav(n): await p.locator("#dc .dc-list button").nth(n).click(); await p.wait_for_timeout(200)
        async def who(): return await p.inner_text("#dc .dc-who h4")
        await p.evaluate("()=>document.getElementById('mt-go').click()"); await p.wait_for_selector("#dc .dc-top"); await p.wait_for_timeout(500)
        txt = await p.locator("#dc .dc-ct").all_inner_texts(); ok(txt[:2] == ["2", "3"], "asked only where the evidence does not settle it " + str(txt)); await shot("1-menu")
        # case by case: the main menu, a sub-list, a case, its evidence
        await nav(0); ok(await p.locator("#dc .dc-list li").count() == 2, "sub-lists by reason"); await shot("2-sublists"); await p.locator("#dc .dc-list button", has_text="صالح").click(); await p.wait_for_timeout(400)
        ok(await who() == "omar1999" and await p.locator("#dc .dc-ops .rec").count() == 1 and await p.locator("#dc .dc-ev li").count() >= 4, "a case with its evidence and a suggestion"); await shot("3-case")
        await p.keyboard.press("2"); await p.wait_for_timeout(500); f = await get('profiles/p2'); ok(f['name'] == PEOPLE[2][2] and f['lock'] == ['name'], "key 2: former name back and locked"); ok(await p.locator("#dc .dc-end").count() == 1, "end of the list")
        await undo(); f = await get('profiles/p2'); ok(f['name'] == 'omar1999' and f['lock'] == [], "undo"); await p.keyboard.press("Escape"); await p.keyboard.press("Escape"); await p.wait_for_timeout(200); ok(await p.locator("#dc .dc-top").count() == 1, "Esc goes back to the main menu")
        # settled at another desk: the case leaves by itself
        await nav(1); await p.evaluate("()=>{const S=__Sexam();S['approved/a3@x.iq'].via='crd'}"); await p.locator("#dc .dc-list button", has_text="omar1999").click(); await p.wait_for_timeout(500)
        if await who() != "omar1999": await p.keyboard.press("s"); await p.wait_for_timeout(600)
        ok(await p.locator("#dc .dc-who h4", has_text="omar1999").count() == 0, "a case settled elsewhere is not asked"); await p.locator('#dc [data-to=""]').first.click(); await p.wait_for_timeout(200)
        # the full table
        await p.click('#mt-rows [data-w="1"]'); await p.wait_for_timeout(300); await p.click('[data-k="name"]'); ok(await p.locator("#mt-t tr").count() == 2, "only the open names in the table")
        rec = await get('approved/a4@x.iq'); await press('a4@x.iq', '[data-act="src:cancel"]'); ok(await get('approved/a4@x.iq') is None and (await get('profiles/p3')) is not None, "verification cancelled, page kept"); await undo(); ok(await get('approved/a4@x.iq') == rec, "undo of the cancellation"); await press('a4@x.iq', '[data-act="src:keep"]'); ok((await get('approved/a4@x.iq'))['dec']['k'] == 'ok', "verified without a request")
        await press('a4@x.iq', '[data-act="name:approve"]'); a = await get('approved/a4@x.iq'); ok(a['dec']['nm'] == PEOPLE[3][1] and a['dec']['k'] == 'ok', "name approved, the first decision kept"); ok(await (await row('a4@x.iq')).count() == 0, "row gone")
        await p.click('[data-k="data"]'); await press('a5@x.iq', '[data-act="lack:copy"]'); ok((await get('profiles/p4'))['stage'] == 'الأولى', "missing details copied to the page")
        await press('a2@x.iq', '[data-act="fix:restore"]'); f = await get('profiles/p1'); ok(f['section'] == 'ب' and f['lock'] == ['section'] and (await get('approved/a2@x.iq'))['section'] == 'ب', "former section back and locked"); await undo(); ok((await get('profiles/p1'))['section'] == 'أ', "undo of the former section")
        # the real rules refuse the developer's write to the site record; the made-up database does not, so it is put back
        await p.evaluate("()=>{__Ssite()['users/w2'].name='عمر خالد سعيد'}")
        await p.evaluate("()=>document.getElementById('mt-go').click()"); await p.wait_for_timeout(1200); ok((await p.locator("#dc .dc-ct").all_inner_texts())[0] == "1", "an approved name is not asked again")
        for w, th in ((390, 'light'), (390, 'dark'), (1134, 'dark')):
            await p.set_viewport_size({'width': w, 'height': 860}); await p.evaluate("t=>{document.documentElement.dataset.theme=t}", th); await nav(0); await p.locator("#dc .dc-list button").first.click(); await p.wait_for_timeout(400)
            ok(await p.evaluate("()=>document.getElementById('dc').scrollWidth<=document.getElementById('dc').clientWidth+1"), f"fits {w} {th}"); await shot(f"case-{w}-{th}"); await p.locator('#dc [data-to=""]').first.click(); await p.wait_for_timeout(150)
        # hostile names are drawn as text
        X9 = 'علي"><img src=xq onerror=__x=1>'; await p.evaluate("n=>{const S=__Sexam();S['profiles/p2'].name=n;__Ssite()['users/w2'].name=n+' ب';S['depts/%s/rolls/r1'].st.z1={n,s:'on'}}" % DID, X9); await p.evaluate("()=>document.getElementById('mt-go').click()"); await p.wait_for_timeout(1200)
        for n in range(5):
            if await p.locator("#dc .dc-list button").nth(n).is_disabled(): continue
            await nav(n)
            for m in range(await p.locator("#dc .dc-list button").count()): await nav(m); await p.wait_for_timeout(200); await p.locator('#dc .dc-crumb button').nth(1).click(); await p.wait_for_timeout(150)
            if await p.locator('#dc [data-to=""]').count(): await p.locator('#dc [data-to=""]').first.click(); await p.wait_for_timeout(150)
        ok(await p.evaluate("()=>!window.__x&&!document.querySelector('#dc img')"), "names with HTML are shown as text")
        ok(not p.errs, "no script errors " + str(p.errs)); await br.close(); sys.exit(1 if bad else 0)
asyncio.run(main())
