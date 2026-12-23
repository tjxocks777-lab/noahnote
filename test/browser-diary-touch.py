"""INT130 isolated mobile audit. Not a physical iPhone test."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os, shutil
ROOT=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
def saved(page):
    page.wait_for_function("document.querySelector('#sd-status')?.textContent==='저장했어요'",timeout=30000)
def drag(page, source, minute, engine):
    source.evaluate("el=>el.scrollIntoView({block:'center',inline:'center'})")
    page.wait_for_timeout(160)
    r=source.bounding_box();t=page.locator('[data-rt-track]').bounding_box()
    sx=r['x']+r['width']/2;sy=r['y']+r['height']/2
    ex=t['x']+t['width']/2;ey=t['y']+t['height']*minute/1440
    assert 0<sy<page.viewport_size['height'] and 0<ey<page.viewport_size['height'],(r,t,ey)
    if engine=='chromium':
        cdp=page.context.new_cdp_session(page)
        def send(kind,x=None,y=None):
            cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if x is None else [{'x':x,'y':y,'id':1}]})
        send('touchStart',sx,sy)
        for i in range(1,15):
            send('touchMove',sx+(ex-sx)*i/14,sy+(ey-sy)*i/14)
            page.wait_for_timeout(18)
        send('touchEnd')
        cdp.detach()
    else:
        # WebKit Playwright exposes native tap, not native touch-move. Explicit synthetic
        # pointer path validates handlers, not the OS-level Safari gesture recognizer.
        source.evaluate("""(el,p)=>{const {sx,sy,ex,ey}=p;
        const send=(type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:91,isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:y}));
        send('pointerdown',sx,sy);for(let i=1;i<=14;i++)send('pointermove',sx+(ex-sx)*i/14,sy+(ey-sy)*i/14);send('pointerup',ex,ey);}""",dict(sx=sx,sy=sy,ex=ex,ey=ey))
    saved(page)
    assert page.locator('.sd-rt-ghost').count()==0
try:
    with sync_playwright() as p:
        engine=os.environ.get('NOAH_BROWSER_ENGINE','chromium')
        browser=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox'])
        for model,standalone in [('iPhone 13',False),('iPhone SE',True)]:
            profile=p.devices[model].copy();profile.pop('default_browser_type',None)
            page=browser.new_page(**profile,service_workers='block',reduced_motion='reduce')
            page.add_init_script(f"Object.defineProperty(navigator,'standalone',{{get:()=>{str(standalone).lower()}}})")
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(base)
            page.wait_for_function('dataReady===true')
            assert page.locator('#app-ver').text_content()=='20261223-INT130-DIARY-TOOLS'
            if page.locator('#cover-screen').is_visible():page.locator('#cover-screen').tap()
            page.locator('#na-create').tap()
            page.locator('[data-na-design="7"]').tap()
            page.locator('#na-dialog [name=name]').fill('Touch test')
            page.locator('#na-dialog [name=subject]').fill('TOUCH')
            page.locator('.na-submit').tap()
            page.wait_for_function("currentSubject==='TOUCH'")
            page.locator('[data-na-tab=journal]').tap()
            diary=page.locator('#study-diary')
            assert diary.locator('.sd-nav button').all_inner_texts()==['월간','주간','일간']
            for mode in ('month','week','day'):
                diary.locator('[data-sd=mode][data-id='+mode+']').tap()
                tools=diary.locator('.sd-icon-tools button')
                assert tools.count()==2
                for b in tools.all():
                    r=b.bounding_box();assert r['width']>=44 and r['height']>=44,r
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                tool=diary.locator('.sd-icon-tools [data-sd=layout]')
                tool.tap()
                assert tool.get_attribute('aria-expanded')=='true'
                assert diary.locator('.sd-customizer .sd-layouts').is_visible()
                assert diary.locator('.sd-customizer .sd-custom').is_visible()
                diary.locator('[data-sd=layout-select][data-id=A]').tap()
                assert diary.locator('.sd-customizer').count()==0
                wizard=diary.locator('.sd-icon-tools [data-sd=wizard]')
                wizard.tap()
                assert wizard.get_attribute('aria-expanded')=='true'
                assert diary.locator('.sd-wizard').is_visible()
                wizard.tap()
                assert diary.locator('.sd-wizard').count()==0
            diary.locator('[data-sd=routine-new]').tap()
            f=diary.locator('form[data-form=routine]')
            f.locator('[name=title]').fill('운동')
            f.locator('[name=time]').fill('01:30')
            f.locator('[name=duration]').fill('60')
            f.locator('[name=repeat]').select_option('none')
            f.locator('button[type=submit]').tap()
            saved(page)
            src=diary.locator('[data-rt-drag=template]').filter(has_text='운동')
            assert src.evaluate("el=>getComputedStyle(el).touchAction")=='none'
            drag(page,src,90,engine)
            assert page.evaluate("data.studyDiary['day:'+todayStr()].events.some(e=>e.title==='운동'&&e.time==='01:30')")
            event=diary.locator('[data-rt-drag=event]').filter(has_text='운동')
            drag(page,event,180,engine)
            assert page.evaluate("data.studyDiary['day:'+todayStr()].events.some(e=>e.title==='운동'&&e.time==='03:00')")
            diary.locator('.sd-rt-placed button').filter(has_text='운동').tap()
            f=diary.locator('form[data-form=routine-instance]')
            f.locator('[name=locked]').check()
            f.locator('button[type=submit]').tap()
            saved(page)
            assert diary.locator('[data-rt-drag=event]').filter(has_text='운동').count()==0
            assert page.evaluate("data.studyDiary['day:'+todayStr()].events.some(e=>e.title==='운동'&&e.time==='03:00'&&e.locked)")
            assert page.evaluate("JSON.parse(localStorage.getItem('noah-note-srs-data')).subjects.TOUCH.studyDiary['day:'+todayStr()].events.some(e=>e.title==='운동'&&e.time==='03:00'&&e.locked)")
            assert not errors,errors
            print(f'PASS {engine} {model} standalone={standalone}: native icon tap, template placement, drag move, lock, persistent storage; drag input='+('CDP touch' if engine=='chromium' else 'synthetic PointerEvent'))
            page.close()
        browser.close()
finally:server.shutdown()
