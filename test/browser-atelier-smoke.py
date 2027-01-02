"""Appearance regression against full app, using only isolated browser storage."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import quiet_noah
import base64, json, math
from datetime import datetime,timedelta
import os, shutil, tempfile
root = Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
RAW_BLOB="""()=>new Promise(done=>{const q=indexedDB.open('blob-check',1);q.onupgradeneeded=()=>q.result.createObjectStore('a');q.onerror=()=>done('open '+q.error);q.onsuccess=()=>{try{const t=q.result.transaction('a','readwrite');t.objectStore('a').put(new Blob(['x']),'x');t.oncomplete=()=>done('ok');t.onabort=()=>done('abort '+t.error);}catch(e){done('throw '+e);}};})"""
# 아래의 일지 검사는 속지를 걷어 낸 원래 일지에서 돈다. 모눈·플래너·바인더는 끝의 papers() 가 따로 본다 (v20261228-M)
BASE_PAPER="if(localStorage.getItem('nn-paper')===null)localStorage.setItem('nn-paper','off')"
def more(diary,name):   # 일지의 '더 보기(···)' 종이에서 고른다 (v20261228-I)
    diary.locator('.sd-nav [data-s]').click()
    diary.page.locator('#s-sheet .r').filter(has_text=name).click()
def turn_time(box,at):   # 하루 시계의 블록을 자판으로 옮긴다. 5분은 단추로 (v20261228-R)
    h,m=map(int,at.split(':'));want=h*60+m;block=box.locator('.dp-wheel .blk');block.focus()
    now=lambda:int(block.get_attribute('aria-valuenow'))
    if now()%10!=want%10:box.locator('.dp-wheel [data-w="5"]').click();block.focus()
    while now()//60!=want//60:block.press('PageUp' if now()<want else 'PageDown')
    while now()!=want:block.press('ArrowRight' if now()<want else 'ArrowLeft')
    assert box.locator('.dp-wheel .mid b').inner_text()==at
def drag_wheel(box,start,end):   # 시계 위의 한 시각에서 다른 시각으로 손가락을 끈다
    r=box.locator('.dp-wheel svg').bounding_box();page=box.page
    def at(m):
        a=m/1440*2*math.pi;k=r['width']/360*146;return r['x']+r['width']/2+k*math.sin(a),r['y']+r['height']/2-k*math.cos(a)
    page.mouse.move(*at(start));page.mouse.down()
    for i in range(1,9):page.mouse.move(*at(start+(end-start)*i/8))
    page.mouse.up()
def quick_time(quick,at):   # '할 일이나 일정 넣기'의 시각
    quick.locator('[data-sd=q-time]').click();turn_time(quick,at);quick.locator('[data-sd=q-time]').click()
    assert quick.locator('[data-sd=q-time]').inner_text()==at and quick.locator('.dp-wheel').is_hidden()
def field_time(field,at):   # 일지 안의 시각 칸
    field.click();sheet=field.page.locator('#dp-sheet');turn_time(sheet,at)
    sheet.locator('[data-sd=t-put]').click();sheet.wait_for(state='detached')
def edits(b):   # 단원 편집과 요점 바로 고치기 (v20261230-T)
    page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block',reduced_motion='reduce')
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
    page.goto(base);page.wait_for_function('dataReady===true')
    if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
    page.evaluate("""async()=>{localStorage.setItem('noah-note-tut-practice','1');const s=emptySubjectData(),q=(id,part,question,answer,x)=>({id,part,question,answer,choices:null,explanation:'',wrongCount:0,createdAt:todayStr(),...x});
      s.questions=[q('q1','가','첫 문제','답'),q('q2','가','둘째 문제','답'),q('q3','나','셋째 문제','답'),q('b1','가','빈칸','답',{src:'blank',srcNote:'n1'}),q('r1','명사 자리','주어 자리','명사가 온다',{type:'memo'}),q('r2','명사 자리','보어 자리','명사가 온다',{type:'memo'})];
      s.notes=[['n1','격'],['n2','재귀']].map(([id,title])=>({id,title,part:'대명사',content:'■ 한 줄 핵심\\n핵심 글\\n■ 예시\\nI see.\\n→ 알겠다',strokes:[],att:[],createdAt:todayStr()}));
      allSubjects['편집']=s;await selectSubject('편집');}""")
    saved=lambda js:page.wait_for_function("(()=>{const s=JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects['편집'];return "+js+"})()",timeout=30000)
    menu=lambda opener,name:(page.locator(opener).click(),page.locator('#s-sheet .r').filter(has_text=name).click())
    def rename(opener,name): menu(opener,'이름 바꾸기');page.locator('#ie-rn').fill(name);page.locator('#ie-save').click()
    yes=lambda:page.locator('#confirm-modal-yes').click()
    page.locator('[data-na-tab=note]').click();page.locator('.kp-file[data-cat="대명사"] .sn-folder').click()
    page.locator('.note-item[data-id=n1] .note-item-title').click();page.locator('.note-item[data-id=n1] .note-edit-btn').click()
    page.locator('#ie-nt-title').fill('인칭');page.locator('#ie-save').click()
    saved("s.notes.some(n=>n.title==='인칭'&&n.content==='■ 한 줄 핵심\\n핵심 글\\n■ 예시\\nI see.\\n→ 알겠다')")
    page.locator('.note-item[data-id=n1] .note-edit-btn').click();page.locator('[data-nt]').first.fill('새 핵심');page.locator('#ie-save').click()
    saved("s.notes.some(n=>n.content==='■ 한 줄 핵심\\n새 핵심\\n■ 예시\\nI see.\\n→ 알겠다')")
    rename('#kp-unit-edit','대명사 정리');saved("s.notes.every(n=>n.part==='대명사 정리')")
    menu('#kp-unit-edit','골라서 지우기');page.locator('.ie-pick').filter(has_text='인칭').click();page.locator('#ie-save').click();yes()
    saved("s.notes.length===1&&!s.questions.some(q=>q.id==='b1')&&s.trash.length===1")   # 그 요점으로 만든 빈칸 문제도 같이
    page.locator('#kp-back').click();page.locator('.kp-file[data-cat="명사"] .sn-folder').click()
    rename('#kp-unit-edit','품사');saved("s.unitOrg?.['s:품사']==='rule'&&s.questions.filter(q=>q.part==='명사 자리').length===2")   # 원본 분류는 그대로
    menu('#kp-unit-edit','단원 지우기');yes();saved("!s.questions.some(q=>q.type==='memo')&&s.trash.length===3")
    page.locator('[data-na-tab=wrong]').click();page.locator('.wa-book-card').filter(has_text='가').click()
    rename('.wa-unit-edit','다');saved("s.questions.filter(q=>q.part==='다').length===2")
    menu('.wa-unit-edit','단원 지우기');yes();saved("s.questions.length===1&&s.trash.length===5&&new Set(s.trash.map(t=>t.at)).size===5")
    assert page.locator('.wa-book-card:visible').count()==1
    assert not errors,errors;page.close()
def papers(b):   # 일지 속지 세 가지 (v20261228-M): 처음 한 번 고르고, 어느 속지에서 고쳐도 같은 기록에 바로 저장된다
    page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block',reduced_motion='reduce')
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
    page.goto(base);page.wait_for_function('dataReady===true')
    if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
    page.evaluate("localStorage.setItem('noah-note-tut-practice','1');localStorage.setItem('nn-plan-intro-seen','1')")
    page.evaluate("""async()=>{const s=emptySubjectData(),t=todayStr(),d=new Date();d.setHours(8,0,0,0);
      s.studyDiary={['day:'+t]:{tasks:[{id:'a',title:'단어 외우기',done:false},{id:'b',title:'문제 풀기',done:false}],events:[{id:'e',title:'단어 외우기',time:'08:00',duration:60}]},
        ['week:'+NoahDiary.week(t)]:{tasks:[{id:'g',title:'주간 목표',done:false}]},['week:'+addDays(NoahDiary.week(t),-7)]:{rvAt:1},['month:'+t.slice(0,8)+'01']:{events:[{id:'m',title:'모의고사',day:t}]}};
      s.arkFocus={f:{day:t,minutes:40,title:'단어 외우기',spans:[[+d,+d+2400000]]}};s.journal={[t]:{text:'예전 기록',at:1}};
      allSubjects['속지']=s;await selectSubject('속지');}""")
    page.locator('[data-na-tab=journal]').click()
    diary=page.locator('#study-diary');shelf=page.locator('#pg-shelf');shelf.wait_for()
    assert shelf.locator('[data-k]').count()==3
    shelf.locator('[data-x=back]').click()
    saved=lambda js:page.wait_for_function("JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects['속지'].studyDiary"+js,timeout=90000)
    for n,kind in enumerate(('grid','ten','ring')):
        page.evaluate("k=>{localStorage.setItem('nn-paper',k)}",kind)
        if n:
            page.evaluate("document.dispatchEvent(new Event('pg-shelf'))");shelf.wait_for()
            shelf.locator('.row').evaluate("(r,k)=>{const x=r.querySelector('[data-k='+k+']');r.scrollLeft=x.offsetLeft-(r.clientWidth-x.offsetWidth)/2}",kind)
            page.wait_for_function("k=>document.querySelector('#pg-shelf [data-k='+k+']').getAttribute('aria-pressed')==='true'",arg=kind)
            shelf.locator('[data-x=ok]').click()
        sheet=page.locator('#pg');page.wait_for_function("k=>document.querySelector('#pg')?.classList.contains(k)",arg=kind)
        assert sheet.locator('.real').count()>=1 and '모의고사' in sheet.inner_text() and '예전 기록' in sheet.inner_text()
        page.wait_for_function("document.querySelector('#pg .in').innerText.includes('40분')")
        # 체크와 한 줄은 저장 단추 없이 바로 저장된다
        done='true' if n%2==0 else 'false'
        sheet.locator('[data-task=b]').click(force=True)
        saved("['day:'+todayStr()].tasks.find(t=>t.id==='b').done==="+done)
        sheet.locator('textarea[data-field=memo]').fill('한 줄 '+kind);sheet.locator('textarea[data-field=memo]').blur()
        saved("['day:'+todayStr()].memo==='한 줄 "+kind+"'")
        for mode in ('week','month'):
            sheet.locator('.ix [data-id='+mode+']').click()
            page.wait_for_function("m=>document.querySelector('#pg')?.classList.contains(m)",arg=mode)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert ('주간 목표' if mode=='week' else '모의고사') in sheet.inner_text()
            if kind=='ring' and mode=='week': assert sheet.locator('.tl .mk.ok').count()==1 and sheet.locator('.tl .mk').count()==2   # 한 일은 긋지 않고 체크한다 (v20261230-I)
        sheet.locator('[data-mon=sd-goals]').click()
        form=diary.locator('.sd-goals form[data-form=task]');form.locator('input').fill('이달 '+kind);form.locator('button').click()
        saved("['month:'+todayStr().slice(0,8)+'01'].tasks?.some(t=>t.title==='이달 "+kind+"')")
        sheet.locator('.ix [data-id=day]').click()
        # 스티커도 새 속지에 남는다
        sheet.locator('.more').click();page.locator('#s-sheet .r').filter(has_text='스티커 붙이기').click()
        page.locator('#pg-tray [data-sd=sticker]').first.click()
        saved("['day:'+todayStr()].stickers?.length==="+str(n+1))
        page.locator('#pg-tray .ok').click()
        assert sheet.locator('.sd-stamp').count()==n+1
    # 없앤 '기본' 속지를 쓰던 기기는 적어 둔 것을 그대로 둔 채 세 속지에서 다시 고른다 (v20261228-N)
    before=page.evaluate("localStorage.getItem('noah-note-srs-data')")
    page.evaluate("localStorage.setItem('nn-paper','base')");page.reload();page.wait_for_function('dataReady===true')
    page.evaluate("async()=>{if(currentSubject!=='속지')await selectSubject('속지')}")
    page.locator('[data-na-tab=journal]').click();shelf.wait_for()
    assert shelf.locator('[data-k]').count()==3 and '기본' not in shelf.inner_text()
    shelf.locator('[data-x=ok]').click()
    assert page.evaluate("localStorage.getItem('nn-paper')")=='grid' and page.locator('#pg.grid').count()==1
    assert page.evaluate("s=>JSON.stringify(JSON.parse(s).subjects['속지'].studyDiary)===JSON.stringify(data.studyDiary)",before)
    assert not errors,errors
    page.close()
def bars_top(b):   # 위쪽 띠가 타이머 팻말을 가리지 않는다. 다른 앱 안의 브라우저(682)에서는 띠를 두지 않고, 홈 화면 앱(874)에서는 띠 아래에 놓는다 (v20261229-B)
    for height,strip in ((682,0),(874,64)):
        c=b.new_context(viewport={'width':402,'height':height},screen={'width':402,'height':874},is_mobile=True,has_touch=True,service_workers='block',reduced_motion='reduce')
        page=c.new_page();page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
        page.add_init_script(BASE_PAPER+";Object.defineProperty(navigator,'standalone',{get:()=>true});Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'})")
        page.goto(base);page.wait_for_function('dataReady===true')
        if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
        page.evaluate("""async()=>{localStorage.setItem('noah-note-tut-practice','1');localStorage.setItem('nn-plan-intro-seen','1');const s=emptySubjectData(),t=todayStr();
          s.studyDiary={['day:'+t]:{tasks:[{id:'a',title:'학원',done:false}]},['week:'+addDays(NoahDiary.week(t),-7)]:{rvAt:1}};allSubjects['띠']=s;await selectSubject('띠');}""")
        page.locator('[data-na-tab=journal]').click();page.locator('#study-diary [data-sd=planner-timer]').click()
        page.locator('#dp-timer').wait_for()
        got=page.evaluate("()=>[parseFloat(getComputedStyle(document.documentElement,'::before').height),document.querySelector('#dp-timer .dp-sign').getBoundingClientRect().top,document.querySelector('#dp-timer .tm-back').getBoundingClientRect().top]")
        assert got[0]==strip and got[1]>=strip+38 and got[2]>=strip,(height,got)
        c.close()
try:
    with sync_playwright() as p:
        engine=os.environ.get('NOAH_BROWSER_ENGINE','chromium')
        b=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox'])
        edits(b)
        papers(b)
        bars_top(b)
        for w in [320,390,1280]:
            phone=b.new_page(viewport={'width':w,'height':800},has_touch=True,is_mobile=w<700,service_workers='block',reduced_motion='reduce')
            phone.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
            if w==390:
                phone.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true});Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'})")
            phone.add_init_script(BASE_PAPER)
            phone.goto(base)
            phone.wait_for_function('dataReady===true')
            if phone.locator('#cover-screen').is_visible(): phone.locator('#cover-screen').click()
            phone.evaluate("localStorage.setItem('noah-note-tut-practice','1')")
            phone.locator('#na-create').click()
            phone.locator('[data-na-design="7"]').click()
            phone.locator('#na-dialog [name=name]').fill('PAPER')
            phone.locator('.na-submit').click()
            phone.wait_for_function("currentSubject==='PAPER'")
            baseline=phone.evaluate("""()=>{
                data.questions=['복합명사','헷갈리는명사','자동사vs타동사','목적격보어(toV)','be+형용사+전치사','직접분류'].map((part,i)=>({id:'p'+i,part,type:'memo',question:'word'+i,answer:'test',nextReviewDate:todayStr()}));
                data.unitOrg={'u:직접분류':{folder:'직접 만든 폴더',label:'별칭'}};
                renderReviewHome();return JSON.stringify([data.questions,data.unitOrg]);
            }""")
            phone.locator('#s-amount').click()
            L=phone.locator
            assert L('#rc-list .rc-g').count()==5
            assert L('#rc-list [data-t="보어"]').count()==1 and L('#rc-list [data-t="형용사"]').count()==1
            L('#rc-list [data-t="명사"]').click()
            assert L('#rc-list .rc-sub').count()==2
            L('#rc-list [data-c="복합명사"]').click()
            assert L('#rc-list [data-g="명사"]').get_attribute('aria-checked')=='mixed'
            L('#rc-q').fill('헷갈리는')
            L('#rc-list [data-g="명사"]').click()
            assert phone.evaluate("RV.draft.size===4")
            L('#rc-q').fill('별칭')
            assert L('#rc-list [data-c="직접분류"]').is_visible()
            L('#rc-q').fill('')
            L('#rc-list [data-g="명사"]').click()
            assert phone.evaluate("RV.draft.size===6")
            assert L('#rc-list').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
            L('#rv-back').click()
            assert L('#cs-start').is_visible()
            # 문제 풀기 버튼은 '골라서 공부하기' 화면으로 옮겼다. 단원 고르기 판 자체는 남아 있어 그대로 확인한다 (v20261228-I)
            L('#rv-modes [data-mode=quiz]').evaluate('b=>b.click()')
            assert L('.rv-bar #rc-title').inner_text()=='문제풀이'
            assert L('#rc-list .rc-band h3').all_text_contents()==['문법','내 카테고리']
            L('[data-only="문법"]').click()
            assert phone.evaluate("RV.draft.size===5 && !RV.draft.has('직접분류')")
            L('#rc-q').fill('문법')
            assert L('#rc-list .rc-sub').count()==5
            L('#rc-q').fill('')
            L('#rc-seg [data-m=all]').click()
            assert L('#rc-go').evaluate('b=>{const r=b.getBoundingClientRect();return r.bottom<=innerHeight+1 && r.top>0 && r.height>=44}')
            L('#rc-seg [data-m=pick]').click()
            assert L('#rc-go').is_disabled() and phone.evaluate('RV.draft.size===0')
            L('#rc-q').fill('명사')
            L('#rc-clear').click()
            assert phone.evaluate("RV.draft.size===2 && RV.draft.has('복합명사')")
            assert L('#rc-q').input_value()==''
            L('#rc-q').fill('없는단원')
            assert L('#rc-clear').is_disabled()
            L('#rc-q').fill('')
            L('#rc-seg [data-m=all]').click()
            assert phone.evaluate('RV.draft.size===6')
            L('#rc-list .rc-gh').last.scroll_into_view_if_needed()
            assert L('#rc-go').evaluate('b=>{const r=b.getBoundingClientRect();return r.bottom<=innerHeight+1 && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b}')
            L('#rv-back').click()
            assert L('#rc-go').is_hidden()
            assert phone.evaluate("JSON.stringify([data.questions,data.unitOrg])")==baseline
            print('PAPER OK',engine,w,flush=True)
            phone.close()
        for width in [390,1280]:
            page=b.new_page(viewport={'width':width,'height':844},service_workers='block',reduced_motion='reduce',**({'user_agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15','is_mobile':True,'has_touch':True} if width==390 else {}))
            if width==390: page.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
            page.add_init_script("localStorage.setItem('noah-note-prefs', JSON.stringify({font:"+repr('hand' if width==390 else 'round')+",theme:'default',fs:'1'}))")
            # The planner below is filled with plans from 08:00 on. Later in the day the app rightly asks about a late plan, and on a
            # slow runner that question opens in the middle of the wizard. Start the page's own clock at 07:00, before any of them;
            # the late question has its own check further down.
            # On a Sunday the app holds next week's plans until the week is reviewed, so run those days as Monday; the review check sets Sunday itself.
            start=datetime.now().replace(hour=7,minute=0,second=0,microsecond=0)
            page.clock.install(time=start+timedelta(days=start.weekday()==6))
            page.add_init_script(BASE_PAPER)
            page.goto(base)
            page.wait_for_function('dataReady===true')
            assert page.locator('html').get_attribute('data-font') is None
            assert 'Noto Sans KR' in page.locator('.picker-title').evaluate('(el)=>getComputedStyle(el).fontFamily')
            assert page.locator('#pf-font [data-v=hand],#pf-font [data-v=round]').count()==0
            if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
            assert not page.locator('#rescue').evaluate('(el)=>el.open')
            assert page.locator('#nn-tools-picker').is_hidden()
            assert page.locator('#na-create').inner_text()=='만들기'
            page.locator('#rescue summary').click()
            assert page.locator('#na-create').is_visible()
            page.locator('#na-create').click()
            assert page.locator('[data-na-design]').count()==9
            page.locator('[data-na-design="7"]').click()
            assert page.locator('[data-na-color]').count()==24
            page.locator('#na-dialog [name=name]').fill('TEST')
            page.locator('#na-dialog [name=exam]').fill(page.evaluate("addDays(todayStr(),30)"))
            page.locator('[data-na-more]').click()
            page.locator('#na-dialog [name=paper][value=grid]').check()
            # The first-run tour opens half a second after a blank book is made and blocks the page. A slow runner loses that
            # race, so hold the tour back only until the book has something in it.
            page.evaluate("localStorage.setItem('noah-note-tut-practice','1')")
            page.locator('.na-submit').click()
            page.wait_for_function("currentSubject==='TEST'")
            # 머리글 디데이: 시험일이 없으면 안 보이고, 공책을 만들 때 적은 시험일이 있으면 남은 날이 보인다 (v20261225-M)
            dday=page.locator('#hdr-dday')
            assert dday.inner_text().strip()=='D-30'
            dday.click()
            page.locator('#g-date').fill(page.evaluate("addDays(todayStr(),7)"))
            page.locator('#g-save').click()
            page.wait_for_function("document.getElementById('hdr-dday').innerText.trim()==='D-7'")
            page.locator('#st-close').click()
            assert page.evaluate("()=>{data.goal.examDate=todayStr();renderDday();return document.getElementById('hdr-dday').innerText.trim()}")=='D-DAY'
            page.evaluate("()=>{data.goal.examDate=addDays(todayStr(),-1);renderDday()}")
            assert dday.is_hidden()
            assert page.evaluate("takeExam(addDays(todayStr(),20),'토익')") and dday.inner_text().strip()=='D-20'
            assert not page.evaluate("takeExam(addDays(todayStr(),9),'마감')") and dday.inner_text().strip()=='D-20'
            page.evaluate("async()=>{data.goal=null;await saveData();renderDday()}")
            assert page.locator('#app-shell').get_attribute('data-na-paper')=='grid'
            page.evaluate("data.questions.push({id:'fixture',type:'memo',part:'단어장',question:'test',answer:'시험'}, {id:'q1',type:'quiz',part:'RC5',question:'If you have any questions, please contact the customer support representative at the following address for more information.',choices:{A:'yes',B:'no'},answer:'A',wrongCount:2,explanation:'fixture explanation'}, {id:'q2',type:'quiz',part:'RC6',question:'Another question',answer:'B',wrongCount:0}, {id:'q3',type:'quiz',part:'RC5',question:'Second RC5 question',answer:'C',wrongCount:0});")
            page.evaluate("data.notes.push({id:'n1',part:'Grammar',title:'Prepositions',content:'In and on',att:[]},{id:'n2',part:'Vocabulary',title:'Verbs',content:'Make and do',att:[]}); data.questions[0].favorite=true")
            page.evaluate("localStorage.removeItem('noah-note-tut-practice')")
            snapshot=page.evaluate('JSON.stringify(data.questions)')
            note_snapshot=page.evaluate('JSON.stringify(data.notes)')
            assert page.locator('#na-tabs button').all_inner_texts()==['학습','일지','넣기','설정']
            assert page.locator('#na-study button').all_inner_texts()==['복습','암기','문제','요점']
            # 네 탭은 저마다 색이 다르다 (v20261228-O)
            assert page.evaluate("new Set([...document.querySelectorAll('#na-study button')].map(e=>getComputedStyle(e).backgroundColor)).size")==4
            assert page.locator('[data-na-tab=favorite]').count()==0
            page.locator('[data-na-tab=memo]').click()
            assert page.locator('.mn-index-tab').first.inner_text()=='즐겨찾기'
            assert page.locator('.mn-index').evaluate("e=>e.scrollLeft===0&&e.firstElementChild.getBoundingClientRect().left>=e.getBoundingClientRect().left")   # 암기를 열면 즐겨찾기가 잘리지 않는다 (v20261229-D)
            page.locator('.mn-index-favorite').click()
            assert page.locator('[data-na-tab=memo]').get_attribute('aria-selected')=='true'
            assert page.locator('.mn-index-favorite').get_attribute('aria-current')=='page'
            assert page.locator('.mn-index').evaluate("e=>getComputedStyle(e).scrollbarWidth==='none'||getComputedStyle(e,':: -webkit-scrollbar'.replace(' ','')).display==='none'")
            assert page.locator('.mn-index-favorite').evaluate("e=>getComputedStyle(e).backgroundColor!==getComputedStyle(document.querySelector('.mn-page')).backgroundColor")
            assert page.locator('#memo-list .memo-row').count()==1
            assert page.locator('#memo-list .memo-row[data-id=fixture]').is_visible()
            assert page.locator('.note-chips').is_hidden()
            page.locator('.mn-index-all').click()
            assert page.locator('.mn-search').is_hidden()
            assert page.locator('.mn-card').first.evaluate("e=>getComputedStyle(e).backgroundColor!==getComputedStyle(document.querySelector('.mn-page')).backgroundColor")
            assert page.locator('.mn-toolbox [data-unit-manage]').is_visible()
            for tab in ['note','memo','wrong','journal','review','scaninput','settings']:
                study=tab in ('note','memo','wrong','review')
                if study and page.locator('#na-study').is_hidden(): page.locator('[data-na-tab=study]').click()
                page.locator('#s-gear' if tab=='settings' else '[data-na-tab='+tab+']').click()
                assert page.locator('[data-na-tab='+tab+']').get_attribute('aria-selected')=='true'
                assert page.locator('#na-tabs [aria-selected=true]').count()==1
                assert page.locator('[data-na-tab=study]').get_attribute('aria-selected')==('true' if study else 'false')
                assert page.locator('#na-study').is_visible()==study
                if tab in ('note','memo','journal'):
                    assert page.locator('#panel-memo>.wa-only-title').count()==0
                    assert page.locator('.wa-general-title').count()==0
                if tab=='note':
                    assert page.locator('#note-list .sn-folder:visible').count()==2
                    assert page.locator('#note-list .note-item:visible').count()==0
                    page.locator('#note-list .sn-folder').first.click()
                    assert page.locator('#note-list .sn-folder:visible').count()==1
                    assert page.locator('#note-list .note-item:visible').count()==1
                    page.locator('#kp-back').click()
                    page.locator('#note-list .sn-folder').first.click()
                    page.locator('#note-list .note-item-title:visible').first.click()
                    assert page.locator('#note-list .note-item-body:visible').inner_text()=='In and on'
                    for op in ['수정','삭제']: assert page.locator('#note-list .row-actions:visible').get_by_text(op,exact=True).is_visible()   # 늘 보인다 (v20261230-T)
                    page.locator('#note-list .nn-more:visible').first.click()
                    assert page.locator('#nn-ops').get_by_text('폴더 이동',exact=True).is_visible() and page.locator('#nn-ops').get_by_text('수정',exact=True).count()==0
                    page.locator('#nn-ops button').last.click()
                    page.locator('#note-list .note-item-title:visible').first.click()
                    page.locator('#note-list .sn-folder:visible').click()
                    assert page.locator('#note-list .sn-folder:visible').count()==2
                    assert page.locator('#v-find').is_hidden()
                    page.locator('#sn-tools-toggle').click()
                    page.locator('#v-find').fill('Make and do')
                    assert page.locator('#note-list .sn-folder:visible').count()==1
                    page.locator('#v-find').fill('')
                    assert page.locator('#note-list .sn-folder:visible').count()==2
                    assert page.evaluate('JSON.stringify(data.notes)')==note_snapshot
                if tab=='journal':
                    diary=page.locator('#study-diary')
                    # An untouched day is one note, never an empty form.
                    assert diary.locator('.dp-ask').is_visible()
                    assert diary.locator('.sd-paper.day textarea,.dp-grid').count()==0
                    assert diary.locator('.sd-nav button').all_inner_texts()==['일','주','월','']
                    assert diary.locator('.sd-icon-tools button').count()==2
                    assert diary.locator('.sd-icon-tools button').all_inner_texts()==['','']
                    assert diary.locator('.sd-customizer').count()==0
                    assert diary.locator('.sd-wizard').count()==0
                    diary.locator('[data-sd=mode][data-id=month]').click()
                    assert diary.locator('.sd-calendar').is_visible()
                    # Preserve existing notes, questions and legacy journal while switching all nine layouts.
                    page.evaluate("data.journal={[todayStr()]:{text:'기존 일지 보존',at:123}}; renderJournal()")
                    original_journal=page.evaluate('JSON.stringify(data.journal)')
                    for mode in ('month','week','day'):
                        diary.locator('[data-sd=mode][data-id='+mode+']').click()
                        for variant in ('A','B','C'):
                            more(diary,'속지와 스티커')
                            diary.locator('[data-sd=layout-select][data-id='+variant+']').click()
                            assert diary.locator('.sd-paper.'+mode+'.layout-'+variant).is_visible()
                            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    diary.locator('[data-field=goal]').fill('직접 적은 우선순위')
                    field_time(diary.locator('form[data-form=event] input[name=when]'),'08:00')
                    diary.locator('form[data-form=event] input[name=title]').fill('기존 일정')
                    diary.locator('form[data-form=event] button').click()
                    diary.locator('[data-sd=mode][data-id=week]').click()
                    more(diary,'계획과 루틴 짜기')
                    for answer in ('day','vocab','all','60','08:00','balanced','none'):
                        diary.locator('[data-sd=wizard-answer][data-id="'+answer+'"]').click()
                    diary.locator('[data-sd=wizard-apply]').click()
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert diary.locator('.sd-task').count()==2
                    assert page.evaluate("data.studyDiary['day:'+todayStr()].events.length===3 && data.studyDiary['day:'+todayStr()].events[0].title==='기존 일정' && data.studyDiary['day:'+todayStr()].events[1].time==='09:00' && data.studyDiary['day:'+todayStr()].goal.includes('직접 적은 우선순위')")
                    assert page.evaluate("Object.keys(data.studyDiary).some(k=>k.startsWith('week:')) && Object.keys(data.studyDiary).some(k=>k.startsWith('month:'))")
                    diary.locator('input[data-task]').first.check()
                    diary.locator('[data-field=memo]').fill('플래너 기록')
                    more(diary,'속지와 스티커')
                    assert diary.locator('.sd-customizer .sd-layouts').is_visible()
                    assert diary.locator('.sd-customizer .sd-custom').is_visible()
                    diary.locator('select[data-custom=pattern]').select_option('dots')
                    diary.locator('[data-sd=color][data-id=peach]').click()
                    diary.locator('[data-sd=sticker][data-id=star]').click()
                    diary.locator('[data-sd=sticker-move]').click()
                    assert diary.locator('.sd-stamps').last.locator('.sd-stamp').count()==1
                    diary.locator('[data-sd=save]').click()
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert page.evaluate("data.studyDiary['day:'+todayStr()].tasks.length===2 && data.studyDiary['day:'+todayStr()].tasks[0].done && data.studyDiary['day:'+todayStr()].pattern==='dots' && data.studyDiary['day:'+todayStr()].memo==='플래너 기록'")
                    assert page.evaluate('JSON.stringify(data.questions)')==snapshot
                    assert page.evaluate('JSON.stringify(data.notes)')==note_snapshot
                    assert page.evaluate('JSON.stringify(data.journal)')==original_journal
                    assert page.evaluate("JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.TEST.studyDiary['day:'+todayStr()].stickers.length===1")
                    # A second identical wizard response is idempotent and keeps completion state.
                    diary.locator('[data-sd=mode][data-id=week]').click()
                    more(diary,'계획과 루틴 짜기')
                    for answer in ('day','vocab','all','60','08:00','balanced','none'):
                        diary.locator('[data-sd=wizard-answer][data-id="'+answer+'"]').click()
                    diary.locator('[data-sd=wizard-apply]').click()
                    assert diary.locator('.sd-task').count()==2
                    assert page.evaluate("data.studyDiary['day:'+todayStr()].tasks[0].done")
                    # Weekly generation fills future days, weekly & monthly overview, and persists them automatically.
                    diary.locator('[data-sd=mode][data-id=week]').click()
                    diary.locator('[data-sd=next]').click()
                    more(diary,'계획과 루틴 짜기')
                    for answer in ('week','questions','all','30','18:00','daily','light','none'):
                        diary.locator('[data-sd=wizard-answer][data-id="'+answer+'"]').click()
                    diary.locator('[data-sd=wizard-apply]').click()
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert page.evaluate("Object.entries(data.studyDiary).filter(([k,v])=>k.startsWith('day:')&&v.tasks?.some(t=>t.title.includes('문제 풀이'))).length===7")
                    assert page.evaluate('JSON.stringify(data.questions)')==snapshot
                    assert page.evaluate('JSON.stringify(data.notes)')==note_snapshot
                    assert page.evaluate('JSON.stringify(data.journal)')==original_journal
                    # 주간 · 형광펜 한 줄 (v20261225-W): 적는 칸은 접혀 있고, 요일을 누르면 그날이 펼쳐지고, 목표는 바로 저장된다
                    more(diary,'속지와 스티커')
                    diary.locator('[data-sd=layout-select][data-id=A]').click()
                    assert diary.locator('.dw-day').count()==7
                    assert diary.locator('.dw-s').count()==14
                    assert diary.locator('.dw-goal form').count()==0
                    assert diary.locator('.dw-g small').first.inner_text()=='7일 중 0일'
                    diary.locator('.dw-row').nth(2).click()
                    assert diary.locator('.dw-in:visible').count()==1 and diary.locator('.dw-row').nth(2).get_attribute('aria-expanded')=='true'
                    diary.locator('[data-sd=week-write]').click()
                    diary.locator('.dw-goal form[data-form=task] input').fill('주간 목표 확인')
                    diary.locator('.dw-goal form[data-form=task] button').click()
                    page.wait_for_function("Object.entries(data.studyDiary).some(([k,v])=>k.startsWith('week:')&&v.tasks?.some(t=>t.title==='주간 목표 확인'))",timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    diary.locator('[data-sd=week-write]').click()
                    diary.locator('.dw-g input').last.check()
                    page.wait_for_function("Object.entries(data.studyDiary).some(([k,v])=>k.startsWith('week:')&&v.tasks?.some(t=>t.title==='주간 목표 확인'&&t.done))",timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    # 한 주 돌아보기와 새 다짐 (v20261226-F): 이번 주를 돌아보면 고른 말은 이번 주에, 다짐과 새 목표는 다음 주에 저장된다
                    if diary.locator('.dw-back [data-sd=today]').count(): diary.locator('.dw-back [data-sd=today]').click()
                    # 이 주는 위에서 다른 속지로 바꿔 두었으면 체크리스트로 돌려놓는다
                    if not diary.locator('.dw-day').count():
                        more(diary,'속지와 스티커')
                        diary.locator('[data-sd=layout-select][data-id=A]').click()
                    # 돌아보기는 일요일에 열려 마칠 때까지 남고, 마치기 전에는 다음 주 계획을 못 세운다 (v20261227-H)
                    real=datetime.fromisoformat(page.evaluate("todayStr()")+'T07:00')
                    sunday=real+timedelta(days=6-real.weekday())
                    page.clock.set_system_time(sunday-timedelta(days=1))
                    page.evaluate('NoahDiary.render()')
                    assert diary.locator('.dw-day').count()==7 and diary.locator('[data-sd=review]').count()==0
                    for now in (sunday+timedelta(days=2),sunday):
                        page.clock.set_system_time(now)
                        page.evaluate('NoahDiary.render()')
                        assert diary.locator('.dw-ask [data-sd=review]').count()==1
                        diary.locator('[data-sd=next]').click()
                        diary.locator('[data-sd=week-write]').click()
                        page.locator('#dp-plan.rv [data-pl=close]').click()
                        page.wait_for_function("!document.getElementById('dp-plan')",timeout=90000)
                        assert diary.locator('.dw-goal form[data-form=task]').count()==0
                        diary.locator('[data-sd=prev]').click()
                    for again in (False,True):
                        diary.locator('[data-sd=review]').first.click()
                        review=page.locator('#dp-plan')
                        review.locator('[data-pl=go]').click()
                        if not again: review.locator('[data-pl=tag][data-id=steady]').click()
                        review.locator('[data-pl=go]').click()
                        if not again:
                            review.locator('[data-rv=goal]').fill('다음 주 새 목표')
                            review.locator('[data-pl=add]').click()
                            review.locator('[data-rv=vow]').fill('저녁 8시 전에 앉기')
                        review.locator('[data-pl=finish]').click()
                        page.wait_for_function("!document.getElementById('dp-plan')",timeout=90000)
                        assert '저녁 8시 전에 앉기' in diary.locator('.dw-vow').inner_text()
                        assert page.evaluate("()=>{const w=NoahDiary.week(todayStr()),a=data.studyDiary['week:'+w],b=data.studyDiary['week:'+addDays(w,7)];return a.rvAt>0&&a.rvTags.join()==='steady'&&b.vow==='저녁 8시 전에 앉기'&&b.tasks.filter(t=>t.title==='다음 주 새 목표').length===1}")
                        diary.locator('[data-sd=prev]').click()
                    page.clock.set_system_time(real)
                    page.evaluate('NoahDiary.render()')
                    assert diary.locator('[data-sd=review]').count()==0
                    assert '꾸준히 했어요' in diary.locator('.dw-look').inner_text()
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    # Create a repeating locked routine and a reusable manual tape.
                    diary.locator('[data-sd=mode][data-id=day]').click()
                    diary.locator('[data-sd=today]').click()
                    for title,when,repeat,locked in [('출근','13:00','daily',True),('운동','16:00','none',False)]:
                        diary.locator('[data-sd=routine-new]').click()
                        form=diary.locator('form[data-form=routine]')
                        form.locator('[name=title]').fill(title)
                        field_time(form.locator('[name=time]'),when)
                        form.locator('[name=duration]').fill('60')
                        form.locator('[name=repeat]').select_option(repeat)
                        if locked: form.locator('[name=locked]').check()
                        form.locator('button[type=submit]').click()
                        page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert page.evaluate("NoahDiary.effectiveEvents(todayStr()).some(e=>e.title==='출근'&&e.locked)")
                    assert page.evaluate("NoahDiary.effectiveEvents(NoahDiary.week(todayStr()) < todayStr()?new Date(Date.now()+86400000).toLocaleDateString('sv-SE'):todayStr()).some(e=>e.title==='출근')")
                    diary.locator('[data-sd=routine-select]').filter(has_text='운동').click()
                    field_time(diary.locator('form[data-form=routine-place] input'),'16:00')
                    diary.locator('form[data-form=routine-place] button[type=submit]').click()
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert page.evaluate("data.studyDiary['day:'+todayStr()].events.some(e=>e.title==='운동'&&e.time==='16:00')")
                    diary.locator('.sd-rt-placed button').filter(has_text='운동').click()
                    form=diary.locator('form[data-form=routine-instance]')
                    field_time(form.locator('[name=time]'),'16:30')
                    form.locator('[name=duration]').fill('90')
                    form.locator('button[type=submit]').click()
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert page.evaluate("data.studyDiary['day:'+todayStr()].events.some(e=>e.title==='운동'&&e.time==='16:30'&&e.duration===90)")
                    if width==1280:
                        event=diary.locator('.sd-rt-event-title').filter(has_text='운동')
                        event.evaluate("el=>el.scrollIntoView({block:'center',inline:'center'})")
                        rect=event.bounding_box()
                        track=diary.locator('[data-rt-track]').bounding_box()
                        page.mouse.move(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
                        page.mouse.down()
                        page.mouse.move(track['x']+track['width']/2,track['y']+track['height']*15.5/24,steps=12)
                        page.mouse.up()
                        page.wait_for_timeout(600)
                        assert page.evaluate("data.studyDiary['day:'+todayStr()].events.some(e=>e.title==='운동'&&e.time==='15:30')"), page.evaluate("({events:data.studyDiary['day:'+todayStr()].events,status:document.querySelector('#sd-status').textContent})")
                        page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    # Planner cannot intersect a routine, including derived repeating instances.
                    plan=page.evaluate("NoahDiary.makePlan({scope:'day',day:todayStr(),answers:{topic:'새 단원',focus:'notes',mins:'60',start:'13:00',pace:'balanced'}})")
                    assert plan['days'][0]['tasks'][0]['time']=='14:00'
                    assert page.evaluate('JSON.stringify(data.questions)')==snapshot
                    assert page.evaluate('JSON.stringify(data.notes)')==note_snapshot
                    assert page.evaluate('JSON.stringify(data.journal)')==original_journal
                    assert diary.locator('[data-sd=mode][data-id=journal]').count()==0
                    assert diary.locator('.sd-old-journal .sd-old-text').inner_text()=='기존 일지 보존'
                    assert diary.locator('[data-field=memo]').input_value()=='플래너 기록'
                    assert diary.locator('[data-sd=legacy-edit]').is_visible()
                    assert page.evaluate('JSON.stringify(data.journal)')==original_journal
                    # Study planner: the same records redrawn. Pale band = planned, full highlighter = timer spans only.
                    more(diary,'속지와 스티커')
                    diary.locator('[data-sd=layout-select][data-id=A]').click()
                    before=page.evaluate("JSON.stringify(data.studyDiary['day:'+todayStr()].events)")
                    assert diary.locator('.dp-list .sd-task').count()==2
                    assert diary.locator('.dp-row i.plan').count()>=1
                    assert diary.locator('.dp-row i.real').count()==0
                    assert diary.locator('.dp-now').count()==1
                    assert diary.locator('[data-field=memo]').input_value()=='플래너 기록'
                    assert diary.locator('.sd-old-journal .sd-old-text').inner_text()=='기존 일지 보존'
                    assert diary.locator('.dp-film').count()==0
                    more(diary,'목표 시간과 만족도')
                    assert '직접 적은 우선순위' in diary.locator('[data-field=goal]').input_value()
                    page.evaluate("(()=>{const d=new Date();d.setHours(8,0,0,0);data.arkFocus={old:{day:todayStr(),minutes:15,complete:false,plannedMinutes:25},timed:{day:todayStr(),minutes:25,complete:true,plannedMinutes:25,spans:[[+d,+d+1500000]]}};NoahDiary.render()})()")
                    assert diary.locator('.dp-row i.real').count()==1
                    assert '40분' in diary.locator('.dp-total').inner_text()
                    assert '15분' in diary.locator('.dp-grid>small').inner_text()
                    # The timer button opens a timer that really starts, and leaves no record when discarded.
                    diary.locator('[data-sd=planner-timer]').click()
                    timer=page.locator('#dp-timer');timer.wait_for()
                    assert timer.get_attribute('data-s')=='set'
                    assert timer.evaluate("e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-innerWidth)<2&&Math.abs(r.height-innerHeight)<2&&e.contains(document.elementFromPoint(innerWidth/2,4))}")
                    # iOS 27 reads the text of a new shortcut as an instruction, so the copied text must be the task; the name is copied separately afterwards.
                    if width==390:
                        page.evaluate("""()=>{window.hushSeen=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{hushSeen.push(t)}}});addEventListener('click',e=>{const a=e.target.closest?.('a[href^="shortcuts:"]');if(a){e.preventDefault();hushSeen.push(a.href)}},true)}""")
                        timer.locator('[data-sd=tm-hush]').click()
                        for key in ['make-on','name-on','make-off','name-off']: page.locator(f'#dp-sheet [data-sd={key}]').click()
                        assert page.evaluate('hushSeen')==['방해금지 모드 켜기','shortcuts://create-shortcut','노아노트 집중 켜기','shortcuts://','방해금지 모드 끄기','shortcuts://create-shortcut','노아노트 집중 끄기','shortcuts://']
                        page.locator('#dp-sheet [data-sd=close]').click()
                    timer.locator('.e0').click()
                    page.wait_for_function("document.querySelector('#dp-timer').dataset.s==='run'")
                    assert page.evaluate("JSON.parse(localStorage.getItem('noah-ark-focus-v1')).running")
                    # Under a minute there is nothing to record: it asks, and discarding leaves no trace.
                    timer.locator('.e0').click()
                    page.locator('#confirm-modal-yes').click()
                    page.wait_for_function("document.querySelector('#dp-timer').dataset.s==='set'")
                    assert page.evaluate("localStorage.getItem('noah-ark-focus-v1')") is None
                    assert page.evaluate('Object.keys(data.arkFocus).length')==2
                    # Start with a photo, let the time run out, go on without a limit, finish with a photo.
                    photo={'name':'a.png','mimeType':'image/png','buffer':base64.b64decode(page.evaluate("(()=>{const c=document.createElement('canvas');c.width=c.height=40;c.getContext('2d').fillRect(5,5,20,20);return c.toDataURL().split(',')[1]})()"))}
                    with page.expect_file_chooser() as chooser:timer.locator('.e1').click()
                    # WebKit cannot keep a Blob in the throw-away storage of a test window (a real Safari can: see the end).
                    # There the photo is dropped with a message, and the time must still be recorded.
                    why=page.evaluate(RAW_BLOB)
                    print('blob storage',engine,width,why)
                    kept=why=='ok'
                    assert kept or engine=='webkit',why
                    chooser.value.set_files(photo)
                    page.wait_for_function("JSON.parse(localStorage.getItem('noah-ark-focus-v1'))?.shots?.length===1" if kept else "document.querySelector('#toast').textContent.includes('사진을 저장하지 못했어요')&&document.querySelector('#dp-timer').dataset.s==='run'")
                    assert not timer.locator('.tm-mid').is_visible()
                    page.evaluate("Ark.timer.pause();(()=>{const k='noah-ark-focus-v1',t=JSON.parse(localStorage.getItem(k)),n=Date.now();t.elapsed=t.duration;t.spans=[[n-t.duration,n]];localStorage.setItem(k,JSON.stringify(t));dispatchEvent(new StorageEvent('storage',{key:k}))})()")
                    page.wait_for_function("document.querySelector('#dp-timer').dataset.s==='done'")
                    planned=page.evaluate('Ark.timer.get().duration/60000')
                    timer.locator('.tm-mid').dispatch_event('click')
                    page.wait_for_function("document.querySelector('#dp-timer').dataset.s==='run'")
                    assert page.evaluate('[Ark.timer.get().open/60000,Ark.timer.left()>12*3600000]')==[planned,True]
                    with page.expect_file_chooser() as chooser:timer.locator('.e1').click()
                    chooser.value.set_files(photo)
                    page.wait_for_function("!document.querySelector('.dp-shield,.dp-fly,#dp-timer')&&document.querySelectorAll('.dp-shots img[src]').length==="+('1' if kept else '0'),timeout=30000)
                    # The proof card opens by itself: a story-size picture in each look and one see-through sticker, made on the device.
                    if kept:
                        for look,size in [('matte',[1080,1920]),('clear',[1080,800]),('wine',[1080,1920])]:
                            page.locator('#dp-sheet [data-sd=kind-'+look+']').click()
                            page.wait_for_selector('#dp-sheet .dp-card[data-kind='+look+']:not([aria-busy])',timeout=30000)
                            assert page.evaluate("(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]})(document.querySelector('.dp-card .cards img'))")==size,look
                        page.locator('#dp-sheet [data-sd=close]').click()
                        # Closing pastes the card into the day page, then the card moves to its day in the month and the choice is saved.
                        page.wait_for_function("!document.querySelector('#dp-sheet,.dp-fly,.dp-shield')&&document.querySelector('.sd-cell.today.proof:not(.wait) img')?.src&&document.querySelectorAll('.dp-month img[src]').length===1")
                        assert page.evaluate("Object.values(JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.TEST.studyDiary['day:'+todayStr()].cards)")==['wine']
                        assert page.locator('.dp-month [data-kind=wine]').count()==1
                        # A day in the month shows only its pictures and the total time. Touching it opens that day in detail.
                        whole=page.evaluate("Object.values(data.arkFocus).filter(x=>x.day===todayStr()).reduce((n,x)=>n+x.minutes,0)")
                        page.wait_for_function("n=>Number(document.querySelector('.sd-cell.today .sum')?.dataset.m)===n&&document.querySelector('.sd-cell.today .sum').textContent.replace(/\\D+$/,'').endsWith(String(n%60||Math.floor(n/60)))",arg=whole)
                        assert page.locator('.sd-calendar .sd-cell>small').count()==0
                        page.locator('.sd-cell.today').click()
                        assert page.locator('#dp-sheet .dp-day .row [data-card]').count()==1 and page.locator('#dp-sheet .dp-day li').count()>=1
                        page.locator('#dp-sheet [data-sd=close]').click()
                        page.locator('.dp-month button').click()
                        page.locator('#dp-sheet .dp-card[data-kind=wine]:not([aria-busy]) [data-sd=close]').click()
                        # Deleting a proof takes its pictures out of the month at once, keeps the study time and can be undone.
                        gone="(n=>{const s=JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.TEST;return document.querySelectorAll('.dp-month button').length===(n?0:1)&&(s.studyDiary['day:'+todayStr()].noShots||[]).length===n})"
                        page.locator('.dp-month button').click()
                        page.locator('#dp-sheet .dp-card:not([aria-busy]) [data-sd=erase]').click()
                        page.wait_for_function(gone,arg=2)
                        assert page.evaluate("Number(document.querySelector('.sd-cell.today .sum').dataset.m)")==whole
                        page.locator('.dp-undo button').click()
                        page.wait_for_function(gone,arg=0)
                        # One picture can go alone: the card stays with the other one.
                        page.locator('.dp-month button').click()
                        page.locator('#dp-sheet [data-sd=photos]').click()
                        page.locator('#dp-sheet.dp-look [data-sd=drop-0]').click()
                        page.wait_for_function("JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.TEST.studyDiary['day:'+todayStr()].noShots?.length===1&&document.querySelectorAll('.dp-month button').length===1")
                        page.locator('.dp-undo button').click()
                        page.wait_for_function(gone,arg=0)
                        diary.locator('[data-sd=mode][data-id=day]').click()
                    made=page.evaluate("Object.entries(JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.TEST.arkFocus).find(([k])=>k!=='old'&&k!=='timed')")
                    assert made[1]['minutes']==planned and [x['k'] for x in made[1].get('att') or []]==(['start','end'] if kept else [])
                    assert set(x['id'] for x in made[1].get('att') or [])<=set(page.evaluate('ArkHarborCore.attachmentRefs(allSubjects)'))
                    assert diary.locator('[data-run="'+made[0]+'"]').count()>=1
                    assert page.evaluate("localStorage.getItem('noah-ark-focus-v1')") is None
                    assert page.evaluate("(t=>data.studyDiary['day:'+todayStr()].tasks.find(x=>x.title===t).done)",made[1]['title'])
                    # Put the page back for the checks below.
                    page.evaluate("([id,title])=>{delete data.arkFocus[id];data.studyDiary['day:'+todayStr()].tasks.find(x=>x.title===title).done=false;data={...data};allSubjects[currentSubject]=data;return saveData().then(()=>NoahDiary.render())}",[made[0],made[1]['title']])
                    page.wait_for_timeout(1500)
                    if page.locator('#dp-sheet').count():page.locator('#dp-sheet .dp-quiet').click()
                    # A plan that is already late is asked about once, on the same clock: turning it puts the plan off.
                    page.evaluate("(()=>{const n=new Date(),v=data.studyDiary['day:'+todayStr()];window.lateKept=JSON.stringify(v);const m=n.getHours()*60+n.getMinutes();window.lateRoom=m>=20&&m<1200;if(!lateRoom)return;const a=m-20,t=String(Math.floor(a/60)).padStart(2,'0')+':'+String(a%60).padStart(2,'0');v.tasks.push({id:'late-t',title:'늦은 일',done:false});v.events=[...(v.events||[]),{id:'late-e',title:'늦은 일',time:t,duration:30}];data={...data};allSubjects[currentSubject]=data;NoahDiary.render()})()")
                    if page.evaluate('lateRoom'):
                        page.wait_for_selector('#dp-sheet .dp-late')
                        assert page.locator('#dp-sheet').evaluate("e=>Math.abs(e.getBoundingClientRect().height-innerHeight)<2")
                        assert page.locator('.dp-late .e1 text').text_content()=='지금 하기'
                        for _ in range(3):page.locator('.dp-late [data-sd=later]').click()
                        chosen=page.locator('.dp-late .tm-read b').text_content()
                        page.locator('.dp-late .e1').dispatch_event('click')
                        page.wait_for_function("!document.querySelector('#dp-sheet')")
                        page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                        assert page.evaluate("data.studyDiary['day:'+todayStr()].events.find(e=>e.title==='늦은 일').time")==chosen
                        page.evaluate("(()=>{data.studyDiary['day:'+todayStr()]=JSON.parse(lateKept);data={...data};allSubjects[currentSubject]=data;return saveData().then(()=>NoahDiary.render())})()")
                    # A start time chosen on a task becomes a diary event; the alarm stays off until the user turns it on.
                    sent=[]
                    page.on('request',lambda r:sent.append(r.url) if '/api/alarm' in r.url else None)
                    assert diary.locator('[data-sd=alarm]').get_attribute('aria-checked')=='false'
                    # 시각이 정해진 할 일은 시간표에만 한 번 보이고, 그 줄을 눌러 고친다 (v20261228-I)
                    diary.locator('.dp-list .sd-task').first.wait_for(state='hidden')
                    first=page.evaluate("data.studyDiary['day:'+todayStr()].tasks[0].id")
                    diary.locator('.dp-hit[data-id="'+first+'"]').first.click()
                    quick_time(page.locator('#dp-sheet.quick'),'23:10');page.locator('#dp-sheet.quick [data-sd=q-put]').click()
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert diary.locator('.dp-time span').first.text_content()=='23:10'
                    assert page.evaluate("(()=>{const v=data.studyDiary['day:'+todayStr()];return v.events.filter(e=>e.title===v.tasks[0].title&&e.time==='23:10').length})()")==1
                    assert not sent
                    before=page.evaluate("JSON.stringify(data.studyDiary['day:'+todayStr()].events)")
                    todo=page.evaluate("data.studyDiary['day:'+todayStr()].tasks.filter(t=>!t.done).length")
                    assert todo
                    for _ in range(todo):
                        page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000);page.wait_for_timeout(200)
                        check=diary.locator('.dp-grid .s-check[aria-checked=false]')
                        (check if check.count() else diary.locator('.dp-list input[data-task]:visible:not(:checked)')).first.click()
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    assert diary.locator('.dp-finish').is_visible() and diary.locator('.dp-now').count()==0
                    assert page.evaluate("JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.TEST.studyDiary['day:'+todayStr()].tasks.every(t=>t.done)")
                    assert page.evaluate("JSON.stringify(data.studyDiary['day:'+todayStr()].events)")==before
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    assert page.evaluate('JSON.stringify(data.journal)')==original_journal
                    # 일정 넣기: 일간·주간에서 버튼 하나로 적고(월간에는 버튼이 없다), 적은 약속은 눌러서 고치거나 지운다 (v20261225-Z)
                    far=page.evaluate("addDays(todayStr(),40)");quick=page.locator('#dp-sheet.quick')
                    stored="JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.TEST.studyDiary"
                    for view in ['week','month','day']:
                        diary.locator('[data-sd=mode][data-id='+view+']').click()
                        assert diary.locator('.dp-fab').count()==(view!='month'),view
                    diary.locator('.dp-fab').click()
                    assert page.evaluate("document.activeElement.className")=='nm'
                    quick.locator('[data-sd=q-put]').click()
                    assert quick.is_visible() and quick.locator('.err').inner_text()
                    quick.locator('.nm').fill('모의고사');quick.locator('input[type=date]').fill(far);quick_time(quick,'19:00');quick.locator('[data-sd=q-len-90]').click()
                    quick.locator('.nm').press('Enter')
                    page.wait_for_function("d=>{const v="+stored+"['day:'+d];return v?.tasks?.[0].title==='모의고사'&&v.events[0].title==='모의고사'&&v.events[0].time==='19:00'&&v.events[0].duration===90}",arg=far,timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    for title,at in [('모의고사',''),('치과','18:20'),('시험 접수','')]:
                        diary.locator('.dp-fab').click();quick.locator('.nm').fill(title);quick.locator('input[type=date]').fill(far)
                        if title!='모의고사':quick.locator('[data-sd=q-event]').click()
                        if at:quick_time(quick,at)
                        quick.locator('[data-sd=q-put]').click();quick.wait_for(state='detached')
                    page.wait_for_function("d=>{const s="+stored+",v=s['day:'+d];return v.tasks.map(t=>t.title).join()==='모의고사,모의고사 2'&&v.events.length===2&&Object.entries(s).some(([k,x])=>k.startsWith('month:')&&x.events?.some(e=>e.title==='시험 접수'&&e.day===d))}",arg=far,timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    diary.locator('.dp-date input').fill(far)
                    assert diary.locator('.dp-hit').count()==2
                    diary.locator('.dp-hit[aria-label^="치과"]').click();quick_time(quick,'20:40');quick.locator('[data-sd=q-put]').click()
                    page.wait_for_function("d=>"+stored+"['day:'+d].events.some(e=>e.title==='치과'&&e.time==='20:40')",arg=far,timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    diary.locator('.dp-links button').click();quick.locator('[data-sd=q-drop]').click()
                    page.wait_for_function("()=>!JSON.stringify("+stored+").includes('시험 접수')",timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    # 걸리는 시간은 숫자로 직접 적는다. 시각 없이 적은 시간은 나중에 시각을 정하면 그대로 이어진다
                    lens=quick.locator('.dp-len input')
                    diary.locator('.dp-fab').click();quick.locator('.nm').fill('LC 파트2')
                    lens.nth(1).fill('95');lens.nth(1).blur()
                    assert [lens.nth(0).input_value(),lens.nth(1).input_value()]==['1','35']
                    quick.locator('[data-sd=q-put]').click()
                    page.wait_for_function("d=>"+stored+"['day:'+d].tasks.some(t=>t.title==='LC 파트2'&&t.mins===95)",arg=far,timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    made=diary.locator('.dp-list .sd-task').filter(has_text='LC 파트2');field_time(made.locator('.t24'),'14:00')
                    page.wait_for_function("d=>"+stored+"['day:'+d].events.some(e=>e.title==='LC 파트2'&&e.duration===95)",arg=far,timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    diary.locator('.dp-hit[aria-label^="LC 파트2"]').click();lens.nth(0).fill('2');lens.nth(1).fill('5');quick.locator('.nm').fill('LC 파트3');quick.locator('[data-sd=q-put]').click()
                    page.wait_for_function("d=>{const v="+stored+"['day:'+d];return v.tasks.some(t=>t.title==='LC 파트3'&&t.mins===125)&&v.events.some(e=>e.title==='LC 파트3'&&e.duration===125)&&!JSON.stringify(v).includes('LC 파트2')}",arg=far,timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    diary.locator('.dp-hit[aria-label^="LC 파트3"]').click();quick.locator('[data-sd=q-drop]').click()
                    page.wait_for_function("d=>!JSON.stringify("+stored+"['day:'+d]).includes('LC 파트3')",arg=far,timeout=90000)
                    page.wait_for_function("document.querySelector('#sd-status').textContent==='저장했어요'",timeout=90000)
                    diary.locator('[data-sd=today]').click()
                    # 하루 계획: 루틴을 먼저 적고, 빈 시간에 할 일 블록을 놓아 채운다. 다음 날은 묻기만 한다 (v20261225-O)
                    plan_day=page.evaluate("addDays(todayStr(),20)");next_day=page.evaluate("addDays(todayStr(),21)")
                    diary.locator('.dp-date input').fill(plan_day)
                    more(diary,'계획과 루틴 짜기')
                    plan=page.locator('#dp-plan')
                    plan.locator('[data-pl=preset]').filter(has_text='저녁').click()
                    # 블록을 끌면 시작과 끝이 함께 가고, 끝 손잡이를 당기면 길이만, 빈 곳을 누르면 그리로 온다 (v20261228-R)
                    times=lambda:plan.locator('.dp-wheel .mid').inner_text().split('\n')
                    assert times()==['18:30','19:30까지','1시간']
                    plan.locator('.dp-wheel').scroll_into_view_if_needed()
                    drag_wheel(plan,1120,1240);assert times()==['20:30','21:30까지','1시간'],times()
                    drag_wheel(plan,1285,1345);assert times()==['20:30','22:30까지','2시간'],times()
                    drag_wheel(plan,1340,1220);assert times()==['20:30','20:50까지','20분'],times()
                    drag_wheel(plan,1233,1423);assert times()[0]=='23:40' and times()[1]=='00:00까지',times()
                    drag_wheel(plan,600,600);assert times()[2]=='20분' and times()[0].startswith(('09:','10:')),times()
                    plan.locator('.dp-wheel .end').focus()
                    for _ in range(4):page.keyboard.press('ArrowRight')
                    turn_time(plan,'18:30');assert times()==['18:30','19:30까지','1시간'],times()
                    plan.locator('.pl-sheet [data-pl=put]').click()
                    page.wait_for_function("data.studyDiary['pref:routines'].events.some(r=>r.title==='저녁'&&r.repeat==='daily'&&r.duration===60)",timeout=90000)
                    plan.locator('.pl-rt').filter(has_text='저녁').wait_for()
                    # 그날 요일에 쉬는 루틴은 말없이 빠지지 않고 이름이 보이며, 누르면 그날만 들어간다 (v20261226-D)
                    weekend=page.evaluate("d=>[0,6].includes(new Date(d+'T00:00').getDay())",plan_day)
                    plan.locator('[data-pl=preset]').filter(has_text='학교' if weekend else '알바').click();plan.locator('.pl-sheet [data-pl=put]').click()
                    off='학교' if weekend else '알바';plan.locator('.pl-rt').filter(has_text=off).filter(has_text='쉬어요').wait_for()
                    plan.locator('.pl-foot [data-pl=go]').click()
                    # 블록을 끌어다 놓고, 톡 눌러 놓고, 이름을 적어 놓는다. 저녁 자리에 놓으면 옆 빈칸으로 비켜난다 (v20261225-Q)
                    hour=lambda h:page.evaluate("h=>{const e=[...document.querySelectorAll('#dp-plan .pl-tick span')].find(e=>e.textContent===String(h)).parentElement.getBoundingClientRect();return [e.left+e.width/2,e.top]}",h)
                    plan.locator('.pl-tick span').first.wait_for()
                    toggle=plan.locator('.pl-off [data-pl=today]').filter(has_text=off);assert plan.locator('.pl-fold').filter(has_text=off).count()==0
                    toggle.click();plan.locator('.pl-fold').filter(has_text=off).first.wait_for()
                    toggle.click();plan.locator('.pl-off [aria-pressed=false]').filter(has_text=off).wait_for();assert plan.locator('.pl-fold').filter(has_text=off).count()==0
                    plan.locator('[data-pl=back]').click();plan.locator('.pl-rt').filter(has_text=off).locator('[data-pl=drop]').click();plan.locator('.pl-rt').filter(has_text=off).wait_for(state='detached');plan.locator('.pl-foot [data-pl=go]').click();plan.locator('.pl-tick span').first.wait_for()
                    # 할 일 블록은 미리 만들어져 있지 않다. 예시를 누르거나 이름을 적어 직접 만든다 (v20261226-D)
                    job=lambda t:plan.locator('.pl-job').filter(has_text=t)
                    assert plan.locator('.pl-tray:not(.share) .pl-job').count()==0   # 두 번 넘게 틀린 것은 권하는 줄(.share)에 따로 나온다 (v20261231-B)
                    plan.locator('.pl-jobs [data-pl=eg]').filter(has_text='오답 다시 보기').click();plan.locator('[data-pl=make]').click();job('오답 다시 보기').wait_for()
                    for title,mins in (('RC 모의고사','60'),('단어 외우기','60')):
                        plan.locator('[data-pl=own]').click();plan.locator('.nm').fill(title);plan.locator('.dp-len input').nth(0).fill('0');plan.locator('.dp-len input').nth(1).fill(mins);plan.locator('[data-pl=make]').click();job(title).wait_for()
                    plan.locator('[data-pl=own]').click();plan.locator('.nm').fill('단어 외우기');plan.locator('[data-pl=make]').click()
                    assert '같은 이름' in plan.locator('.pl-err').inner_text();plan.locator('[data-pl=shut]').click()
                    tile=job('오답 다시 보기').locator('.pl-bk').bounding_box();x,y=hour(21)
                    page.mouse.move(tile['x']+40,tile['y']+20);page.mouse.down();page.mouse.move(tile['x']+60,tile['y']-20,steps=3);page.mouse.move(x,y+22,steps=6);page.mouse.up()
                    block=plan.locator('.pl-board .pl-bk')
                    assert block.count()==1 and plan.locator('.pl-board .sel').count()==1
                    # 0시부터 24시까지 하루가 다 보이고, 오전에도 저녁에도 끌어다 놓인다 (v20261228-T)
                    assert plan.locator('.pl-tick').count()==24 and [plan.locator('.pl-tick span').first.inner_text(),hour(12)[0]>hour(0)[0]]==['0',True]
                    for h,half in ((8,'am'),(21,'pm')):
                        at=block.first.bounding_box();x,y=hour(h);page.mouse.move(at['x']+30,at['y']+at['height']/2);page.mouse.down();page.mouse.move(x-20,y+20,steps=6);page.mouse.move(x,y+24,steps=3);page.mouse.up()
                        page.wait_for_function("([h,half])=>{const e=document.querySelector('#dp-plan .pl-board .pl-bk'),m=e.children[1].textContent.split(':').map(Number);return !e.classList.contains('up')&&(m[0]<12)===(half==='am')&&Math.abs(m[0]-h)<=2;}",arg=[h,half],timeout=5000)
                    block.first.focus();page.keyboard.press('Shift+ArrowDown')
                    job('RC 모의고사').locator('.pl-bk').click()
                    job('단어 외우기').locator('.pl-bk').click()
                    assert block.count()==3
                    plan.locator('.pl-span').click();plan.locator('.dp-len input').nth(0).fill('0');plan.locator('.dp-len input').nth(1).fill('35');plan.locator('[data-pl=putlen]').click()
                    assert plan.locator('.pl-span u').inner_text()=='35분'
                    plan.locator('[data-pl=pull]').click()
                    assert block.count()==2
                    job('단어 외우기').locator('.pl-len').click();plan.locator('.dp-len input').nth(0).fill('0');plan.locator('.dp-len input').nth(1).fill('25');plan.locator('[data-pl=pen]').nth(5).click();plan.locator('[data-pl=make]').click()
                    page.wait_for_function("()=>"+stored+"['pref:jobs']?.events.some(j=>j.title==='단어 외우기'&&j.duration===25&&j.color==='#a9dce0')",timeout=90000)
                    page.wait_for_function("[...document.querySelectorAll('.pl-len')].some(e=>e.textContent==='25분')",timeout=90000)
                    job('단어 외우기').locator('.pl-len').click();plan.locator('[data-pl=unjob]').click()
                    page.wait_for_function("()=>"+stored+"['pref:jobs'].events.length===2&&document.querySelectorAll('.pl-tray:not(.share) .pl-job').length===2",timeout=90000)
                    assert page.evaluate("document.querySelector('#dp-plan').scrollWidth<=innerWidth")
                    placed=page.evaluate("[...document.querySelectorAll('#dp-plan .pl-board .pl-bk')].map(e=>[e.firstChild.textContent,e.children[1].textContent.slice(0,5)]).sort((a,b)=>a[1]<b[1]?-1:1)")
                    plan.locator('[data-pl=fill]').click()
                    plan.wait_for(state='detached')
                    bands="d=>(data.studyDiary['day:'+d]?.events||[]).filter(e=>e.band).map(e=>[e.title,e.time,e.duration])"
                    filled=page.evaluate(bands,plan_day)
                    assert [x[:2] for x in filled]==placed and dict((x[0],x[2]) for x in filled)=={'오답 다시 보기':50,'RC 모의고사':60}
                    assert all(int(x[1][:2])*60+int(x[1][3:])+x[2]<=1110 or int(x[1][:2])*60+int(x[1][3:])>=1170 for x in filled)
                    assert diary.locator('.dp-list .sd-task').count()==2 and diary.locator('.dp-row i.rt').count()>=2
                    # 루틴 이름은 칠해진 그 칸 안에 있어야 한다
                    assert diary.locator('.dp-row i.rt').evaluate_all("rows=>rows.every(i=>{const n=i.querySelector('b').getBoundingClientRect(),b=i.getBoundingClientRect();return n.width>0&&n.left>=b.left&&n.right<=b.right&&n.top>=b.top-1&&n.bottom<=b.bottom+1;})")
                    diary.locator('[data-sd=next]').click()
                    diary.locator('[data-sd=plan-same]').click()
                    page.wait_for_function("d=>data.studyDiary['day:'+d]?.tasks?.length===2",arg=next_day,timeout=90000)
                    assert page.evaluate(bands,next_day)==page.evaluate(bands,plan_day)
                if tab=='memo':
                    assert page.locator('.mn-head h2:visible,.mn-root-head .mn-summary').count()==0
                    assert page.locator('[data-unit-manage]:visible').count()==1
                if tab=='wrong':
                    assert page.locator('.wa-overview-head h3').count()==0
                if tab=='settings':
                    assert page.locator('#panel-settings>.rv-title,.sb-tt small').count()==0
                    categories=page.locator('#panel-settings .nn-section:visible')
                    account=categories.filter(has_text='백업과 동기화')
                    assert categories.count()>=2 and page.locator('#sync-block').is_hidden()
                    account.click()
                    assert categories.count()==1 and account.get_attribute('aria-expanded')=='true'
                    assert page.locator('#sync-block > h3').is_visible()
                    account.click()
                    assert categories.count()>=2 and page.locator('#sync-block').is_hidden()
                    # 설정은 여섯 줄로 줄이고, AI 이용권은 눌러야 펼쳐진다 (v20261228-I)
                    assert page.locator('#beta-block').is_hidden()
                    page.locator('#s-ai').click();assert page.locator('#beta-status').is_visible()
                    page.locator('#s-ai').click();assert page.locator('#beta-block').is_hidden()
                if tab=='review':
                    assert page.locator('#rv-home>.rv-title').count()==0
                    assert page.locator('#rv-date').is_visible()
                    assert page.locator('#v-trip').count()==0
                    assert page.locator('#s-ways [data-way]:visible').count()>=6 and page.locator('#v-coach').is_hidden()
                    assert 'Lv.' not in page.locator('#rv-home').inner_text()
                    assert 'radial-gradient' in page.locator('#rv-modes .rv-mode').first.evaluate("e=>getComputedStyle(e,'::before').backgroundImage")
                    assert 'repeating-linear-gradient' in page.locator('#rv-modes .rv-mode').nth(1).evaluate("e=>getComputedStyle(e,'::before').backgroundImage")
                if tab=='scaninput':
                    assert page.locator('#nn-scan-title,.type-toggle:visible').count()==0
                    assert page.locator('#tut-help').is_visible()
                    assert page.locator('#ni-home').get_by_role('button', name='사용법', exact=True).count()==1
                    assert page.locator('#ni-home .ni-tile:visible').count()==4
                    assert page.locator('#tut').count()==0 # 자료가 있는 공책에는 저절로 뜨지 않는다
                    page.locator('#tut-help').click()
                    page.locator('#tut .tut-skip').wait_for(state='visible')
                    page.locator('#tut .tut-skip').click()
                    assert page.locator('#tut').count()==0
            # 골라서 공부하기: 누른 방법이 화면 전체로 열리고, 공부를 닫으면 그 화면으로, 뒤로 가면 복습으로 돌아온다 (v20261228-I)
            page.locator('[data-na-tab=study]').click();page.locator('[data-na-tab=review]').click()
            way=page.locator('#s-way')
            for k in ('flash','quiz'):
                page.locator('#s-ways [data-way='+k+']').click()
                assert way.get_attribute('data-way')==k and page.evaluate("document.getElementById('app-shell').inert")
                assert way.evaluate("e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-innerWidth)<2&&Math.abs(r.height-innerHeight)<2&&e.scrollWidth<=innerWidth+1}")
                way.locator('[data-range=all]').click();way.locator('[data-n="0"]').click()
                assert way.locator('.s-go').is_enabled() and way.locator('.s-go').evaluate("e=>{const r=e.getBoundingClientRect();return r.bottom<=innerHeight+1&&r.height>=44}")
                if k=='flash':
                    way.locator('.s-go').click();page.locator('#fl-view.show').wait_for()
                    page.locator('#fl-close').click();page.wait_for_function("document.getElementById('s-way').inert===false")
                    assert way.is_visible()
                way.locator('[data-x]').click();way.wait_for(state='hidden')
                assert not page.evaluate("document.getElementById('app-shell').inert")
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            page.locator('[data-na-tab=study]').click()
            page.locator('[data-na-tab=wrong]').click()
            # 학습은 마지막에 보던 곳으로 돌아오고, 탭 줄은 화면을 내려도 남는다
            page.locator('[data-na-tab=journal]').click()
            page.locator('[data-na-tab=study]').click()
            assert page.locator('[data-na-tab=wrong]').get_attribute('aria-selected')=='true'
            assert page.locator('#wrong-note-area').is_visible()
            assert page.locator('#na-tabs').evaluate("e=>getComputedStyle(e).position")=='sticky'
            assert page.locator('.wa-book-card:visible').count()==2
            assert page.locator('.wa-unit:visible').count()==0
            page.locator('#nn-filter summary').click()
            page.locator('.wa-search').fill('RC5')
            assert page.locator('.wa-book-card:visible').count()==1
            page.locator('.wa-book-card:visible').click()
            assert page.locator('.wa-unit:visible').count()==1
            assert page.locator('#panel-memo>.wa-only-title,.wa-page-title').count()==0
            assert page.locator('.wa-unit:visible .note-item:visible').count()==1
            assert 'following address' in page.locator('.wa-unit:visible .note-item:visible .wa-question-text').inner_text()
            assert page.locator('.wa-unit:visible .wa-choice:visible').count()==2
            assert page.locator('.wa-unit:visible .wa-answer:visible').count()==0
            page.locator('.wa-unit:visible .wa-reveal:visible').click()
            assert page.locator('.wa-unit:visible .wa-answer:visible').is_visible()
            page.locator('.wa-unit:visible .wa-reveal:visible').click()
            assert page.locator('.wa-unit:visible .wa-answer:visible').count()==0
            # Tapping a choice shows the verdict, answer and explanation at once and records nothing.
            page.locator('.wa-unit:visible .wa-choice[data-k=B]:visible').click()
            leaf=page.locator('.wa-unit:visible .note-item:visible')
            assert leaf.locator('.wa-verdict').inner_text()=='오답'
            assert leaf.locator('.wa-answer').is_visible() and 'fixture explanation' in leaf.locator('.note-item-body').inner_text()
            assert leaf.locator('.wa-miss').get_attribute('data-k')=='B' and leaf.locator('.wa-right').get_attribute('data-k')=='A'
            page.evaluate('renderWrongArchive()')
            assert leaf.locator('.wa-verdict').inner_text()=='오답'
            leaf.locator('.wa-reveal').click()
            assert leaf.locator('.wa-answer').is_hidden() and leaf.locator('.wa-right,.wa-miss,.wa-picked').count()==0
            leaf.locator('.wa-choice[data-k=A]').click()
            assert leaf.locator('.wa-verdict').inner_text()=='정답' and leaf.locator('.wa-miss').count()==0
            for op in ['수정','삭제']: assert page.locator('.wa-unit:visible .wa-leaf-tools:visible').get_by_text(op,exact=True).is_visible()
            assert page.locator('.wa-unit:visible .nn-more').count()==0
            # Exercise the pointer recognizer independently of OS-generated touch events.
            def finger(event,x,y):
                leaf.locator('.wa-question-text').dispatch_event('pointer'+event,dict(pointerId=3,pointerType='touch',isPrimary=True,
                    button=0,buttons=0 if event in ('up','cancel') else 1,clientX=x,clientY=y))
            counter=page.locator('.wa-unit:visible .wa-counter')
            finger('down',210,270)
            page.clock.fast_forward(600)
            finger('up',210,270)
            for op in ['수정','삭제','취소']:
                assert page.locator('#nn-ops').get_by_text(op,exact=True).is_visible()
            page.locator('#nn-ops').get_by_text('취소',exact=True).click()
            finger('down',210,270)
            finger('move',209,310)
            page.clock.fast_forward(600)
            finger('up',80,310)
            assert page.locator('#nn-ops').is_hidden() and counter.inner_text()=='1 / 2'
            for x,end,expected in [(210,80,'2 / 2'),(80,210,'1 / 2')]:
                finger('down',x,270)
                finger('move',end,274)
                finger('up',end,274)
                assert counter.inner_text()==expected
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            page.locator('.wa-unit:visible .wa-next').click()
            assert 'Second RC5 question' in page.locator('.wa-unit:visible .note-item:visible .wa-question-text').inner_text()
            assert page.locator('.wa-unit:visible .wa-counter').inner_text()=='2 / 2'
            page.locator('.wa-unit:visible .wa-prev').click()
            assert page.locator('.wa-unit:visible .wa-counter').inner_text()=='1 / 2'
            page.locator('.wa-unit:visible [data-wa-page="1"]').click()
            assert page.locator('.wa-unit:visible .wa-counter').inner_text()=='2 / 2'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('.wa-unit:visible .wa-unit-edit').click();page.locator('#s-sheet .r').filter(has_text='골라서 지우기').click()
            assert page.locator('.wa-unit:visible .note-item:visible').count()==2
            page.locator('.wa-unit:visible .memo-sel-cb[data-id=q1]').check()
            assert page.locator('.wa-unit:visible .memo-sel-info').inner_text()=='1개 선택됨'
            page.locator('.wa-unit:visible .memo-sel-cancel').click()
            page.locator('.wa-back').click()
            page.locator('#wrong-f-wrong').click()
            assert page.locator('.wa-book-card:visible').count()==1
            page.locator('#nn-filter summary').click()
            page.locator('#wrong-f-all').click()
            assert page.locator('.wa-book-card:visible').count()==2
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('#s-gear').click()
            page.locator('#nf-open').click()
            assert page.locator('#na-font').evaluate("(el)=>el.getBoundingClientRect().right<=el.parentElement.getBoundingClientRect().right+1")
            assert page.locator('#nf-room [data-paper]').evaluate_all("(els)=>els.length===6&&els.every(e=>e.getBoundingClientRect().width>80&&e.scrollWidth<=e.clientWidth+1)")
            page.locator('[data-nf-close]').click()
            assert page.locator('#na-font option[value=handwritten]').count()==0
            # Retired notebook font is safely normalized on reopening, without touching learning data.
            page.evaluate("let a=JSON.parse(localStorage.getItem('noah-atelier-v7-appearance'));a.TEST.interior='handwritten';localStorage.setItem('noah-atelier-v7-appearance',JSON.stringify(a))")
            page.locator('#switch-subject-btn').click()
            page.locator('#subject-list .subject-row').first.click()
            page.wait_for_function("document.getElementById('app-shell').dataset.naInterior==='editorial'")
            page.locator('#s-gear').click()
            assert page.locator('#na-font').input_value()=='editorial'
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            page.locator('#nf-open').click()
            # Each typography choice updates settings titles, form fields, tabs, and group labels together.
            for key,body,head in [('editorial','InteriorDM','AtelierCormorant'),('classic','AtelierLora','AtelierPlayfair'),('modern','InteriorDM','InteriorDM'),('focus','InteriorInter','InteriorInter'),('academic','InteriorMerriweather','InteriorMerriweather'),('quiet','InteriorInter','InteriorInter'),('softline','InteriorManrope','InteriorManrope'),('french','InteriorJost','AtelierCormorant'),('atelier','InteriorManrope','InteriorFraunces')]:
                page.locator('#na-font').select_option(key)
                for selector in ['#na-font','#nf-room [data-paper]','#settings-search','#na-edit-cover','#na-tabs button','#panel-settings .sb-tt','#beta-block .btn']:
                    assert body in page.locator(selector).first.evaluate('(el)=>getComputedStyle(el).fontFamily'), (key,selector)
                for selector in ['#panel-settings .na-appearance h3','#panel-settings .set-group','#beta-block>h3']:
                    assert body in page.locator(selector).first.evaluate('(el)=>getComputedStyle(el).fontFamily'), (key,selector)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert body in page.locator('#ai-title').evaluate('(el)=>getComputedStyle(el).fontFamily')
                assert body in page.locator('#ai-close').evaluate('(el)=>getComputedStyle(el).fontFamily')
                assert page.locator('#panel-settings .na-appearance h3').evaluate('(el)=>getComputedStyle(el).fontFamily')==page.locator('#settings-search').evaluate('(el)=>getComputedStyle(el).fontFamily')
            # 글씨체 한 벌: 보기 칸을 누르면 설정 · 요점 · 일지 글꼴이 함께 바뀌고 저장된다.
            for key,family in [('pretend','Pretendard Variable'),('maru','Noah Maru'),('hahm','Hahmlet'),('mallang','Noah Round'),('mungu','Noah Seed'),('batang','Gowun Batang'),('pov','Fraunces'),('tajagi','Noah Type'),('dambaek','Work Sans')]:
                page.locator(f'[data-nf={key}]').click()
                assert page.locator('#na-font').input_value()==key
                assert page.locator('.nf-pick [aria-pressed=true]').evaluate_all('(els)=>els.map(e=>e.dataset.nf)')==[key]
                assert page.evaluate("JSON.parse(localStorage.getItem('noah-atelier-v7-appearance')).TEST.interior")==key
                assert family in page.locator('#panel-settings .na-appearance h3').evaluate("(el)=>getComputedStyle(el).getPropertyValue('--na-head')"), key
                assert family in page.locator('#note-list').evaluate("(el)=>getComputedStyle(el).getPropertyValue('--k-title')"), key
                assert family in page.locator('.nf-scr[data-scr=card] .nf-t').first.evaluate("(el)=>getComputedStyle(el).fontFamily"), key
                assert page.locator('.nf-pick').evaluate("(el)=>[...el.children].every(b=>[...b.children].every(c=>c.scrollWidth<=b.clientWidth))"), key
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            # 색 테마 · 표지 색 · 글씨 크기도 이 화면 한곳에서 바뀐다.
            assert page.locator('#look-block, #look-parts').count()==0
            # 화면 꾸미기도 이 화면에 합쳤다 (v20261226-C): 앱 이름은 적는 대로 미리 보이고, 테마를 눌러도 적던 이름이 남고, 이미 고른 설정은 그대로 쓴다.
            page.locator('#pf-name').fill('나의 공부방')
            assert page.locator('#nf-app').inner_text()=='나의 공부방'
            page.locator('#nf-room #pf-font [data-v=serif]').click()
            assert page.evaluate("document.documentElement.dataset.font")=='serif'
            assert page.locator('#pf-name').input_value()=='나의 공부방'
            page.locator('#pf-name-save').click()
            assert page.locator('#nf-room #toast').inner_text()=='앱 이름을 바꿨어요'
            assert page.evaluate("[prefsGet().name,document.title]")==['나의 공부방','나의 공부방']
            page.locator('#pf-name').fill('')
            page.locator('#pf-name').press('Enter')
            assert page.evaluate("document.title")=='NOAH NOTE'
            page.locator('#nf-room #pf-font [data-v=sans]').click()
            assert page.evaluate("document.documentElement.dataset.font===undefined")
            page.locator('#pf-subj').fill('TEST2')
            page.locator('#pf-subj').press('Enter')
            page.wait_for_function("currentSubject==='TEST2'&&document.getElementById('nf-now').textContent===(JSON.parse(localStorage.getItem('noah-atelier-v7-appearance')).TEST2?.name||'TEST2')")
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            page.locator('#pf-subj').fill('TEST')
            page.locator('#pf-subj-save').click()
            page.wait_for_function("currentSubject==='TEST'&&!!JSON.parse(localStorage.getItem('noah-atelier-v7-appearance')).TEST")
            page.locator('#nf-room #pf-theme [data-v=cream]').click()
            assert page.evaluate("document.documentElement.dataset.theme")=='cream'
            page.locator('#nf-room #pf-theme [data-v=default]').click()
            page.locator('#nf-room #pf-size [data-v="1.12"]').click()
            assert page.evaluate("document.documentElement.style.getPropertyValue('--fs')")=='1.12'
            page.locator('#nf-room #pf-size [data-v="1"]').click()
            cover=page.evaluate("JSON.parse(localStorage.getItem('noah-atelier-v7-appearance')).TEST.color")
            page.locator('#nf-room [data-cover="#397d80"]').click()
            assert page.locator('#app-shell').evaluate("(el)=>el.style.getPropertyValue('--na-cover')")=='#397d80'
            page.evaluate("(c)=>document.querySelector('#nf-room [data-cover=\"'+c+'\"]')?.click()",cover)
            # 다이어리 여섯 권: 고르면 화면과 글씨체가 함께 바뀌고, '기본'으로 돌아오면 쓰던 글씨체·속지·표지가 그대로다.
            look="JSON.parse(localStorage.getItem('noah-atelier-v7-appearance')).TEST"
            before=page.evaluate(look)
            assert page.locator('#nf-room [data-kind-pick]').count()==7
            for kind,suit in [('num','pretend'),('weave','dambaek'),('page','hahm'),('trip','pretend'),('bloom','pov'),('crayon','maru')]:
                page.locator(f'#nf-room [data-kind-pick={kind}]').click()
                now=page.evaluate(look)
                assert (now['kind'],now['interior'],now['paper'])==(kind,suit,'plain'), now
                assert page.evaluate('document.documentElement.dataset.kind')==kind
                assert page.locator('#nf-room [data-kind-pick][aria-pressed=true]').get_attribute('data-kind-pick')==kind
                assert page.locator('#cs-home .kh').count()==1, kind
                assert page.locator('#nf-room .nf-cover').is_hidden(), kind
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), kind
            page.wait_for_function("document.querySelectorAll('#nf-room [data-cray-pick]').length===9")
            page.locator('#nf-room [data-cray-pick="밤"]').click()
            assert page.evaluate(look)['pic']=='밤'
            page.locator('#nf-room [data-kind-pick=""]').click()
            assert page.evaluate(look)==before
            assert page.evaluate("document.documentElement.dataset.kind===undefined&&!document.querySelector('#cs-home .kh')")
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            page.locator('[data-nf-close]').click()
            assert page.locator('.na-appearance').is_visible()
            page.locator('#nf-open').click()
            page.locator('#na-font').select_option('classic')
            page.locator('#nf-room [data-paper=ruled]').click()
            page.locator('[data-nf-close]').click()
            assert page.locator('#app-shell').get_attribute('data-na-interior')=='classic'
            assert page.locator('#app-shell').get_attribute('data-na-paper')=='ruled'
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            assert page.evaluate("JSON.parse(localStorage.getItem('noah-atelier-v7-appearance')).TEST.paper")=='ruled'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.locator('.na-appearance .s-i svg').count()==3
            # 효과음 (v20261229-A): 스위치 하나로 끄고 켜며, 다시 켜면 끄기 전 크기로 돌아온다
            effect=page.locator('#s-sfx .s-switch')
            assert effect.get_attribute('aria-checked')=='true'
            page.locator('#s-sfx [data-v=high]').click()
            effect.click()
            assert effect.get_attribute('aria-checked')=='false' and page.locator('#s-sfx .set').is_hidden()
            assert page.evaluate("NoahSfx.level()")=='off'
            effect.click()
            assert page.locator('#s-sfx [data-v=high]').get_attribute('aria-checked')=='true'
            if width==390:
                page.wait_for_function("document.documentElement.classList.contains('nn-ios-standalone')")
                page.wait_for_function("parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nn-dock-height'))<=34 || getComputedStyle(document.documentElement).getPropertyValue('--nn-dock-height').includes('safe-area')")
                page.locator('#nn-app-scroll').evaluate('(e)=>{e.scrollTop=e.scrollHeight}')
                assert page.locator('#app-ver').evaluate("(e)=>{const r=e.getBoundingClientRect(),s=document.querySelector('#nn-app-scroll').getBoundingClientRect();return r.bottom<=s.bottom+1&&r.top>=s.top}")
            # Restored failed PDF is closed, while an active page-picker remains untouched.
            page.evaluate("aiPanel('PDF에서 페이지 고르기').innerHTML='<button id=pp-retry>다시 열기</button>'; window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
            assert page.locator('#aipanel').is_hidden()
            page.evaluate("aiPanel('PDF에서 페이지 고르기').innerHTML='<div id=pp-grid></div>'; window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
            assert page.locator('#aipanel').is_visible()
            page.locator('#ai-close').click()
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            page.locator('#switch-subject-btn').click()
            assert page.locator('#subject-list .na-book').count()==1
            assert page.locator('#picker-sub').is_hidden()
            assert page.locator('#picker-sub').text_content()==''
            assert page.evaluate("!document.documentElement.dataset.naActiveInterior")
            page.close()
        # Tester invite, Instagram-style viewport, account login/back and signup.
        for mode in ('login','register','existing-backup'):
            page=b.new_page(viewport={'width':375,'height':667},is_mobile=True,has_touch=True,
                user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Instagram',
                service_workers='block',reduced_motion='reduce')
            box=['']
            def api(route):
                url=route.request.url
                if '/api/vault?op=' in url:
                    versions=['1766320800000-00000000-0000-4000-8000-000000000001'] if mode=='existing-backup' else []
                    route.fulfill(json={'ok':True,'versions':versions})
                elif '/api/account?op=' in url:
                    box.append(json.loads(route.request.post_data).get('box') or box[-1])   # 저장한 상자를 그대로 돌려준다
                    route.fulfill(json={'box':box[-1],'rev':1})
                elif '/api/beta?op=status' in url:
                    route.fulfill(json={'used':0,'limit':1000,'today':0,'daily':20})
                elif url.startswith(base): route.continue_()
                else: route.abort()
            page.route('**/*',api)
            page.goto(base+'/#beta='+'a'*64)
            page.wait_for_function('dataReady===true')
            if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
            page.locator('#nd-later').click()   # 인스타 안에서는 사파리로 가라는 안내가 먼저 뜬다 (v20261226-A)
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==('a'*64)
            assert page.locator('#rescue').evaluate('(e)=>!e.open')
            assert page.locator('#nn-tools-picker').is_hidden()
            assert page.locator('#na-id .f-account').is_visible() and page.locator('#nn-books .f-account').is_hidden()
            page.locator('#nn-books>summary').click()
            assert page.locator('#nn-tools-picker').is_hidden()
            page.locator('#na-id .f-account').click()
            if mode=='register':   # 새로 온 사람은 번호를 받지 않고 아이디를 직접 정한다 (v20261229-C)
                page.locator('#f-id-swap').click()
                assert page.locator('#f-id-code').count()==0   # 초대 링크로 왔으면 코드를 묻지 않는다
                page.locator('#f-id-name').fill('tester');page.locator('#f-id-pass').fill('test-pass-only-123!')
                page.locator('#f-id-go').click()
                page.wait_for_function("window.NoahId.name()==='tester'",timeout=20000)
                page.locator('#na-create').click()
            else:   # 예전에 받은 계정 번호로도 그대로 들어간다
                page.locator('#f-id-old').click()
                page.locator('#f-id').fill('a'*24)
                page.locator('#f-pw').fill('test-pass-only-123!')
                page.locator('#f-submit').click()
                page.locator('#f-start-notebook').wait_for(state='visible')
                assert page.locator('#f-save').is_disabled()
                assert page.locator('#f-auto').is_disabled()
                assert page.locator('#f-versions [data-version]').count()==(1 if mode=='existing-backup' else 0)
                if mode=='login':
                    # Exact tester back pattern: still able to create immediately.
                    page.locator('#v-back').click()
                    assert page.locator('#na-create').is_visible()
                    assert not page.locator('#rescue').evaluate('(el)=>el.open')
                    page.locator('#na-create').click()
                else:
                    page.locator('#f-start-notebook').click()
            assert page.locator('#na-dialog').is_visible()
            page.locator('[data-na-design="7"]').click()
            page.locator('#na-dialog [name=name]').fill('NEW')
            page.locator('.na-submit').click()
            page.wait_for_function("currentSubject==='NEW'")
            assert page.locator('#app-shell').is_visible()
            assert page.evaluate("Object.keys(allSubjects).join(',')")=='NEW'
            page.wait_for_function("!!JSON.parse(localStorage.getItem('noah-note-srs-data')||'{}').subjects?.NEW")
            # Study time that was still adding up when the app was closed is written once after the next start.
            page.evaluate("(()=>{const n=Date.now()-1200000;localStorage.setItem('noah-ark-study-v1',JSON.stringify({run:null,done:[{id:'closed-app',subject:'NEW',day:todayStr(),kind:'memo',spans:[[n-420000,n]],last:n}]}))})()")
            page.reload()
            page.wait_for_function('dataReady===true')
            if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
            assert page.evaluate("Object.hasOwn(allSubjects,'NEW')")
            page.wait_for_function("JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.NEW.arkFocus?.['closed-app']?.minutes===7",timeout=20000)
            # The waiting list is cleared only after the save has come back, a moment after the record shows up in storage.
            page.wait_for_function("JSON.parse(localStorage.getItem('noah-ark-study-v1')).done.length===0",timeout=10000)
            assert page.evaluate("allSubjects.NEW.arkFocus['closed-app'].app")=='memo'
            page.locator('#nn-books>summary').click()
            assert page.locator('#nn-tools-picker').is_visible()
            page.locator('#picker-edit-btn').click()
            assert page.locator('.subject-del-btn').is_visible()
            page.locator('#nn-books>summary').click()
            page.locator('.subject-del-btn').wait_for(state='detached')
            assert page.evaluate("Object.keys(allSubjects).join(',')")=='NEW'
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==('a'*64)
            assert page.locator('#subject-list .na-book').count()==1
            page.close()
        # 공책 꾸미기 (v20261225-R): 내 그림을 넣어 만든 표지가 새로 열어도 남고, 학습 기록은 그대로여야 한다.
        page=b.new_page(viewport={'width':390,'height':780},service_workers='block',reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        # 웹킷은 넣은 그림의 blob: 주소도 이 가로채기를 거친다. 막으면 그림을 열 수 없다.
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((base,'blob:'+base)) else r.abort())
        page.add_init_script(BASE_PAPER)
        page.goto(base)
        page.wait_for_function('dataReady===true')
        page.evaluate("localStorage.setItem('noah-note-tut-practice','1')")
        if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
        page.locator('#rescue summary').click()
        page.locator('#na-create').click()
        page.locator('.nc-entry').click()
        page.wait_for_function("document.querySelectorAll('.nc [data-art]').length===14")
        picture=base64.b64decode(page.evaluate("()=>{const c=document.createElement('canvas');c.width=300;c.height=400;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,300,400);x.fillStyle='#2a9d6f';x.fillRect(100,100,100,150);return c.toDataURL('image/png').split(',')[1]}"))
        page.locator('.nc input[type=file]').set_input_files({'name':'mine.png','mimeType':'image/png','buffer':picture})
        page.locator('.nc [data-cut]').wait_for()
        # 흰 배경은 지워지고 그림만 남는다: 300x400 이던 그림이 100x150 비율이 된다.
        assert page.locator('.nc-stage .nc-ar img').evaluate('async e=>{await e.decode();return Math.abs(e.naturalHeight/e.naturalWidth-1.5)<.05}')
        page.locator('[data-next]').click()
        page.locator('.nc [data-auto]').first.wait_for()
        page.locator('.nc [data-pal="7"]').click()
        page.locator('[data-next]').click()
        page.locator('.nc [data-paper=corn]').click()
        page.locator('.nc [data-font=book]').click()
        page.locator('[data-next]').click()
        page.locator('[data-next]').click()
        assert page.locator('.nc-msg').inner_text()=='공책 이름을 적어 주세요.'
        page.locator('#nc-name').fill('<b>꾸민 공책')
        page.locator('#nc-exam').fill(page.evaluate("addDays(todayStr(),30)"))
        page.locator('[data-next]').click()
        page.locator('.nc [data-open]').click()
        page.wait_for_function("!document.querySelector('#nc-dialog').open && currentSubject==='<b>꾸민 공책'")
        shell=page.locator('#app-shell')
        assert shell.get_attribute('data-na-paper')=='corn' and shell.get_attribute('data-na-interior')=='batang' and shell.get_attribute('data-nc')=='1'
        assert page.locator('#switch-subject-btn .nc-mark').count()==1
        assert 'D-30' in page.locator('.top').inner_text().replace(' ','')
        # 설정에서 과목 이름을 바꿔도 꾸민 표지가 따라온다.
        page.evaluate("document.getElementById('pf-subj').value='새 이름';document.getElementById('pf-subj-save').click()")
        page.wait_for_function("currentSubject==='새 이름'")
        assert page.evaluate("Object.keys(JSON.parse(localStorage.getItem('noah-atelier-v7-appearance'))).join()")=='새 이름'
        page.wait_for_function("new Promise(ok=>{const r=indexedDB.open('noah-note-cover',1);r.onsuccess=()=>{const g=r.result.transaction('pic').objectStore('pic').getAllKeys();g.onsuccess=()=>{r.result.close();ok(g.result.join()==='새 이름')}}})")
        page.reload()
        page.wait_for_function('dataReady===true')
        if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
        page.locator('#subject-list .nc-bk .nc-ar img').wait_for()
        assert page.locator('#subject-list .nc-nm').count()==1 and page.locator('#subject-list .nc-nm b').count()==0
        # 크레파스 그림 표지 (v20261225-AA): 표지에 글씨가 없고, 책등 색만 고른다. 펼친 뒤 화면이 멈추지 않는다.
        page.locator('#nn-books>summary').click();page.locator('#rescue summary').click()
        page.locator('#na-create').click()
        page.locator('.nc-entry').click()
        page.locator('.nc [data-pane=cray]').click()
        assert page.locator('.nc-crays [data-art]').count()==9
        page.locator('.nc-crays [data-art]').nth(3).click()
        assert page.locator('.nc-modes,.nc-siz').count()==0
        page.locator('[data-next]').click()
        page.locator('.nc [data-spine="6"]').click()
        page.locator('[data-next]').click()
        page.locator('[data-next]').click()
        page.locator('#nc-name').fill('크레파스')
        assert page.locator('.nc-stage .nc-nm').count()==0
        page.locator('[data-next]').click()
        page.locator('.nc [data-open]').click()
        page.wait_for_function("!document.querySelector('#nc-dialog').open && currentSubject==='크레파스'")
        assert shell.get_attribute('data-nc-cray')=='1'
        assert page.evaluate("new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))")
        assert page.evaluate("getComputedStyle(document.querySelector('#panel-review'),'::after').backgroundImage.startsWith('url(')")
        page.reload()
        page.wait_for_function('dataReady===true')
        if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
        page.locator('#subject-list .nc-cray .nc-ar img').wait_for()
        assert page.locator('#subject-list .nc-cray').evaluate("e=>getComputedStyle(e).getPropertyValue('--nc-a').trim()")=='#cf4a30'
        assert page.evaluate("!JSON.stringify(JSON.parse(localStorage.getItem('noah-note-srs-data')||'{}')).includes('data:image')")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert errors==[],errors
        page.close()
        b.close()
        if engine=='webkit':
            # The installed app has lasting storage: there a timer photo must be compressed, kept and read back.
            with tempfile.TemporaryDirectory() as folder:
                c=p.webkit.launch_persistent_context(folder,service_workers='block')
                c.add_init_script(BASE_PAPER);page=c.new_page();page.goto(base);page.wait_for_function('dataReady===true')
                print('blob storage lasting',page.evaluate(RAW_BLOB))
                assert page.evaluate("""async()=>{const c=document.createElement('canvas');c.width=c.height=40;c.getContext('2d').fillRect(5,5,20,20);const f=new File([await new Promise(r=>c.toBlob(r))],'a.png',{type:'image/png'}),x=await neCompressImage(f,1200);return await AttDB.put('shot-check',x.blob)&&(await AttDB.get('shot-check'))?.size===x.blob.size}""")
                c.close()
finally:
    server.shutdown()
print('V7 notebook creation, four tabs with study row, workbook navigation and filters, paper/font persistence and learning data preservation passed.')
