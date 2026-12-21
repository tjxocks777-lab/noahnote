"""Appearance regression against full app, using only isolated browser storage."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os, shutil
root = Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox'])
        for width in [390,1280]:
            page=b.new_page(viewport={'width':width,'height':844},service_workers='block',reduced_motion='reduce')
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
            page.goto(base)
            page.wait_for_function('dataReady===true')
            if page.locator('#cover-screen').is_visible(): page.locator('#cover-screen').click()
            page.locator('#na-create').click()
            assert page.locator('[data-na-design]').count()==9
            page.locator('[data-na-design="7"]').click()
            assert page.locator('[data-na-color]').count()==24
            page.locator('#na-dialog [name=name]').fill('Study Note')
            page.locator('#na-dialog [name=subject]').fill('TEST')
            page.locator('#na-dialog [name=paper]').select_option('grid')
            page.locator('.na-submit').click()
            page.wait_for_function("currentSubject==='TEST'")
            assert page.locator('#app-shell').get_attribute('data-na-paper')=='grid'
            page.evaluate("data.questions.push({id:'fixture',type:'memo',part:'동사',question:'test',answer:'시험'});")
            snapshot=page.evaluate('JSON.stringify(data.questions)')
            for tab in ['note','memo','wrong','journal','review','scaninput','settings']:
                page.locator('[data-na-tab='+tab+']').click()
                assert page.locator('[data-na-tab='+tab+']').get_attribute('aria-selected')=='true'
            page.locator('#na-font').select_option('classic')
            page.locator('#na-paper').select_option('ruled')
            assert page.locator('#app-shell').get_attribute('data-na-interior')=='classic'
            assert page.locator('#app-shell').get_attribute('data-na-paper')=='ruled'
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            assert page.evaluate("JSON.parse(localStorage.getItem('noah-atelier-v7-appearance')).TEST.paper")=='ruled'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('#switch-subject-btn').click()
            assert page.locator('#subject-list .na-book').count()==1
            page.close()
        b.close()
finally:
    server.shutdown()
print('V7 notebook creation, seven tabs, paper/font persistence and learning data preservation passed.')
