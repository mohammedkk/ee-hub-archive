"""The signed-in half of the page audit (tests/ui-audit.py covers visitors). Run by .github/workflows/ui-audit.yml and by hand.
Every tab of the developer's, coordinator's, head's and teacher's dashboards, and the student's and user's pages, opened with a made-up
database (tests/fake-firebase.js; nothing leaves the machine, every person is invented). Each free text in it carries an HTML injection:
the run fails if one is drawn as HTML instead of text, if a script throws, or if a phone screen scrolls sideways.
Usage: python3 tests/signed-in-audit.py        (CHROME=/path/to/chrome for a browser of your own)"""
import asyncio, datetime, json, http.server, threading, functools, os, sys
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EXTRA = ""
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
class S(http.server.ThreadingHTTPServer):
    def handle_error(s, *a): pass
srv = S(("127.0.0.1", 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
FB = open(os.path.join(ROOT, "tests/fake-firebase.js"), encoding="utf-8").read(); B = "http://127.0.0.1:%d" % srv.server_port
U={'univ':'جامعة واسط','college':'كلية الهندسة','dept':'قسم الهندسة الكهربائية'}; DID='واسط~الهندسه-الكهربائيه'
def T(d): 
    import time; return {'__ts':int((time.time()+d*86400)*1000)}
def seed(level):
    e={'coordinators/crd@x.iq':{**U,'name':'سالم كاظم حسن','title':'م.م','did':DID,'level':level,'at':T(-40)},'coordDir/crd@x.iq':{**U,'name':'سالم كاظم حسن','title':'م.م','did':DID,'level':level,'uid':'u1'},
     'teachers/crd@x.iq':{'name':'سالم كاظم حسن','title':'م.م','inst':U['univ'],'dept':U['dept'],'banks':[]},'teacherDir/crd@x.iq':{'name':'سالم كاظم حسن','title':'م.م','inst':U['univ'],'dept':U['dept']},
     'teachers/t2@x.iq':{'name':'نور علي','banks':[]},'teacherDir/t2@x.iq':{'name':'نور علي','title':'د.','inst':U['univ'],'dept':U['dept'],'examSubj':'الدوائر'},
     'profiles/u1':{**U,'email':'crd@x.iq','name':'سالم كاظم حسن','role':'tch','crd':level,'handle':'salem','bio':''},'profiles/s1':{**U,'email':'s1@x.iq','name':'علي حسن كريم','role':'stu','stage':'الأولى','section':'أ','shift':'صباحي','handle':'ali','bio':''},
     'approved/s1@x.iq':{**U,'name':'علي حسن كريم','stage':'الأولى','section':'أ','shift':'صباحي'},
     'studentRequests/s2@x.iq':{**U,'name':'زهراء سعد جاسم','stage':'الأولى','section':'ب','shift':'صباحي','status':'pending','to':'','at':T(-1)}}
    return {'exam':e,'site':{}}
async def page(br,user,sd,url,ss=None,w=1200,h=900,role=None):
    c=await br.new_context(viewport={'width':w,'height':h},locale='ar-IQ',service_workers='block'); 
    await c.route('**/*',lambda r: r.fulfill(body=FB if 'app-compat' in r.request.url else '',content_type='text/javascript') if 'gstatic' in r.request.url else (r.continue_() if '127.0.0.1' in r.request.url else r.abort()))
    pre=f"window.__U={json.dumps(user)};window.__SEED={json.dumps(sd)};"
    pre+="setInterval(()=>document.querySelectorAll('#mhk-guide,#mhk-dt,.mhk-ov,#mhk-det,body>.mhk-guide').forEach(e=>e.remove()),50);"
    if ss: pre+="".join(f"if(!sessionStorage.getItem('FAKE{k}'))sessionStorage.setItem('FAKE{k}',{json.dumps(v)});" for k,v in ss.items())
    if user: pre+=f"localStorage.setItem('mhk-role:{user['email']}','{role or 'tch'}');"
    pre+=EXTRA
    await c.add_init_script(pre); p=await c.new_page(); p.set_default_timeout(6000); p.errs=[]; p.on('pageerror',lambda e:p.errs.append(str(e)[:300])); p.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B+url); await p.wait_for_timeout(1800); return p
P='سالم كاظم"\'><img src=xq onerror=__x=1>'
KEEP={'state','host','page','meet','until','email','em','did','to','by','te','role','status','st','kind','shift','stage','section','rid','uid','from','members','cid','maker','ownerEmail','sim','gid','code','type','ask','ym','ay','date','term','univ','dept','college'}
def bad(v,k=''):
    if isinstance(v,dict): return v if '__ts' in v else {a:bad(b,a) for a,b in v.items()}
    if isinstance(v,list): return [bad(x,k) for x in v]
    return P if isinstance(v,str) and k not in KEEP else v
O='mhmdhmazahkut@gmail.com'
MK='18,18,18,18,18,50,20,10,25,15,10,10,15'
n_=datetime.date.today(); ay='%d-%d'%((n_.year,n_.year+1) if n_.month>=9 else (n_.year-1,n_.year))
def full():
    s=seed(4); e=s['exam']; D='depts/'+DID
    cls={'name':'ش','subjectName':'م','subjectId':'sj','teacher':'ا','ownerEmail':'crd@x.iq','code':'ABCDEF','stage':'الأولى','section':'أ','shift':'صباحي','at':T(-3)}
    e.update({'heads/hd@x.iq':{**U,'name':'x','title':'x','did':DID},'examCom/hd@x.iq':{**U,'name':'x','did':DID},'teachers/hd@x.iq':{'name':'x','banks':[]},'subjects/sj':{'name':'x','stage':'الثانية','ownerEmail':'crd@x.iq'},'classes/c1':cls,'classes/c1/members/s1':{'uid':'s1','email':'s1@x.iq','name':'x','status':'approved','at':T(-2)},'classes/c1/members/s2':{'uid':'s2','email':'s2@x.iq','name':'x','status':'pending','at':T(-2)},
     'classFeed/c1':cls,'studentRequests/s1@x.iq':{'email':'s1@x.iq','name':'x','status':'approved','to':'','at':T(-9)},'studentRequests/s2@x.iq':{'email':'s2@x.iq','name':'x','spec':'x','sno':'x','phone':'x','univ':P,'dept':P,'college':P,'stage':P,'section':P,'shift':P,'status':'pending','to':'crd@x.iq','at':T(-1)},
     'teacherRequests/n9@x.iq':{'email':'n9@x.iq','name':'x','title':'x','inst':'x','college':P,'dept':P,'gen':'x','spec':'x','subjects':'x','examSubj':'x','stage':P,'phone':'x','note':'x','want':'tch','status':'pending','at':T(-1)},'teacherRequests/n8@x.iq':{'email':'n8@x.iq','name':'x','want':P,'status':'pending','at':T(-1)},
     'profiles/s2':{'email':'s2@x.iq','name':'x','handle':'zz','bio':'x','role':'sub','univ':P,'dept':P,'college':P,'spec':'x','stage':P,'section':P,'shift':P,'title':'x','joined':T(-5),'lastSeen':T(-1)},
     'crdProps/p@x.iq':{'name':'x','title':'x','inst':'x','dept':P,'examSubj':'x','by':'crd@x.iq','byName':'x','status':'pending','at':T(-1)},'typingCerts/ABCDEFGHJK':{'uid':'s1','name':P,'wpm':41,'acc':96,'grade':P,'topic':P,'mode':'r','dur':60,'pub':True,'at':T(-1)},'chats/s1_u1':{'members':['s1','u1'],'last':'x','at':T(-1),'by':'s1','unread':{'u1':1}},'chats/s1_u1/m/m1':{'from':'s1','text':'x','at':T(-1),'att':{'k':'file','fid':'f','name':'x','type':P,'n':1,'size':4},'rp':{'id':'z','t':'x','n':'x'}},
     'notices/s1/n/n1':{'title':'x','text':'x','from':'x','read':False,'at':T(-1)},'devices/d1':{'name':'x','lab':'x','how':'x','safe':'x','video':'x','link':'x','unit':1,'st':'ok','ownerEmail':'crd@x.iq','at':T(-1)},'faults/d1_s1':{'dev':'d1','devName':'x','lab':'x','ownerEmail':'crd@x.iq','uid':'s1','email':'s1@x.iq','name':'x','kind':'dead','text':'x','st':'new','at':T(-1)},
     'teacherPages/u1':{'email':'crd@x.iq','name':'x','links':{'scholar':'x','orcid':'x'},'kw':['x'],'at':T(-1)},'teacherPages/u1/data/works':{'about':'x','pubs':[{'t':'x','title':'x','j':'x','y':2020,'doi':'x','url':'javascript:__x=1'}],'man':[],'books':[{'t':'x','title':'x','url':'javascript:__x=1'}],'hide':[]},
     D:{**U,'halls':[{'n':'x','cap':10,'name':'x'}],'slots':[],'at':T(-1)},D+'/rolls/الأولى_أ_صباحي':{'stage':'الأولى','section':'أ','shift':'صباحي','ay':'2026-2027','st':{'k1':{'n':'x','e':'s1@x.iq','s':'ok','no':'x'},'k2':{'n':'x','s':'ok'}},'at':T(-1)},
     D+'/cases/q1':{'uid':'s1','em':'s1@x.iq','n':'x','stage':'الأولى','section':'أ','shift':'صباحي','kind':'prob','text':'x','status':'new','at':T(-1)},D+'/cases/q2':{'uid':'s1','em':'s1@x.iq','n':'x','stage':P,'section':P,'shift':P,'kind':'other','text':'x','status':'ok','reply':'x','at':T(-1)},D+'/ann/a1':{'title':'x','text':'x','to':'all','byName':'x','by':'crd@x.iq','at':T(-1)},D+'/mins/m1':{'title':'x','date':'2026-12-01','text':'x','by':'crd@x.iq','at':T(-1)},
     D+'/log/l1':{'k':'req','t':'x','by':'crd@x.iq','byName':'x','at':T(-1)},D+'/moves/v1':{'sid':'k1','n':'x','from':'الأولى_أ_صباحي','to':'الأولى_ب_صباحي','kind':'sec','why':'x','by':'crd@x.iq','at':T(-1)},D+'/people/s1@x.iq':{'name':'x','stage':'الأولى','section':'أ','shift':'صباحي','msg':[{'t':'x','k':'note','at':T(-1)}],'at':T(-1)},
     D+'/exams/e1':{'title':'x','type':'final','ay':'2026-2027','pub':True,'rows':[{'d':'2026-12-30','s':'x','subject':'x','stage':'الأولى','from':'09:00','to':'11:00','h':'x'}],'at':T(-1)},D+'/pay/2026-12_crd@x.iq':{'ym':'2026-12','ay':'2026-2027','te':'crd@x.iq','n':'x','rows':[{'d':'2026-12-01','f':'16:00','t':'18:00','s':'x','h':2}],'st':'ok','sN':'x','cN':'x','why':'x','at':T(-1),'by':'crd@x.iq'},
     D+'/reps/الأولى_أ_صباحي':{'em':'s1@x.iq','sid':'k1','n':'x','stage':'الأولى','section':'أ','shift':'صباحي','L':[{'i':'k1','n':'x','a':1},{'i':'k2','n':'x','a':0}],'by':'x','at':T(-1)},
     D+'/repCards/الأولى_أ_صباحي':{'L':{'k2':{'n':'x','h':'x','c':'ABCDEFGHJKLM'}},'by':'x','at':T(-1)},
     **{D+'/repReqs/r%d'%i:{'rid':'الأولى_أ_صباحي','em':'s1@x.iq','byName':'x','kind':k,'items':[{'i':'k1','n':'x','nn':'x'}],'text':'x','st':t,'reply':'x','at':T(-1)} for i,(k,t) in enumerate((('fix','new'),('add','ok')))},
     **{'problems/s%d@x.iq~login%d'%(i,i):{'em':'s%d@x.iq'%i,'name':'x','role':'stu','did':DID,'k':'login','text':'x','diag':['ver'],'tch':'crd@x.iq','cls':'x','to':to,'st':'open','ask':'','done':['x'],'note':'x','ans':'x','by':'s1@x.iq','byName':'x','upName':'x','at':T(-1)} for i,to in ((1,'tch'),(2,'crd'),(3,'own'))},
     D+'/sent/الأولى_أ_صباحي':{'stage':'الأولى','section':'أ','shift':'صباحي','ay':'2026-2027','names':['x','x'],'sids':['k1','k2'],'lk':[],'ems':['s1@x.iq'],'to':['crd@x.iq'],'cls':[],'at':T(-1)},'joinCodes/ABCDEFGHIJ':{'label':'x','stage':P,'max':9,'used':0,'active':True,'by':O,'byName':'x','until':T(5),'at':T(-1)}})
    e[D+'/tt/الأولى_أ_صباحي']={'stage':'الأولى','section':'أ','shift':'صباحي','ay':'2026-2027','pub':True,'by':'crd@x.iq','at':T(-3),'cells':[{'d':d,'s':0,'c':'x','t':'x','te':'crd@x.iq','h':'x','k':'x'} for d in range(6)]}   # a timetable, and changes to it on one date
    e[D+'/ttx/الأولى_أ_صباحي']={'stage':'الأولى','section':'أ','shift':'صباحي','by':'crd@x.iq','at':T(-1),'L':[{'i':'x%d'%n,'k':k,'d':(datetime.date.today()+datetime.timedelta(days=n)).isoformat(),'f':'08:30','e':'10:30','c':'x','t':'x','te':'crd@x.iq','h':'x','kd':'x','w':'x','nt':'x','ne':'','to':{'d':(datetime.date.today()+datetime.timedelta(days=n+1)).isoformat(),'f':'10:30','e':'12:30','h':'x'}} for n,k in enumerate(('off','move','hall','sub'))]}
    for n,(k,st) in enumerate((('move','new'),('off','new'),('move','no'))): e[D+'/ttReqs/q%d'%n]={'em':'crd@x.iq','n':'x','rid':'الأولى_أ_صباحي','st':st,'reply':'x' if st!='new' else '','at':T(-1),'x':{'i':'x','k':k,'d':(datetime.date.today()+datetime.timedelta(days=5+n)).isoformat(),'f':'08:30','e':'10:30','c':'x','t':'x','te':'crd@x.iq','h':'x','kd':'x','w':'x','to':{'d':(datetime.date.today()+datetime.timedelta(days=9)).isoformat(),'f':'10:30','e':'12:30','h':'x'}}}   # a teacher's requests to change a lecture
    # teachers' evaluations: one waiting for the head, one returned, of a registered teacher and of a name in the timetable only
    e['depts/'+DID+'/evals/a']={'ay':ay,'te':'t2@x.iq','n':'x','m':MK,'ev':[{'a':'x','n':1,'d':'x','note':'x'}],'note':'x','st':'sent','by':'crd@x.iq','byName':'x','at':T(-1),'lg':'x'}
    d2=(datetime.date.today()+datetime.timedelta(days=2)).isoformat(); bk={'n':'x','p':'x','d':d2,'f':'08:30','e':'10:30','w':'x','rid':'الأولى_أ_صباحي'}   # booking a hall or a lab: requests in every state, and the approved ones
    for n,(st,kd) in enumerate((('new','free'),('new','coord'),('drop','free'),('ok','free'),('no','coord'))): e[D+'/bookReqs/b%d'%n]={**bk,'em':'crd@x.iq','kind':kd,'note':'x','st':st,'reply':'x' if st!='new' else '','at':T(-1)}
    for ym in {d2[:7],datetime.date.today().isoformat()[:7]}: e[D+'/booked/'+ym]={'L':[{**bk,'i':'b3','q':1,'em':'crd@x.iq'},{**bk,'i':'z','d':datetime.date.today().isoformat(),'p':'مختبر المكائن'}],'by':'crd@x.iq','at':T(-1)}
    e['profiles/lockedperson1']={'email':'lk@x.iq','name':'x','handle':'lkd','bio':'x','role':'tch','univ':P,'college':P,'dept':P,'title':'x','sc':{'github':'x','telegram':'x'},'lock':['name','title'],'joined':T(-5),'lastSeen':T(-1)}   # details the developer locked, and a request to change them
    e['fixReqs/lockedperson1']={'email':'lk@x.iq','name':'x','want':{'name':'x','title':'x'},'note':'x','st':'new','at':T(-1)}
    e['classes/c1/board/b1']={'title':'x','text':'x','pin':True,'by':'crd@x.iq','byName':'x','at':T(-1)}; e[D+'/ann/a2']={'title':'x','text':'x','to':'all','src':'dean','byName':'x','by':'crd@x.iq','at':T(-1)}
    e[D+'/repReqs/r9']={'rid':'الأولى_أ_صباحي','em':'s1@x.iq','byName':'x','kind':'sec','items':[],'text':'x','st':'ok','reply':'x','at':T(-1)}; e['classes/c1/meta/roster']={'roster':[],'labGroups':{'s1':1},'boards':2,'at':T(-1)}
    e['problems/s1@x.iq~other']={'em':'s1@x.iq','name':'x','role':'stu','did':DID,'k':'other','text':'x','diag':[],'tch':'crd@x.iq','cls':'x','to':'own','st':'done','ask':'','done':[],'note':'','ans':'x','by':'s1@x.iq','byName':'x','upBy':'x','upName':'x','upAt':T(-1),'at':T(-2)}
    e['live/lv1']={'code':'123456','title':'x','host':'crd@x.iq','hostName':'x','kind':'cls','cls':['c1'],'clsNames':['x'],'did':'','meet':'https://meet.google.com/abc-defg-hij','page':'/vlab/motor/','state':'live','at':T(-0.01),'until':T(0.05)}
    e['live/lv1/joined/s1']={'name':'x','email':'s1@x.iq','q':'x','a':'x','hand':False,'at':T(-0.005)}
    e['liveReq/q1']={'cid':'c1','clsName':'x','teacher':'crd@x.iq','by':'s1@x.iq','byName':'x','kind':'ask','title':'x','when':0,'meet':'','note':'x','status':'pending','at':T(-0.01)}
    e['liveReq/q2']={'cid':'c1','clsName':'x','teacher':'crd@x.iq','by':'s1@x.iq','byName':'x','kind':'propose','title':'x','when':0,'meet':'https://meet.google.com/abc-defg-hij','note':'x','reply':'x','ansBy':'crd@x.iq','ansAt':T(-0.01),'status':'approved','at':T(-0.02)}
    k={'title':'x','text':'x','due':T(5),'late':True,'rub':[{'t':'x','m':6,'d':'x'},{'t':'x','m':4,'d':'x'}],'max':10,'open':True,'ownerEmail':'crd@x.iq','at':T(-1)}
    e.update({'classes/c1/tasks/t1':k,'classes/c1/tasks/t2':k,'classes/c1/tasks/t1/sub/s1':{'uid':'s1','name':'x','text':'x','link':'javascript:__x=1','np':1,'at':T(-1)},'classes/c1/tasks/t1/pic/s1':{'p':['x'],'at':T(-1)},'classes/c1/tasks/t1/mark/s1':{'r':[5,3],'m':8,'note':'x','at':T(0)},
     'classes/c1/svy/v1':{'title':'x','qs':['goals','lab'],'open':True,'n':1,'last':'a','ownerEmail':'crd@x.iq','at':T(-1)},'classes/c1/svy/v2':{'title':'x','qs':['goals','lab'],'open':False,'n':5,'last':'b','ownerEmail':'crd@x.iq','at':T(-9),'end':T(-2)},**{'classes/c1/svy/v2/ans/a%d'%i:{'q':[5,4],'good':'x','fix':'x'} for i in range(5)},'classes/c1/meta/extra':{'m':{'s1':25},'at':T(-1)}})
    pw={'title':'x','subject':'x','type':'quiz','date':'2026-12-27','te':'crd@x.iq'}   # marks of a paper test: one sent, one refused, one with no account, and the note the student reads
    e.update({'papers/p1798461492912_abc123':{**pw,'teacher':'x','did':DID,'rid':'الأولى_أ_صباحي','stage':'الأولى','section':'أ','shift':'صباحي','weight':5,'rows':{'k1':{'n':'x','m':3,'s':'s1@x.iq','sm':3},'k2':{'n':'x','m':4,'w':{'e':'s2@x.iq','at':1,'y':['link']}}},'at':T(-1)},
     'paperWait/s1@x.iq/r/p2':{**pw,'n':'x','from':'x','why':['link','ver','info','diff'],'at':T(-1)},'paperWait/s2@x.iq/r/p2':{**pw,'n':'x','from':'x','why':['link','ver'],'at':T(-1)},'paperMarks/s1@x.iq/r/p1798461492912_abc123':{**pw,'n':'x','from':'x','mark':3,'weight':5,'at':T(-1)}})
    s['site']={'users/s1':{'name':'x','email':'s1@x.iq','lastSeen':T(-1),'usageMin':400},'users/s2':{'name':'x','email':'s2@x.iq','lastSeen':T(-3),'usageMin':20},'groups/g1':{'name':'x','by':'u1','byName':'x','code':'ABCDEFGHIJ','at':T(-5)},'groups/g1/members/u1':{'name':'x','email':'crd@x.iq','lastSeen':T(0)},'groups/g1/members/s1':{'name':'x','email':'s1@x.iq','lastSeen':T(0)},'groups/g1/msgs/m':{'uid':'s1','name':'x','text':'x','at':T(-1)},
     'joinReqs/g1_s2':{'gid':'g1','gname':'x','maker':'u1','makerName':'x','uid':'s2','email':'s2@x.iq','name':'x','status':'pending','at':T(-1)},'simReqs/r1':{'gid':'g1','gname':'x','sim':'x','simName':'x','by':'u1','byName':'x','email':'crd@x.iq','note':'x','status':'new','at':T(-1)},'phones/s1':{'phone':'+9647700000000','via':'wa','status':'pending','code':'123456','name':'x','email':'s1@x.iq','at':T(-1)},
     'credits/s1@x.iq':{'bought':120,'used':20,'per':{'x':20},'sims':['x'],'by':'x','at':T(-1)},'creditLog/l1':{'email':'s1@x.iq','name':'x','kind':'pay','usd':2,'asked':2,'units':120,'left':120,'sims':['x'],'ref':'x','refKey':'x','note':'x','by':'x','at':T(-1)},
     'creditLog/l2':{'email':'s1@x.iq','name':'x','kind':'no','usd':0,'units':0,'left':None,'sims':['x'],'ref':'x','note':'x','by':'x','at':T(-2)},
     'creditReqs/s1@x.iq':{'uid':'s1','email':'s1@x.iq','name':'x','usd':2,'sims':['x'],'ref':'x','status':'new','at':T(-1)},'promoReqs/s1@x.iq':{'em':'s1@x.iq','uid':'s1','name':'x','cls':'x','lv':2,'reason':'x','by':'u1','byName':'x','byEmail':'crd@x.iq','status':'new','at':T(-1)},'stars/s1':{'name':'x','at':T(-1)},'invites/s1@x.iq/g/g1':{'name':'x','code':'ABCDEFGHIJ','byName':'x','at':T(-1)},'labtime/s1@x.iq':{'uid':'s1','app':400,'points':900},'plus/p1':{'em':'s1@x.iq','uid':'s1','name':'x','cls':'x','reason':'x','byName':'x','by':'u1','at':T(-1)},
     'halls/h1':{'name':'x','place':'x','by':'u1','byName':'x','r':10,'at':T(-1)}}
    s=bad(s); x=s['exam']
    # fields that pick who sees what: kept real so the live-session pages draw their tables
    # the teachers belong to the department and its lectures have times, so the teachers' list and their files are drawn
    for q in ('crd','t2'): x['teacherDir/%s@x.iq'%q]['inst']=U['univ']
    x['depts/'+DID].pop('slots',None); x['depts/'+DID+'/evals/a']['m']=MK
    for k,v in x.items():
        if '/bookReqs/' in k and not k.endswith('b1'): v.update({'d':d2,'f':'08:30','e':'10:30'})   # b1 keeps an unreadable date
        if '/booked/' in k: v['L'][0].update({'d':d2,'f':'08:30','e':'10:30'})
    x['live/lv1']['cls']=['c1']; x['classes/c1']['reps']=['s1@x.iq']
    for q in ('liveReq/q1','liveReq/q2'): x[q]['teacher']='crd@x.iq'; x[q]['cid']='c1'
    return s

CHECK = """()=>({raw:[...document.querySelectorAll('img[src="xq"]')].map(i=>i.parentElement.outerHTML.slice(0,160)),js:document.querySelectorAll('a[href^="javascript:__x"]').length,
 txt:(document.body.innerText.match(/onerror=__x/g)||[]).length,ovf:document.documentElement.scrollWidth-innerWidth,ran:!!window.__x})"""
own, crd, head, stu, new, lkd = [({"uid": u, "email": e, "name": P}, r) for u, e, r in [("o1", O, "own"), ("u1", "crd@x.iq", "tch"), ("h1", "hd@x.iq", "tch"), ("s1", "s1@x.iq", "stu"), ("s2", "s2@x.iq", "sub"), ("lockedperson1", "lk@x.iq", "tch")]]
PAGES = [(own, "/exam/teacher.html?admin"), (own, "/account.html"), (own, "/account.html?id=lockedperson1"), (lkd, "/account.html#edit"), (own, "/team/"), (own, "/admin.html"), (own, "/exam/coordinator.html"), (crd, "/exam/coordinator.html"), (crd, "/exam/teacher.html"), (crd, "/account.html"), (crd, "/team/"), (crd, "/teachers/"),
         (crd, "/exam/section.html#c=c1"), (crd, "/exam/section.html"), (crd, "/exam/dept.html"), (crd, "/exam/invigilator.html"), (crd, "/timetable/"), (head, "/exam/coordinator.html"), (head, "/exam/dept.html"), (stu, "/account.html"), (stu, "/exam/dept.html"), (stu, "/exam/tasks.html"), (stu, "/exam/my-section.html"), (crd, "/exam/my-section.html"), (crd, "/exam/my-section.html#c=c1"), (own, "/exam/my-section.html#c=c1"), (stu, "/exam/"), (stu, "/team/"),
         (stu, "/teachers/?t=u1"), (stu, "/exam/device.html?id=d1"), (stu, "/exam/section.html?c=c1"), (stu, "/"), (stu, "/credit/"), (stu, "/english/?cert=ABCDEFGHJK"), (stu, "/english/?t"), (crd, "/exam/attendance.html"), (new, "/account.html"), (new, "/exam/role-request.html"), (crd, "/exam/live.html#s=lv1"), (stu, "/exam/live.html"), (own, "/exam/live.html"), (head, "/exam/committee.html"), (crd, "/exam/tasks.html"), (crd, "/exam/booking.html"), (crd, "/exam/devices.html"), (stu, "/exam/safety.html")]
async def main():
    bad = shown = 0
    async with async_playwright() as pw:
        br = await pw.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        for (u, role), url in PAGES:
            p = await page(br, u, full(), url, role=role, w=390, h=800); await p.wait_for_timeout(1200)
            tabs = [None] + await p.evaluate("[...new Set([...document.querySelectorAll('main button[data-tab]')].filter(b=>b.offsetParent||b.closest('.dk-nav')).map(b=>b.dataset.tab))]")
            for t in tabs:
                n = len(p.errs)
                if t: await p.evaluate("t=>{const b=[...document.querySelectorAll('main button[data-tab]')].find(b=>b.dataset.tab===t&&(b.offsetParent||b.closest('.dk-nav')));b&&b.click()}", t); await p.wait_for_timeout(450)
                await p.evaluate("document.querySelectorAll('main details').forEach(d=>d.open=true)"); await p.wait_for_timeout(150)
                # a teacher's file: each of its parts
                files = await p.locator('[data-pf]').count() if t == 'tch' else -1
                if not files: bad += 1; print('✗', role, url, 'no teacher in the list, so no file was tested')
                for i in range(files):
                    await p.evaluate("i=>document.querySelectorAll('[data-pf]')[i].click()", i); await p.wait_for_timeout(500)
                    for ft in ('pg', 'cr', 'ac', 'ev'):
                        await p.evaluate("f=>document.querySelector(`[data-ft=${f}]`).click()", ft); await p.wait_for_timeout(120); q = await p.evaluate(CHECK); shown += q['txt']
                        if q['raw'] or q['js'] or q['ran'] or q['ovf'] > 1: bad += 1; print('✗', role, url, 'tch file', ft, q)
                    await p.evaluate("document.querySelector('[data-close]').click()"); await p.wait_for_timeout(300)
                r = await p.evaluate(CHECK); shown += r["txt"]; w = [k for k, v in (("HTML injected " + str(r["raw"][:2]), r["raw"]), ("javascript: link", r["js"]), ("injected script ran", r["ran"]), ("sideways scroll %s px" % r["ovf"], r["ovf"] > 1), ("script error " + str(p.errs[0 if not t else n:][:2]), p.errs[0 if not t else n:])) if v]
                bad += bool(w); print("✗" if w else "✓", role, url, t or "", "; ".join(w), flush=True)
            await p.context.close()
        await br.close()
    # the injected text must have been on the pages: otherwise nothing was tested
    print(f"{shown} injected texts were shown as plain text; {bad} problems"); sys.exit(1 if bad or shown < 100 else 0)
asyncio.run(main())
