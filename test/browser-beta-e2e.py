"""New tester from real invite creation through actual app UI and quota ledger.
The upstream AI alone is simulated. No production data or API calls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import quiet_noah
import os, shutil, subprocess, time, json, urllib.request, secrets
root=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:8788'
fixture_key='격리 테스트 '+secrets.token_hex(24)
server=subprocess.Popen(['node','test/beta-e2e-server.mjs'],cwd=root,env={**os.environ,'NOAH_FIXTURE_ADMIN_KEY':fixture_key})
def req(path,body=None,headers=None):
    r=urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json',**(headers or {})})
    with urllib.request.urlopen(r,timeout=10) as f:return json.load(f)
try:
    for _ in range(60):
        try: req('/api/health');break
        except Exception: time.sleep(.25)
    else: raise RuntimeError('isolated fixture failed to start')
    with sync_playwright() as p:
        engine=os.environ.get('NOAH_BROWSER_ENGINE','chromium')
        assert engine in ('chromium','webkit')
        browser=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
        for width in ((390,820) if engine=='webkit' else (375,430,768,1280)):
            invite=req('/api/beta?op=create',{'label':'Isolated '+str(width),'credits':30,'daily':2,'days':1},{'x-beta-admin-utf8':fixture_key.encode().hex()})
            token=invite['link'].split('#beta=')[1]
            auth={'x-beta-token':token}
            assert req('/api/beta?op=status',{},auth)['used']==0
            page=browser.new_page(viewport={'width':width,'height':800},service_workers='allow' if width==375 else 'block',reduced_motion='reduce',has_touch=width<1000,is_mobile=width<500)
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
            assert '/start/#beta=' in invite['link']
            if width==375:
                page.goto(base+'/__legacy-entry')
                page.wait_for_function("!!navigator.serviceWorker.controller")
                assert page.evaluate("navigator.serviceWorker.controller.scriptURL.endsWith('/__legacy-sw.js')")
            page.goto(invite['link'])
            page.wait_for_function('dataReady===true')
            page.locator('#na-create').wait_for()
            assert page.locator('#app-ver').text_content()=='20270102-INT296-IOS-WIDGET'
            if width==375:
                assert page.evaluate("navigator.serviceWorker.controller.scriptURL.endsWith('/__legacy-sw.js')")

            assert page.locator('#rescue').evaluate('(e)=>!e.open')
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')") == token
            if page.locator('#nn-door').is_visible():page.locator('#nd-later').click()
            page.locator('#na-create').click()
            page.locator('[data-na-design="7"]').click()
            page.locator('#na-dialog [name=name]').fill('Math')
            page.locator('.na-submit').click()
            page.wait_for_function("currentSubject==='Math'")
            page.locator('[data-na-tab=scaninput]').click()
            page.wait_for_timeout(700) # specifically observe delayed first-visit tutorial
            assert page.locator('#tut').count()==0, 'invite must not be blocked by tutorial'
            page.locator('#ni-go-paste').click()
            page.locator('#bulk-text').fill('번호: 1\n문제: 2 + 2 = ?\n정답: 4\n해설: 두 수의 합')
            page.locator('#bulk-add-btn').click()
            page.wait_for_function("data.questions.some(q=>q.question.includes('2 + 2'))")
            # Real file import below and beyond the former typical mobile file sizes.
            # Only duplicate records are included so the original tester assertions remain exact.
            import tempfile
            with tempfile.TemporaryDirectory() as temp:
                path=Path(temp)/'bulk-large.txt'
                block='번호: 1\n문제: 2 + 2 = ?\n정답: 4\n해설: 두 수의 합\n---\n'.encode('utf-8')
                with open(path,'wb') as out:
                    out.write(block)
                    pad=b' '*(256*1024-5)+b'\n---\n'
                    for _ in range(132):out.write(pad)
                    out.write(block)
                page.locator('#scan-file').set_input_files(str(path))
                page.wait_for_function("document.querySelector('#bulk-result').textContent.includes('가져오기 완료') && !document.querySelector('#bulk-add-btn').disabled",timeout=90000)
                assert '중복 2개' in page.locator('#bulk-result').text_content()
                assert '중복 2' in page.locator('#ni-pasted').inner_text()
                assert page.evaluate("data.questions.length===1 && document.querySelector('#bulk-text').value===''")
            page.locator('[data-na-tab=study]').click()
            page.locator('[data-na-tab=review]').click()
            assert page.locator('#s-ways>div').evaluate("(e)=>getComputedStyle(e).display==='grid'")
            assert page.locator('#s-ways [data-way]').first.evaluate("(e)=>e.getBoundingClientRect().height>=100")
            page.locator('#s-gear').click();page.locator('#s-ai').click()
            # The iPhone home-screen app has its own storage, so an invite opened in Safari is pasted here.
            page.locator('#beta-move-copy').wait_for();assert page.locator('#beta-join').is_hidden()
            page.locator('#beta-leave').click();assert page.locator('#beta-move').is_hidden()
            page.locator('#beta-join-link').fill(invite['link'][:-9]);page.locator('#beta-join-go').click()
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')") is None
            page.locator('#beta-join-link').fill('초대해요! '+invite['link']+' 여기로');page.locator('#beta-join-go').click()
            page.locator('#beta-status').get_by_text('0/30',exact=False).wait_for()
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==token and page.locator('#beta-join').is_hidden()
            page.locator('#beta-block .beta-admin>summary').click()
            page.locator('#beta-admin-key').fill(fixture_key)
            page.locator('#beta-admin-list').click()
            page.locator('#beta-testers .beta-tester').filter(has_text='Isolated '+str(width)).wait_for()
            assert page.locator('#beta-block').evaluate('''e=>[...e.querySelectorAll('.beta-admin input:not([hidden])')].every(n=>{const r=n.getBoundingClientRect(), b=e.getBoundingClientRect();return r.height>=44&&r.left>=b.left&&r.right<=b.right+1})''')
            page.locator('#beta-name').fill('UI invite '+str(width))
            page.locator('.beta-more summary').click()
            page.locator('#beta-credits').fill('10')
            page.locator('#beta-daily').fill('1')
            page.locator('#beta-days').fill('1')
            page.locator('#beta-create').click()
            page.locator('#beta-copy').wait_for()
            assert '#beta=' in page.locator('#beta-link').input_value()
            page.locator('#beta-testers .beta-tester').filter(has_text='UI invite '+str(width)).wait_for()
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==token
            assert req('/api/beta?op=status',{},auth)['used']==0
            page.locator('#beta-block .beta-admin>summary').click()
            page.locator('#beta-feedback summary').click()
            page.locator('#beta-feedback-type').select_option('mobile')
            page.locator('#beta-feedback-text').fill('격리 테스트 의견')
            page.locator('#beta-feedback-consent').check()
            page.locator('#beta-feedback-send').click()
            page.locator('#beta-feedback-status').get_by_text('접수 완료',exact=False).wait_for()
            assert req('/api/beta?op=status',{},auth)['used']==0
            page.locator('#beta-feedback summary').click()
            page.locator('#beta-block .beta-admin>summary').click()
            page.locator('#beta-feedback-list').click()
            page.locator('#beta-feedback-reports').get_by_text('격리 테스트 의견',exact=True).first.wait_for()
            page.locator('#beta-block .beta-admin>summary').click()

            page.locator('.nn-section').filter(has_text='백업과 동기화').click()
            if not page.locator('#nn-tools-settings').is_visible(): page.locator('#sync-block > h3').click()
            page.locator('#nn-tools-settings').click()
            page.locator('[data-nn-tool=teacher]').click()
            page.locator('#f-tutor-filter').select_option('all')
            page.locator('[data-tq]').first.click()
            before=req('/__fixture_counters')['calls']
            page.locator('#f-explain').click()
            page.get_by_text('격리 검증 AI: 2 + 2 = 4',exact=True).wait_for(timeout=20000)
            status=req('/api/beta?op=status',{},auth)
            assert status['today']==1 and status['used']>0
            assert req('/__fixture_counters')['calls']==before+1
            page.locator('#f-keep').click()
            page.get_by_text('요점에 저장됨',exact=True).wait_for()
            page.locator('#f-follow').fill('다시 설명해 줘')
            page.locator('#f-ask').click()
            page.wait_for_function("document.querySelectorAll('#f-dialog section').length===2")
            assert req('/api/beta?op=status',{},auth)['today']==2
            page.locator('#f-follow').fill('한 번 더')
            page.locator('#f-ask').click()
            page.wait_for_function("!document.getElementById('f-explain').disabled")
            assert '개인 AI 이용 한도' in page.locator('#f-error').inner_text()
            assert req('/__fixture_counters')['calls']==before+2
            assert req('/api/beta?op=status',{},auth)['today']==2
            page.reload()
            page.wait_for_function('dataReady===true')
            page.locator('#subject-list .subject-row').wait_for()
            assert page.evaluate("Object.hasOwn(allSubjects,'Math') && allSubjects.Math.questions.length===1 && allSubjects.Math.notes.length===1")
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==token
            assert page.evaluate("!localStorage.getItem('nn-vault-id') && !localStorage.getItem('noah-note-scan-code')")
            page.close()
        # First five minutes of an invited tester, by the browser the link was opened in (v20261226-A).
        phone='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
        safari=phone+'Version/26.1 Mobile/15E148 Safari/604.1'
        saved="localStorage.getItem('noah-note-beta-access-v1')"
        invite=req('/api/beta?op=create',{'label':'First five minutes','credits':30,'daily':2,'days':1},{'x-beta-admin-utf8':fixture_key.encode().hex()})
        token=invite['link'].split('#beta=')[1]
        def opened(agent,url,app=False,cookies=()):
            context=browser.new_context(viewport={'width':390,'height':760},user_agent=agent,service_workers='block',reduced_motion='reduce',has_touch=True,is_mobile=True)
            context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
            if app:context.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")
            if cookies:context.add_cookies(list(cookies))
            page=context.new_page();page.goto(url);page.wait_for_function('dataReady===true')
            return context,page
        # Instagram's own browser: the invite must stay in the address so that Safari receives it.
        context,page=opened(phone+'Mobile/22H20 Instagram 400.0.0 (iPhone16,1; iOS 18_7; ko_KR)',invite['link'])
        assert '사파리에서' in page.locator('#nd-title').inner_text() and page.url.endswith('#beta='+token)
        context.close()
        context,page=opened(safari,invite['link'])
        assert '홈 화면에 넣고' in page.locator('#nd-title').inner_text() and '#' not in page.url
        assert page.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json()).then(m=>m.start_url)")=='/#beta='+token
        jar=[{k:c[k] for k in ('name','value','domain','path')} for c in context.cookies()]
        assert [c['value'] for c in jar]==[token]
        page.locator('#nd-later').click();page.locator('#na-create').wait_for();page.reload();page.wait_for_function('dataReady===true')
        assert page.locator('#nn-door').is_hidden()
        context.close()
        # The home screen app has separate storage. Either route alone connects it, once; leaving stays left.
        for start,cookies in ((base+'/',jar),(base+'/#beta='+token,())):
            context,page=opened(safari,start,True,cookies)
            assert page.evaluate(saved)==token and not context.cookies() and '#' not in page.url
            page.evaluate("document.getElementById('beta-leave').onclick()")
            page.goto('about:blank');page.goto(start);page.wait_for_function('dataReady===true')
            assert page.evaluate(saved) is None
            context.close()
        context,page=opened(safari,base+'/',True)
        page.locator('#cover-screen').click();page.locator('#na-invite-go').click()
        page.locator('#na-invite-link').fill(invite['link'][:-9]);page.locator('#na-invite-ok').click()
        assert page.evaluate(saved) is None
        page.locator('#na-invite-link').fill('초대해요! '+invite['link']);page.locator('#na-invite-ok').click()
        assert page.evaluate(saved)==token and page.locator('#na-invite').is_hidden()
        context.close()
        # One ID carries the notebooks and the AI pass to a second, empty device (v20261229-C).
        home=base.replace('127.0.0.1','localhost')
        def device():
            context=browser.new_context(viewport={'width':390,'height':760},service_workers='block',reduced_motion='reduce')
            context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(home) else r.abort())
            page=context.new_page();page.goto(home+'/');page.wait_for_function('dataReady===true')
            if page.locator('#cover-screen').is_visible():page.locator('#cover-screen').click()
            return context,page
        invite=req('/api/beta?op=create',{'label':'ID tester','credits':30,'daily':2,'days':1},{'x-beta-admin-utf8':fixture_key.encode().hex()})
        token=invite['link'].split('#beta=')[1]
        one,page=device()
        page.locator('#na-id button').click();page.locator('#f-id-swap').click()
        page.locator('#f-id-name').fill('노아 Tester');page.locator('#f-id-pass').fill('secret-pass-1');page.locator('#f-id-go').click()
        page.locator('#f-id-msg').get_by_text('띄어쓰기',exact=False).wait_for()
        page.locator('#f-id-name').fill('노아Tester');page.locator('#f-id-code').fill('2222-2222');page.locator('#f-id-go').click()
        page.locator('#f-id-msg').get_by_text('없는 코드',exact=False).wait_for()
        page.locator('#f-id-code').fill(invite['code'].lower());page.locator('#f-id-go').click()
        page.wait_for_function("window.NoahId.name()==='노아tester'",timeout=20000)
        assert page.evaluate(saved)==token and page.locator('#na-id').is_hidden()
        page.evaluate("""async()=>{allSubjects.Bio={notes:[],drafts:[],settings:{wrongDays:1,correctDays:3,dailyLimit:15,masteredLimit:5},questions:[{id:'q1',question:'세포의 발전소는?',choices:null,answer:'미토콘드리아',part:'세포',history:[]}]};currentSubject='Bio';data=allSubjects.Bio;await saveData();await syncRun(true);}""")
        page.wait_for_function("!!localStorage.getItem('noah-note-sync-base')",timeout=20000)
        two,other=device()
        other.locator('#na-id button').click()
        other.locator('#f-id-name').fill('노아TESTER');other.locator('#f-id-pass').fill('wrong-pass-1');other.locator('#f-id-go').click()
        other.locator('#f-id-msg').get_by_text('달라요',exact=False).wait_for(timeout=20000)
        other.locator('#f-id-pass').fill('secret-pass-1');other.locator('#f-id-go').click()
        other.wait_for_function("allSubjects.Bio?.questions?.length===1",timeout=20000)
        assert other.evaluate(saved)==token
        other.locator('#subject-list .subject-row').wait_for()
        # Logging out keeps the notebooks on the device, only the links are cut.
        other.evaluate("window.NoahId.open()");other.locator('#f-id-out').click();other.locator('#confirm-modal-yes').click()
        assert other.evaluate("window.NoahId.name()===''&&!localStorage.getItem('noah-note-sync-pass')&&!!allSubjects.Bio") and other.evaluate(saved) is None
        # A forgotten password: the admin checks who asks and hands out a one-time code; notebooks and the pass come back (v20261230-D).
        admin=req('/api/beta?op=id-list',{},{'x-beta-admin-utf8':fixture_key.encode().hex()})['ids'][0]
        assert admin['name']=='노아tester' and admin['label']=='ID tester' and admin['ready']
        page.evaluate("window.NoahId.open()");page.locator('.id-own summary').click();page.locator('#f-id-own').click()
        own=page.locator('#f-id-own-out b').inner_text(timeout=20000);page.locator('#v-back').click()
        code=req('/api/beta?op=id-code',{'name':'노아tester'},{'x-beta-admin-utf8':fixture_key.encode().hex()})['code']
        def forgot(use,password):
            ctx,lost=device()
            lost.locator('#na-id button').click();lost.locator('#f-id-name').fill('노아tester');lost.locator('#f-id-lost').click()
            assert lost.locator('#f-id-name').input_value()=='노아tester'
            lost.locator('#f-id-code').fill('2222-2222');lost.locator('#f-id-pass').fill(password);lost.locator('#f-id-go').click()
            lost.locator('#f-id-msg').get_by_text('달라요',exact=False).wait_for(timeout=20000)
            lost.locator('#f-id-code').fill(use);lost.locator('#f-id-go').click()
            lost.wait_for_function("allSubjects.Bio?.questions?.length===1",timeout=20000)
            assert lost.evaluate(saved)==token
            ctx.close()
        forgot(code.lower(),'secret-pass-2')
        # The reset also retires the older recovery code, and the old password no longer works.
        assert page.evaluate("async c=>(await fetch('/api/account?op=find',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'노아tester',code:c})})).status",own)==403
        page.evaluate("window.NoahId.open()");page.locator('#f-id-out').click();page.locator('#confirm-modal-yes').click()
        page.locator('#na-id button').click();page.locator('#f-id-name').fill('노아tester');page.locator('#f-id-pass').fill('secret-pass-1');page.locator('#f-id-go').click()
        page.locator('#f-id-msg').get_by_text('달라요',exact=False).wait_for(timeout=20000)
        page.locator('#f-id-pass').fill('secret-pass-2');page.locator('#f-id-go').click()
        page.locator('#f-id-join').or_(page.locator('#f-id-msg:empty')).first.wait_for(state='attached',timeout=20000)
        page.wait_for_function("window.NoahId.name()!==''||!!document.getElementById('f-id-join')",timeout=20000)
        if page.locator('#f-id-join').count():page.locator('#f-id-join').click()
        page.wait_for_function("window.NoahId.name()!==''",timeout=20000);page.wait_for_function("!syncBusy")
        # Deleting the ID wipes the server copy; the notebooks on the device stay.
        page.evaluate("window.NoahId.open()");page.locator('#f-id-drop').click();page.locator('#confirm-modal-yes').click()
        page.wait_for_function("window.NoahId.name()===''",timeout=20000)
        assert page.evaluate("!!allSubjects.Bio&&!localStorage.getItem('noah-note-sync-pass')")
        other.locator('#na-id button').click();other.locator('#f-id-name').fill('노아tester');other.locator('#f-id-pass').fill('secret-pass-1');other.locator('#f-id-go').click()
        other.locator('#f-id-msg').get_by_text('달라요',exact=False).wait_for(timeout=20000)
        one.close();two.close()
        browser.close()
    print('End-to-end isolated UI passed: fresh invite, notebook, question, tutor, quota, saved answer, limit and reload.')
finally:
    server.terminate()
    server.wait(timeout=10)
