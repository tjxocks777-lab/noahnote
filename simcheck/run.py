import os,subprocess,time,json
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.safari.options import Options
U=os.environ['UDID'];os.makedirs('/tmp/shots',exist_ok=True)
def shot(n):subprocess.run(['xcrun','simctl','io',U,'screenshot',f'/tmp/shots/{n}.png'],capture_output=True)
def openurl(u):r=subprocess.run(['xcrun','simctl','openurl',U,u],capture_output=True,text=True);print('openurl',u,r.returncode,r.stderr.strip()[:200])
o=Options();o.set_capability('platformName','iOS');o.set_capability('safari:useSimulator',True);o.set_capability('safari:deviceUDID',U)
for i in range(3):
    try:d=webdriver.Safari(options=o);break
    except Exception as e:print('session',str(e)[:400]);time.sleep(8)
print('caps',d.capabilities.get('browserVersion'),d.capabilities.get('safari:deviceName'));d.set_script_timeout(40)
J=d.execute_script
def wait(js,t=30):
    e=time.time()+t
    while time.time()<e:
        try:
            if J('return !!('+js+')'):return True
        except Exception as x:last=x
        time.sleep(.3)
    print('TIMEOUT',js);shot('timeout-%d'%time.time());return False
def step(n,f):
    try:print('STEP',n,'->',f())
    except Exception as e:print('STEP',n,'FAILED',str(e)[:500]);shot('fail-'+n)
def click(q):J("const e=document.querySelector(arguments[0]);if(e.click)e.click();else e.dispatchEvent(new MouseEvent('click',{bubbles:true}));",q)
PHOTO="""const q=arguments[0],done=arguments[arguments.length-1];const c=document.createElement('canvas');c.width=1200;c.height=900;const x=c.getContext('2d');x.fillStyle='#c9a27a';x.fillRect(0,0,1200,900);x.fillStyle='#fff';x.fillRect(300,200,600,500);
const inp=document.querySelector('#dp-timer input[type=file]'),old=inp.click;inp.click=()=>{};document.querySelector(q).dispatchEvent(new MouseEvent('click',{bubbles:true}));inp.click=old;
c.toBlob(b=>{const t=new DataTransfer();t.items.add(new File([b],'a.jpg',{type:'image/jpeg'}));inp.files=t.files;inp.dispatchEvent(new Event('change',{bubbles:true}));done(inp.files.length)},'image/jpeg');"""
def boot():
    d.get('http://localhost:8000/');wait('dataReady===true')
    J("window.errs=[];addEventListener('error',e=>errs.push(e.message));addEventListener('unhandledrejection',e=>errs.push('rej '+e.reason));")
    J("if(document.querySelector('#cover-screen')?.getClientRects().length)document.querySelector('#cover-screen').click()")
    click('#na-create');time.sleep(.5);click('[data-na-design=\"7\"]');J("const n=document.querySelector('#na-dialog [name=name]');n.value='토익';n.dispatchEvent(new Event('input',{bubbles:true}))");click('.na-submit')
    wait("currentSubject==='토익'");time.sleep(2);J("document.querySelector('#tut')?.remove();document.querySelector('#app-shell').inert=false")
    return J("return [navigator.userAgent,innerWidth,innerHeight,devicePixelRatio,CSS.supports('color:oklch(from red l c h)')]")
def seed():
    J("const f="+open('simcheck/seed.js').read()+";f('doing');data={...data};allSubjects[currentSubject]=data;const n=new Date(),m=n.getHours()*60+n.getMinutes();const v=data.studyDiary['day:'+todayStr()];const at=Math.max(0,m-20),c=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');const t=v.tasks.find(x=>!x.done);const e=v.events.find(x=>x.title===t.title);if(e)e.time=c(at);return saveData()")
    click('[data-na-tab=journal]');J('renderJournal()');ok=wait("document.querySelector('.dp-late')",15);time.sleep(1);shot('1-late');return ok,J("return [new Date().getHours(),errs]")
