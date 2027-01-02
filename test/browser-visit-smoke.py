"""노아가 말을 걸어 주는 네 순간 (v20270102-A): 처음 만날 때, 하루에 한 번, 세 번 이어서 틀렸을 때, 다 끝냈을 때"""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:%d/'%server.server_port
NV='#nv:not(.bye)'
SEED="""async()=>{const t=todayStr(),s=emptySubjectData();s.questions=Array.from({length:6},(_,i)=>({id:'q'+i,type:'memo',part:'Day 1',question:'word'+'abcdef'[i],answer:'뜻'+i,wrongCount:0,correctCount:1,studyStart:addDays(t,-5),studyDay:addDays(t,-4),lastReviewed:Date.now()-4*864e5,nextReviewDate:addDays(t,-1),box:1}));allSubjects['토익']=s;lastSubject='토익';await persistBlob();}"""
PICK="ok=>{const q=csIndex.get(CS.todo[0]);[...document.querySelectorAll('#cs-options .cs-opt')].find(b=>ok===[q.answer,q.question].includes(b.textContent.slice(1))).click()}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
    c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='ko-KR',timezone_id='Asia/Seoul',service_workers='block')
    g=c.new_page();errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
    def opened():
        g.goto(base);g.wait_for_function('dataReady===true')
        if g.locator('#cover-screen').is_visible():g.locator('#cover-screen').click()
    says=lambda:g.locator(NV+' .nv-read').inner_text()
    opened();g.wait_for_selector(NV);assert '반가워요' in says()
    assert g.locator('#subject-picker').get_attribute('inert') is not None
    for _ in range(4):g.locator(NV+' .nv-go').click()
    assert g.locator(NV).count()==0 and g.locator('dialog[open]').count()==1,'첫 공책 만들기로 이어진다'
    g.evaluate("localStorage.setItem('noah-note-tut-practice','1')")
    opened();assert g.locator(NV).count()==0,'인사는 한 번만'
    g.evaluate(SEED);g.evaluate("localStorage.removeItem('noah-note-visit-day')")
    opened();g.wait_for_selector(NV);assert '단어 6개' in says(),says()
    g.locator(NV+' .nv-skip').click();g.evaluate('renderSubjectList()');assert g.locator(NV).count()==0,'하루에 한 번만'
    g.evaluate("localStorage.removeItem('noah-note-visit-day');renderSubjectList()");g.locator(NV+' .nv-go').click()
    g.wait_for_function("!!CS&&!document.getElementById('course').hidden");g.evaluate('csTest()')
    def answer(ok):
        g.evaluate(PICK,ok);g.wait_for_function("!csWriting&&document.querySelectorAll('#cs-foot .rv-start').length===1");g.locator('#cs-foot .rv-start').click()
    answer(False);answer(False);assert g.locator(NV).count()==0
    answer(False);assert '이 셋은 내일' in says(),says();g.locator(NV+' .nv-go').click();assert g.evaluate('CS.todo.length')==3
    for _ in range(3):answer(True)
    assert g.locator(NV).count()==0;g.locator('#cs-foot .rv-start').click()
    for _ in range(3):answer(True)
    assert '단어 6개, 끝까지' in says() and '헷갈린 3개는 내일' in says(),says()
    g.locator(NV+' .nv-go').click();assert g.locator('#course .nn-end').is_visible();g.locator('#cs-foot .rv-start').click()
    g.wait_for_function("document.getElementById('subject-picker').getClientRects().length>0");g.wait_for_selector('#nv',state='detached')
    assert g.locator('#subject-picker').get_attribute('inert') is None
    assert not errors,errors
    b.close()
server.shutdown();print('noah visit ok')
