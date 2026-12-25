"""New tester from real invite creation through actual app UI and quota ledger.
The upstream AI alone is simulated. No production data or API calls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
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
            assert page.locator('#app-ver').text_content()=='20261225-INT182-HIGHLIGHTER-ROLL'
            if width==375:
                assert page.evaluate("navigator.serviceWorker.controller.scriptURL.endsWith('/__legacy-sw.js')")

            assert page.locator('#rescue').evaluate('(e)=>!e.open')
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')") == token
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
            assert page.locator('#rv-modes').evaluate("(e)=>getComputedStyle(e).display==='grid'")
            assert page.locator('#rv-modes .rv-mode').first.evaluate("(e)=>e.getBoundingClientRect().height>=100")
            page.locator('[data-na-tab=settings]').click()
            # The iPhone home-screen app has its own storage, so an invite opened in Safari is pasted here.
            page.locator('#beta-move-copy').wait_for();assert page.locator('#beta-join').is_hidden()
            page.locator('#beta-leave').click();assert page.locator('#beta-move').is_hidden()
            page.locator('#beta-join-link').fill(invite['link'][:-9]);page.locator('#beta-join-go').click()
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')") is None
            page.locator('#beta-join-link').fill('초대해요! '+invite['link']+' 여기로');page.locator('#beta-join-go').click()
            page.locator('#beta-status').get_by_text('0/30',exact=False).wait_for()
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==token and page.locator('#beta-join').is_hidden()
            page.locator('#beta-block .beta-admin summary').click()
            page.locator('#beta-admin-key').fill(fixture_key)
            page.locator('#beta-admin-list').click()
            page.locator('#beta-testers .beta-tester').filter(has_text='Isolated '+str(width)).wait_for()
            assert page.locator('#beta-block').evaluate('''e=>[...e.querySelectorAll('.beta-admin input:not([hidden])')].every(n=>{const r=n.getBoundingClientRect(), b=e.getBoundingClientRect();return r.height>=44&&r.left>=b.left&&r.right<=b.right+1})''')
            page.locator('#beta-name').fill('UI invite '+str(width))
            page.locator('#beta-credits').fill('10')
            page.locator('#beta-daily').fill('1')
            page.locator('#beta-days').fill('1')
            page.locator('#beta-create').click()
            page.locator('#beta-copy').wait_for()
            assert '#beta=' in page.locator('#beta-link').input_value()
            page.locator('#beta-testers .beta-tester').filter(has_text='UI invite '+str(width)).wait_for()
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==token
            assert req('/api/beta?op=status',{},auth)['used']==0
            page.locator('#beta-block .beta-admin summary').click()
            page.locator('#beta-feedback summary').click()
            page.locator('#beta-feedback-type').select_option('mobile')
            page.locator('#beta-feedback-text').fill('격리 테스트 의견')
            page.locator('#beta-feedback-consent').check()
            page.locator('#beta-feedback-send').click()
            page.locator('#beta-feedback-status').get_by_text('접수 완료',exact=False).wait_for()
            assert req('/api/beta?op=status',{},auth)['used']==0
            page.locator('#beta-feedback summary').click()
            page.locator('#beta-block .beta-admin summary').click()
            page.locator('#beta-feedback-list').click()
            page.locator('#beta-feedback-reports').get_by_text('격리 테스트 의견',exact=True).first.wait_for()
            page.locator('#beta-block .beta-admin summary').click()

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
        browser.close()
    print('End-to-end isolated UI passed: fresh invite, notebook, question, tutor, quota, saved answer, limit and reload.')
finally:
    server.terminate()
    server.wait(timeout=10)