def turn():
    for _ in range(6):click('.dp-late [data-sd=later]')
    time.sleep(.4);shot('2-late-turned');r=J("return [document.querySelector('.dp-late .tm-read b').textContent,document.querySelector('.dp-late').scrollHeight,innerHeight]");click('.dp-late .dp-quiet');return r
def timer():
    click('[data-sd=planner-timer]');wait("document.querySelector('#dp-timer')");time.sleep(1.2);shot('3-timer')
    return J("const e=document.querySelector('#dp-timer'),r=e.getBoundingClientRect();return [r.top,r.width,r.height,innerWidth,innerHeight,e.scrollHeight,document.querySelector('[data-sd=tm-hush]').hidden,document.querySelector('[data-sd=tm-hush]').textContent]")
def hush():
    click('[data-sd=tm-hush]');time.sleep(.6);shot('4-hush');J("window.links=[];document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^=shortcuts]');if(a){links.push(decodeURIComponent(a.href));if(!window.letGo)e.preventDefault();}},true)")
    click('[data-sd=flip]');time.sleep(.3);return J("return document.querySelector('[data-sd=tm-hush]').textContent")
def start():
    n=d.execute_async_script(PHOTO,'.tm-ear.e1');ok=wait("JSON.parse(localStorage.getItem('noah-ark-focus-v1'))?.shots?.length===1",15);time.sleep(1);shot('5-running');return n,ok,J('return [links,errs,document.querySelector("#toast").textContent]')
def finish():
    J("Ark.timer.pause();const k='noah-ark-focus-v1',t=JSON.parse(localStorage.getItem(k)),n=Date.now();t.elapsed=t.duration;t.spans=[[n-t.duration,n]];localStorage.setItem(k,JSON.stringify(t));dispatchEvent(new StorageEvent('storage',{key:k}))");time.sleep(1.2);shot('6-ring')
    d.execute_async_script(PHOTO,'.tm-ear.e1');time.sleep(1.1);shot('7-landing-a');time.sleep(1);shot('7-landing-b');wait("!document.querySelector('.dp-shield,.dp-fly,#dp-timer')");time.sleep(1);shot('8-diary');J("document.querySelector('.dp-shots')?.scrollIntoView({block:'center'})");time.sleep(1.5);shot('9-photos')
    return J("return [links,document.querySelectorAll('.dp-shots img[src]').length,Object.values(data.arkFocus).at(-1),errs]")
def reload():
    d.get('http://localhost:8000/');wait('dataReady===true');return d.execute_async_script("const done=arguments[0];(async()=>{const r=Object.values(allSubjects['토익'].arkFocus).filter(x=>x.att).at(-1);done([r.att.length,...await Promise.all(r.att.map(async a=>(await AttDB.get(a.id))?.size))])})()")
def study():
    J("if(document.querySelector('#cover-screen')?.getClientRects().length)document.querySelector('#cover-screen').click();selectSubject('토익')");time.sleep(1.5);J("document.querySelector('#dp-sheet')?.close()");click('[data-na-tab=memo]')
    for _ in range(14):J("document.dispatchEvent(new Event('pointerdown'));Ark.timer.study()");time.sleep(5)
    before=J("return localStorage.getItem('noah-ark-study-v1')");click('[data-na-tab=journal]');J('Ark.timer.study()');time.sleep(2);shot('10-study');return before,J("return [Object.values(data.arkFocus).filter(x=>x.app),document.querySelector('#toast').textContent]")
def jump():
    J("window.letGo=true;const a=document.createElement('a');a.href='shortcuts://run-shortcut?name='+encodeURIComponent('노아 집중 켜기');document.body.append(a);a.click();");time.sleep(4);shot('11-jump-from-page');return 'ok'
for f in (boot,seed,turn,timer,hush,start,finish,reload,study,jump):step(f.__name__,f)
try:d.quit()
except Exception as e:print('quit',str(e)[:200])
time.sleep(2);openurl('shortcuts://create-shortcut');time.sleep(8);shot('12-create');openurl('shortcuts://run-shortcut?name=%EB%85%B8%EC%95%84%20%EC%A7%91%EC%A4%91%20%EC%BC%9C%EA%B8%B0');time.sleep(5);shot('13-run')
