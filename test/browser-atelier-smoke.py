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
            page.evaluate("data.questions.push({id:'fixture',type:'memo',part:'동사',question:'test',answer:'시험'}, {id:'q1',type:'quiz',part:'RC5',question:'If you have any questions, please contact the customer support representative at the following address for more information.',choices:{A:'yes',B:'no'},answer:'A',wrongCount:2,explanation:'fixture explanation'}, {id:'q2',type:'quiz',part:'RC6',question:'Another question',answer:'B',wrongCount:0}, {id:'q3',type:'quiz',part:'RC5',question:'Second RC5 question',answer:'C',wrongCount:0});")
            snapshot=page.evaluate('JSON.stringify(data.questions)')
            for tab in ['note','memo','wrong','journal','review','scaninput','settings']:
                page.locator('[data-na-tab='+tab+']').click()
                assert page.locator('[data-na-tab='+tab+']').get_attribute('aria-selected')=='true'
            page.locator('[data-na-tab=wrong]').click()
            assert page.locator('.wa-book-card:visible').count()==2
            assert page.locator('.wa-unit:visible').count()==0
            page.locator('.wa-search').fill('RC5')
            assert page.locator('.wa-book-card:visible').count()==1
            page.locator('.wa-book-card:visible').click()
            assert page.locator('.wa-unit:visible').count()==1
            assert page.locator('.wa-page-title').inner_text()=='문제모음'
            assert page.locator('.wa-unit:visible .note-item:visible').count()==1
            assert 'following address' in page.locator('.wa-unit:visible .note-item:visible .wa-question-text').inner_text()
            assert page.locator('.wa-unit:visible .wa-choice:visible').count()==2
            assert page.locator('.wa-unit:visible .wa-answer:visible').count()==0
            page.locator('.wa-unit:visible .wa-reveal:visible').click()
            assert page.locator('.wa-unit:visible .wa-answer:visible').is_visible()
            assert page.locator('.wa-unit:visible .wa-edit:visible').is_visible()
            assert page.locator('.wa-unit:visible .wa-del:visible').is_visible()
            page.locator('.wa-unit:visible .wa-next').click()
            assert 'Second RC5 question' in page.locator('.wa-unit:visible .note-item:visible .wa-question-text').inner_text()
            assert page.locator('.wa-unit:visible .wa-counter').inner_text()=='2 / 2'
            page.locator('.wa-unit:visible .wa-prev').click()
            assert page.locator('.wa-unit:visible .wa-counter').inner_text()=='1 / 2'
            page.locator('.wa-unit:visible [data-wa-page="1"]').click()
            assert page.locator('.wa-unit:visible .wa-counter').inner_text()=='2 / 2'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('.wa-unit:visible .memo-group-sel-btn').click()
            assert page.locator('.wa-unit:visible .note-item:visible').count()==2
            page.locator('.wa-unit:visible .memo-sel-cb[data-id=q1]').check()
            assert page.locator('.wa-unit:visible .memo-sel-info').inner_text()=='1개 선택됨'
            page.locator('.wa-unit:visible .memo-sel-cancel').click()
            page.locator('.wa-back').click()
            page.locator('#wrong-f-wrong').click()
            assert page.locator('.wa-book-card:visible').count()==1
            page.locator('#wrong-f-all').click()
            assert page.locator('.wa-book-card:visible').count()==2
            assert page.evaluate('JSON.stringify(data.questions)')==snapshot
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('[data-na-tab=settings]').click()
            assert page.locator('#na-font').evaluate("(el)=>el.getBoundingClientRect().right<=el.parentElement.getBoundingClientRect().right+1")
            assert page.locator('#na-paper').evaluate("(el)=>el.getBoundingClientRect().width>90")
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
print('V7 notebook creation, seven tabs, workbook navigation and filters, paper/font persistence and learning data preservation passed.')
