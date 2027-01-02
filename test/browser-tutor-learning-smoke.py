"""Exercise actual tutor UI source with synthetic records and no network."""
import os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
import quiet_noah
root=Path(__file__).resolve().parents[1]
src=(root/"index.html").read_text()
code=src[src.index(" function teacher(q,back){"):src.index(" function reviewTools(")]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium") or shutil.which("google-chrome"),args=["--no-sandbox"])
    for width in [390,1280]:
        page=browser.new_page(viewport={"width":width,"height":800})
        page.route("**/*",lambda r:r.abort())
        page.set_content('<main id="v-body"></main>')
        for f in ['noah-pro-core.js','noah-tutor-evidence.js','noah-learning-records.js']:
            page.add_script_tag(path=str(root/f))
        page.add_script_tag(content="""
          window.body=document.getElementById('v-body');window.el=id=>document.getElementById(id);
          window.data={history:{'2026-12-21':{RC5:{done:5,correct:2}},'2026-12-14':{RC5:{done:2,correct:1}}},questions:[{id:'a',part:'RC5',question:'Repeated <sample>',choices:{A:'yes',B:'no'},answer:'A',recall:[['2026-12-20',0,0,0,'B'],['2026-12-21',0,0,0,'B']]},{id:'b',part:'RC6',question:'Other confidential question',answer:'x',recall:[]}],notes:[]};
          window.currentSubject='A';window.todayStr=()=> '2026-12-21';
          window.esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
          window.modal=(title,html)=>body.innerHTML=html;window.btn=(id,label)=>'<button id="'+id+'">'+label+'</button>';
          window.causes=()=>[];window.wyLabel=x=>x;window.expText=q=>q.explanation||'';window.coach=()=>{};window.showToast=()=>{};window.scanErrText=e=>e.message;
          window.NoahPro={profile:()=>({level:1})};window.saved=[];window.opened=0;
          window.NoahStudio={memorySummary:async()=>({total:3,current:2,archived:1}),memoryRead:async()=>[{student:'prior',explanation:'prior response',question:''}],memorySave:async(...args)=>{if(!args[4]())return false;saved.push(args[2]);return true;},memory:()=>opened++};
          window.pending=[];window.aiJson=prompt=>new Promise(resolve=>pending.push({prompt,resolve}));
          window.loadFailed=false;window.storageBlocked=false;window.Rescue={lock:()=>false};window.uid=()=> 'note-id';window.today=()=>todayStr();
          window.sharedCommitNote=async(owner,book,note,guard)=>{if(!guard())return false;owner.notes.push(note);return true;};window.renderNotesListView=()=>{};
          window.before=JSON.stringify(data);
        """)
        page.add_script_tag(content=code)
        page.evaluate("teacherList()")
        page.locator("#f-tutor-record").get_by_text("7회 풀이",exact=False).wait_for()
        page.select_option("#f-tutor-period","7")
        page.locator("#f-tutor-record").get_by_text("5회 풀이",exact=False).wait_for()
        assert "반복 오답 2일" in page.locator("#f-teach-bank").inner_text()
        page.locator("#f-tutor-memory-open").click(); assert page.evaluate("opened")==1
        page.fill("#f-teach-find","Other confidential")
        assert "Other confidential" in page.locator("#f-teach-bank").inner_text()
        page.fill("#f-teach-find","")
        page.locator("[data-tq]").first.click()
        assert page.locator("details").get_attribute("open") is None
        page.select_option("#f-teacher-mode","hint")
        page.click("#f-explain")
        page.wait_for_function("pending.length===1")
        prompt=page.evaluate("pending[0].prompt")
        assert "공개하지 마세요" in prompt and "learningContext" not in prompt and "Other confidential question" not in prompt
        page.evaluate("pending[0].resolve({explanation:'힌트입니다',question:'다음 단서는?',action:'복습하기'})")
        page.get_by_text("힌트입니다",exact=True).wait_for()
        page.check("#studio-tutor-memory");page.check("#pro-tutor-context")
        page.fill("#f-follow","제 답입니다");page.click("#f-ask")
        page.wait_for_function("pending.length===2")
        prompt=page.evaluate("pending[1].prompt")
        assert "learningContext" in prompt and "prior response" in prompt and "Other confidential question" not in prompt
        page.evaluate("pending[1].resolve({explanation:'피드백입니다',question:'다음 질문',action:'다음 행동'})")
        page.get_by_text("피드백입니다",exact=True).wait_for()
        assert page.evaluate("saved.length")==1 and page.evaluate("JSON.stringify(data)===before")
        page.fill("#f-follow","다시 질문");page.click("#f-ask")
        page.wait_for_function("pending.length===3")
        page.uncheck("#pro-tutor-context");page.evaluate("pending[2].resolve({explanation:'discard me'})")
        page.get_by_text("학습 기록 사용 설정이 바뀌었어요.",exact=False).wait_for()
        assert "discard me" not in page.locator("#f-dialog").inner_text()
        page.fill("#f-follow","공책 변경");page.click("#f-ask");page.wait_for_function("pending.length===4")
        page.evaluate("currentSubject='B';pending[3].resolve({explanation:'old book response'})")
        page.wait_for_function("!document.getElementById('f-explain').disabled")
        assert "old book response" not in page.locator("#f-dialog").inner_text()
        assert page.evaluate("JSON.stringify(data)===before && saved.length===1")
        page.close()
    browser.close()
print("Tutor interaction smoke: mobile and desktop passed; synthetic data, mock AI, no network")
