"""Synthetic unit selection and memo hierarchy; no real notebooks or network."""
import os, shutil, re
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
src=(root/'index.html').read_text()
modal=src[src.index('<div id="fp-modal"'):src.index('<div id="ie-modal"')]
picker=src[src.index('function unitPublisher('):src.index('/* ---------- 단어시험')]
listeners=src[src.index("flEl('fp-cancel').addEventListener"):src.index('function renderJournal',src.index("flEl('fp-cancel').addEventListener"))]
memo=src[src.index('/* ---------- 요점 카드 · 순수 함수 ('):src.index('/* ---------- 요점 카드 · 순수 함수 끝')]+src[src.index('/* ---------- 노아와 대화하기 · 순수 함수 ('):src.index('/* ---------- 노아와 대화하기 · 순수 함수 끝')]+src[src.index('function buildMemoRowHtml(q'):src.index('function renderFavoritesList(){')]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox'])
    for width in [390,1280]:
        page=browser.new_page(viewport={'width':width,'height':800})
        page.route('**/*',lambda r:r.abort())
        page.set_content('<style>'+src[src.index('<style>')+7:src.index('</style>')]+'\n'+src[src.index('/* Dedicated unit reader:'):src.index('#rv-home .rv-date{margin:0 0 10px}') ]+'</style>'+modal+'<div id="panel-memo"><div id="memo-list"></div></div>')
        page.add_script_tag(content="""
        const flEl=id=>document.getElementById(id),$id=flEl;
        const escapeHtml=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),escapeAttr=escapeHtml;
        const naturalCompare=(a,b)=>a.localeCompare(b,'ko',{numeric:true});
        const data={questions:[{id:'1',type:'memo',part:'동사형식 1형식 단독자동사',question:'one',answer:'하나'},{id:'2',type:'memo',part:'동사형식 2형식 동사',question:'two',answer:'둘'},{id:'3',type:'memo',part:'형용사',question:'three',answer:'셋'},{id:'4',type:'memo',part:'명사',question:'four',answer:'넷'}],unitOrg:{'s:동사':'word','s:형용사':'word','s:명사':'word','s:보어':'word'}};
        const before=JSON.stringify(data),FL={paused:false},flOk=q=>q.type==='memo';
        const dataReady=true,currentSubject='A',loadFailed=false,storageBlocked=false,syncApplying=false,Rescue={lock:()=>false},Voyage={saved:()=>{},onSave:()=>{}};
        let failSave=false,commits=0;const livePersistState=()=>JSON.stringify({subjects:{A:data}}),persistCandidate=async(c,e,apply,valid)=>{if(failSave||!valid()||livePersistState()!==e)return false;apply();commits++;return true;},syncMarkDirty=()=>{},todayStr=()=> '2026-12-21';

        let off=new Set(),started=[],flashed=[];
        const flOffGet=()=>off,flOffSet=x=>off=x,flTopRefresh=()=>{},flCats=()=>{const m=new Map();for(const q of data.questions)m.set(q.part,(m.get(q.part)||0)+1);return [...m];};
        const flItems=()=>data.questions.filter(q=>!off.has(q.part)),miniPool=(m,items)=>items,miniReason=()=>'',wtOpen=list=>{started=list.map(q=>q.id);return true;},miniStart=(m,list)=>wtOpen(list);
        const showToast=()=>{},flSetPause=()=>{},flPanel=()=>{},flOpen=list=>{flashed=list.map(q=>q.id)},flStart=()=>{},flShuffle=()=>{};
        const sayVoice={read(){}},SAY_EAR='';const statusOf=q=>['new','학습중'],showConfirmModal=()=>{};
        """)
        page.add_script_tag(content=picker+'\n'+listeners+'\n'+memo)
        page.evaluate("fpOpen(false,'test')")
        assert page.locator('.fp-group').count()==3
        assert page.locator('.fp-group-rows:visible').count()==0
        page.click('#fp-none')
        verb=page.get_by_role('checkbox',name='동사 전체 선택',exact=True)
        verb.check()
        assert page.evaluate('FP.sel.size')==2
        assert '2개' in page.locator('#fp-go').inner_text()
        page.locator('[data-fp-expand="0"]').click()
        page.locator('[data-cat="동사형식 1형식 단독자동사"]').uncheck()
        assert verb.evaluate('(e)=>e.indeterminate')
        page.fill('#fp-search','단독자동사')
        assert page.locator('.fp-group').count()==1
        assert page.locator('[data-cat]').count()==1
        assert verb.evaluate('(e)=>e.indeterminate')
        verb.check()
        assert page.evaluate('FP.sel.size')==2
        page.fill('#fp-search','')
        page.click('#fp-view-mode')
        assert page.locator('.fp-group').count()==0
        assert page.locator('[data-cat]:checked').count()==2
        page.click('#fp-view-mode')
        page.click('#fp-go')
        assert page.evaluate("JSON.stringify(started)===JSON.stringify(['1','2'])")
        assert page.evaluate('JSON.stringify(data)===before')
        page.evaluate('renderMemoList()')
        assert page.locator('#memo-list .mn-folder').count()==3
        assert page.locator('.mn-index-tab').count()==5
        assert page.locator('.mn-index-tab').first.inner_text()=='즐겨찾기'
        assert page.locator('.mn-index-tab[aria-current="page"]').inner_text()=='전체 노트'
        assert page.locator('.mn-page').is_visible()
        page.locator('.mn-index-tab').filter(has_text='형용사').click()
        assert page.locator('.mn-index-tab[aria-current="page"]').inner_text()=='형용사'
        assert page.locator('.mn-book').count()==1
        page.locator('.mn-index-all').click()
        assert page.locator('.mn-folder').count()==3
        page.evaluate("document.documentElement.dataset.theme='dark'")
        assert page.locator('.mn-page').evaluate("(el)=>getComputedStyle(el).backgroundColor")=='rgb(28, 38, 58)'
        page.evaluate("delete document.documentElement.dataset.theme")
        assert page.locator('.mn-page').evaluate("(el)=>getComputedStyle(el).backgroundColor")=='rgb(255, 253, 247)'
        assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth")
        assert page.locator('#memo-list .memo-row').count()==0
        page.locator('#memo-list .mn-card').filter(has_text='동사').click()
        assert page.locator('#memo-list .mn-book').count()==2
        assert page.locator('#memo-list .memo-row').count()==0
        page.click('[data-mn-flash]')
        assert page.evaluate("JSON.stringify(flashed)===JSON.stringify(['1','2'])")
        page.locator('[data-mn-search-toggle]').click()
        page.fill('.mn-search','단독자동사')
        assert page.locator('.mn-book:visible').count()==1
        page.locator('.mn-book:visible').click()
        assert page.locator('.memo-row').count()==1
        assert page.locator('.mn-index-tab[aria-current="page"]').inner_text()=='동사'
        assert page.locator('.mn-word-grid').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==1
        assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth")
        assert page.locator('.memo-def').get_attribute('aria-hidden')=='false'
        page.click('[data-mn-cover=def]')
        assert page.locator('.memo-def').get_attribute('aria-hidden')=='true'
        page.locator('.memo-click-area').click()
        assert page.locator('.memo-def').get_attribute('aria-hidden')=='false'
        page.click('[data-mn-cover=term]')
        assert page.locator('.memo-term').get_attribute('aria-hidden')=='true'
        assert not page.locator('.memo-row').evaluate("(e)=>e.classList.contains('revealed')")
        page.locator('.memo-click-area').focus()
        page.keyboard.press('Enter')
        assert page.locator('.memo-row').evaluate("(e)=>e.classList.contains('revealed')")
        page.evaluate('renderMemoList()')
        assert page.locator('.memo-row').evaluate("(e)=>e.classList.contains('revealed')")
        page.locator('.mn-admin summary').click()
        page.locator('.memo-group-sel-btn').click()
        assert page.locator('.memo-sel-all').is_visible()
        page.locator('.memo-sel-all').click()
        assert page.evaluate('memoSel.size')==1
        page.locator('.memo-sel-cancel').click()
        page.click('.mn-back')
        assert page.locator('.mn-book').count()==2
        page.click('.mn-back')
        assert page.locator('.mn-folder').count()==3
        assert page.evaluate('JSON.stringify(data)===before')
        page.evaluate("""data.questions.push({id:'h1',type:'memo',part:'해커스단어 Day 01',question:'bank',answer:'은행'},{id:'h2',type:'memo',part:'Hackers Vocabulary DAY 1',question:'rate',answer:'비율'},{id:'h3',type:'memo',part:'단어장 Day 1',question:'cost',answer:'비용'},{id:'h4',type:'memo',part:'해커스단어 Day 2',question:'room',answer:'방'},{id:'b1',type:'memo',part:'주격 보어',question:'kind',answer:'친절한'});window.updated=JSON.stringify(data);fpOpen(false,'test')""")
        page.click('#fp-none')
        page.fill('#fp-search','단어장')
        assert page.locator('.fp-group').count()==1
        assert '해커스' not in page.locator('#fp-list').inner_text()
        assert 'Hackers' not in page.locator('#fp-list').inner_text()
        assert page.locator('.fp-group-rows .fp-row').count()==2
        merged=page.locator('[data-fp-alias]')
        merged.check()
        assert page.evaluate('FP.sel.size')==3
        assert '3개' in page.locator('#fp-go').inner_text()
        assert page.get_by_role('checkbox',name='단어장 전체 선택',exact=True).evaluate('(e)=>e.indeterminate')
        page.click('#fp-go')
        assert page.evaluate("JSON.stringify(started)===JSON.stringify(['h1','h2','h3'])")
        assert page.evaluate('JSON.stringify(data)===updated')
        page.evaluate('renderMemoList()')
        page.locator('.mn-folder').filter(has_text='단어장').click()
        assert page.locator('.mn-book').count()==2
        assert '해커스' not in page.locator('#memo-list').inner_text()
        page.locator('.mn-book').filter(has_text=re.compile(r"day\s*0?1\b",re.I)).click()
        assert page.locator('.memo-row').count()==3
        page.click('[data-mn-cover=""]')
        assert page.locator('.memo-row.revealed').count()==0
        assert page.locator('.memo-def[aria-hidden=false]').count()==3
        assert page.locator('.mn-leaf-nav').count()==0
        page.click('[data-mn-test]')
        assert page.evaluate("JSON.stringify(started.slice().sort())===JSON.stringify(['h1','h2','h3'])")
        assert page.evaluate('JSON.stringify(data)===updated')
        assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth")
        page.click('.mn-back')
        page.click('.mn-back')
        assert page.locator('.mn-folder').filter(has_text='보어').count()==1
        page.locator('[data-unit-manage]').click()
        page.fill('#um-new','직접 만든 단어장')
        page.click('#um-create')
        page.wait_for_function("commits===1")
        assert page.locator('#um-target').input_value()=='직접 만든 단어장'
        page.locator('[data-um-cat="형용사"]').check()
        page.locator('[data-um-cat="주격 보어"]').check()
        page.fill('#um-label','문법 통합')
        page.click('#um-merge')
        page.wait_for_function("commits===2")
        assert page.evaluate("data.unitOrg['u:형용사'].label==='문법 통합'&&data.unitOrg['u:주격 보어'].folder==='직접 만든 단어장'")
        assert page.evaluate("JSON.stringify(data.questions)===JSON.stringify(JSON.parse(updated).questions)")
        page.locator('[data-um-cat="형용사"]').check()
        page.select_option('#um-target','동사')
        page.evaluate('failSave=true')
        page.click('#um-move')
        assert '저장하지 못했어요' in page.locator('#um-status').inner_text()
        assert page.evaluate("data.unitOrg['u:형용사'].folder==='직접 만든 단어장'")
        page.evaluate('failSave=false')
        page.click('#um-reset')
        page.wait_for_function("commits===3")
        assert page.evaluate("!data.unitOrg['u:형용사']")
        page.evaluate("data.questions.push({id:'dup',type:'memo',question:'RATE',answer:'요금',part:'기타'});unitManagerRender()")
        assert '중복 단어 1종' in page.locator('#um-duplicates').inner_text()
        with page.expect_download() as download:
            page.click('#um-csv')
        assert download.value.suggested_filename.endswith('.csv')
        assert page.evaluate("data.questions.some(q=>q.id==='dup')")
        # 보여 줄 곳을 요점으로 바꾸면 암기와 단어시험에서 빠지고, 항목은 그대로다
        kept=page.evaluate('JSON.stringify(data.questions)')
        page.select_option('#um-target','명사')
        assert page.locator('#um-word').get_attribute('aria-pressed')=='true'
        page.click('#um-rule')
        page.wait_for_function("commits===4&&!UM.busy")
        assert page.locator('#um-rule').get_attribute('aria-pressed')=='true'
        assert page.evaluate("data.unitOrg['s:명사']==='rule'")
        assert page.evaluate('JSON.stringify(data.questions)')==kept
        page.click('#um-close')
        assert page.locator('.mn-folder strong').filter(has_text=re.compile('^명사$')).count()==0
        assert page.locator('[data-mn-rules]').inner_text().startswith('문법 1개는 요점에 있어요')
        page.locator('[data-mn-search-toggle]').click()
        page.fill('.mn-search','명사')
        assert '요점 탭에 있어요' in page.locator('.mn-no-results').inner_text()
        page.evaluate("fpOpen(false,'test')")
        assert page.locator('[aria-label="명사 전체 선택"]').count()==0
        page.click('#fp-cancel')
        assert not page.locator('#unit-manager').is_visible()
        page.evaluate("data.questions.push(...Array.from({length:70},(_,i)=>({id:'leaf'+i,type:'memo',question:'leaf '+String(i).padStart(2,'0'),answer:'answer '+i,part:'독립단원'})));window.leafSnapshot=JSON.stringify(data.questions);mnNavigate(null)")
        page.evaluate("mnNavigate(unitGroups([['독립단원',70]],unitOrgRead(data.unitOrg))[0].name)")
        page.locator('.mn-book').filter(has_text='독립단원').click()
        assert page.locator('.mn-reader').count()==1
        assert page.locator('.memo-row:visible').count()==30
        assert page.locator('[data-mn-page-total]').inner_text()=='/ 3'
        page.locator('[data-mn-next]').click()
        assert page.locator('.memo-row:visible').count()==30
        assert page.locator('[data-mn-page]').input_value()=='2'
        page.locator('[data-mn-page]').fill('3')
        page.locator('[data-mn-jump]').click()
        assert page.evaluate('MN.page===2')
        assert page.locator('.memo-row:visible').count()==10, page.evaluate("({page:MN.page,rows:[...document.querySelectorAll('.memo-row')].map(e=>[e.dataset.id,e.hidden,getComputedStyle(e).display]),select:document.querySelector('[data-mn-page]').value})")
        assert page.locator('[data-mn-next]').is_disabled()
        page.locator('[data-mn-test]').click()
        assert page.evaluate("started.length===70")
        assert page.evaluate("JSON.stringify(data.questions)===leafSnapshot")
        page.locator('.mn-back').click()
        assert page.locator('.mn-book').filter(has_text='독립단원').is_visible()
        page.close()
    browser.close()
print('Category selection, partial state, search, original view, selected test input and memo hierarchy passed at 390px and 1280px.')
