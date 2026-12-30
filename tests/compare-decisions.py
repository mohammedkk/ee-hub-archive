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
        e['profiles/p%d' % i] = {**U, 'email': em, 'name': n, 'role': 'stu', 'handle': 'h%d' % i, 'bio': '', 'joined': T(-5), 'lastSeen': T(-i), 'section': 'ب', 'shift': 'صباحي', **({} if miss else {'stage': 'الأولى'})}; e['handles/h%d' % i] = {'uid': 'p%d' % i}
        e['approved/' + em] = {**U, 'name': n, 'stage': 'الأولى', 'section': 'أ' if i == 1 else 'ب', 'shift': 'صباحي', 'by': O, 'at': T(-5)}; s['site']['users/w%d' % i] = {'email': em, 'name': was, 'usageMin': 20, 'lastSeen': T(-i)}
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
        await p.evaluate("()=>document.getElementById('mt-go').click()"); await p.wait_for_selector("#mt-t tr"); await p.wait_for_timeout(500)
        await p.click('[data-k="name"]'); ok(await p.locator("#mt-t tr").count() == 5, "five renamed people")
        if SHOT:
            await p.locator("#mt-t").scroll_into_view_if_needed(); await p.locator("#mt-rows .tblw").screenshot(path=SHOT + "/compare.png")
        await press('a1@x.iq', '[data-act="name:0"]'); a = await get('approved/a1@x.iq'); ok(a['dec']['nm'] == PEOPLE[0][1] and 'k' not in a['dec'], "new name approved"); ok(await (await row('a1@x.iq')).count() == 1, "row stays while the verification is open")
        await press('a1@x.iq', '[data-act="src:0"]'); a = await get('approved/a1@x.iq'); ok(a['dec']['k'] == 'ok' and a['dec']['nm'] == PEOPLE[0][1], "verified without a request, the name kept"); ok(await (await row('a1@x.iq')).count() == 0, "row gone")
        await undo(); a = await get('approved/a1@x.iq'); ok('k' not in a['dec'], "undo of the verification"); await press('a1@x.iq', '[data-act="src:0"]')
        before = await get('approved/a2@x.iq'); await press('a2@x.iq', '[data-all]'); a = await get('approved/a2@x.iq'); ok(a['dec']['k'] == 'ok' and a['dec']['nm'] == PEOPLE[1][1], "approve all"); ok(await (await row('a2@x.iq')).count() == 0, "row gone after approve all")
        await undo(); ok(await get('approved/a2@x.iq') == before, "undo of approve all")
        ok(await (await row('a3@x.iq')).locator('[data-all]').count() == 0 and await (await row('a4@x.iq')).locator('[data-all]').count() == 0, "no approve-all where the name is doubtful")
        await press('a3@x.iq', '[data-act="name:1"]'); f = await get('profiles/p2'); ok(f['name'] == PEOPLE[2][2] and f['lock'] == ['name'] and (await get('approved/a3@x.iq'))['name'] == PEOPLE[2][2], "former name back and locked")
        await undo(); f = await get('profiles/p2'); ok(f['name'] == 'omar1999' and f['lock'] == [], "undo of the former name")
        rec = await get('approved/a4@x.iq'); await press('a4@x.iq', '[data-act="src:1"]'); ok(await get('approved/a4@x.iq') is None and (await get('profiles/p3')) is not None, "verification cancelled, page kept"); await undo(); ok(await get('approved/a4@x.iq') == rec, "undo of the cancellation")
        await press('a5@x.iq', '[data-act="lack:0"]'); ok((await get('profiles/p4'))['stage'] == 'الأولى', "missing details copied to the page")
        await press('a2@x.iq', '[data-act="fix:1"]'); f = await get('profiles/p1'); ok(f['section'] == 'أ' and f['lock'] == ['section'] and (await get('approved/a2@x.iq'))['section'] == 'أ', "former section back and locked"); await undo(); f = await get('profiles/p1'); ok(f['section'] == 'ب' and f['lock'] == [], "undo of the former section")
        await p.evaluate("()=>document.getElementById('mt-go').click()"); await p.wait_for_timeout(900); await p.click('[data-k="name"]'); ok(await (await row('a1@x.iq')).count() == 0, "an approved name is not asked again")
        await p.click('[data-k="src"]'); await p.click("#mt-li"); ok(await p.inner_text("#mt-sn") == "3", "ticks those on the official lists")
        ok(await p.evaluate("()=>{const w=document.querySelector('#mt-rows .tblw');return w.scrollWidth<=w.clientWidth+1}"), "the decision column is in view without sideways scrolling"); ok(not p.errs, "no script errors " + str(p.errs)); await br.close(); sys.exit(1 if bad else 0)
asyncio.run(main())
