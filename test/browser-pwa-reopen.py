"""Real Chromium service worker test; all writes and quotas are disposable fixtures."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import quiet_noah
import os, shutil, subprocess, time, json, urllib.request, secrets, re
root=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:8788'
# App explicitly enables service worker registration on HTTPS or localhost.
browser_base='http://localhost:8788'
fixture_key='isolated '+secrets.token_hex(24)
build=re.search(r'id="app-ver">([^<]+)<',(root/'index.html').read_text(encoding='utf8')).group(1)
server=subprocess.Popen(['node','test/beta-e2e-server.mjs'],cwd=root,env={**os.environ,'NOAH_FIXTURE_ADMIN_KEY':fixture_key})
def req(path,body=None,headers=None):
    r=urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json',**(headers or {})})
    with urllib.request.urlopen(r,timeout=10) as f:return json.load(f)
try:
    for _ in range(60):
        try: req('/api/health');break
        except Exception:time.sleep(.25)
    else:raise RuntimeError('isolated fixture failed to start')
    invite=req('/api/beta?op=create',{'label':'PWA isolated fixture','credits':30,'daily':2,'days':1},{'x-beta-admin-utf8':fixture_key.encode().hex()})
    token=invite['link'].split('#beta=')[1]
    entry=browser_base+'/start/#beta='+token
    auth={'x-beta-token':token}
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
        context=browser.new_context(viewport={'width':430,'height':800},service_workers='allow',has_touch=True,is_mobile=True,reduced_motion='reduce')
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(browser_base+'/') else r.abort())
        page=context.new_page()
        page.goto(entry)
        page.wait_for_function('dataReady===true')
        page.locator('#na-create').click()
        page.locator('[data-na-design="7"]').click()
        page.locator('#na-dialog [name=name]').fill('OfflineMath')
        page.locator('.na-submit').click()
        page.wait_for_function("currentSubject==='OfflineMath'")
        page.locator('[data-na-tab=scaninput]').click()
        page.locator('#ni-go-paste').click()
        page.locator('#bulk-text').fill('번호: 1\n문제: 2 + 2 = ?\n정답: 4\n해설: 두 수의 합')
        page.locator('#bulk-add-btn').click()
        page.wait_for_function("data.questions.some(q=>q.question.includes('2 + 2'))")
        # wait_for_function 은 async 함수의 약속을 기다리지 않고 바로 통과한다. 설치가 끝나기 전에 넘어가면 앱은 일부러 넘겨받지 않아 멈춘다 (v20261231-D)
        page.evaluate("Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise((_,no)=>setTimeout(()=>no(Error('서비스워커가 45초 안에 켜지지 않음')),45000))])")
        page.goto(browser_base+'/')
        page.wait_for_function("!!navigator.serviceWorker.controller",timeout=30000)
        def verify_local():
            page.wait_for_function('dataReady===true')
            assert page.locator('#app-ver').text_content()==build
            assert page.evaluate("Object.hasOwn(allSubjects,'OfflineMath') && allSubjects.OfflineMath.questions.length===1")
            assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==token
        verify_local()
        context.set_offline(True)
        page.reload(wait_until='domcontentloaded')
        verify_local()
        context.set_offline(False)
        page.goto(entry)
        verify_local()
        assert req('/api/beta?op=status',{},auth)['used']==0
        assert req('/__fixture_counters')['calls']==0
        context.close()
        browser.close()
    print('Real Chromium PWA: verified cached offline reopen, local notebook, invite token and online re-entry; no AI quota consumed.')
finally:
    server.terminate()
    server.wait(timeout=10)
