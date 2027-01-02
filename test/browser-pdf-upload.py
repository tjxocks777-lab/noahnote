"""Real PDF page decoding and scan upload using local assets; no AI charge or user data."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import quiet_noah
import os, shutil, subprocess, time, json, urllib.request, secrets, base64, tempfile
root=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:8788'
fixture_key='pdf-qa-'+secrets.token_hex(24)
def pdf_fixture():
    # Two pages: standard-font text and a raster-only page using an RGB image.
    def stream(data,extra=b''):
        return b'<< /Length '+str(len(data)).encode()+b' '+extra+b' >>\nstream\n'+data+b'\nendstream'
    objects=[
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >>',
        b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>',
        b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Resources << /XObject << /Im0 8 0 R >> >> /Contents 7 0 R >>',
        b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        stream(b'BT /F1 24 Tf 40 220 Td (NOAH PDF QA 2 + 2 = 4) Tj ET'),
        stream(b'q 240 0 0 160 80 70 cm /Im0 Do Q'),
        stream(bytes([220,20,20, 20,180,20, 20,20,220, 80,80,80, 10,140,170, 190,120,20]),b'/Type /XObject /Subtype /Image /Width 3 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8')
    ]
    data=b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';offsets=[0]
    for i,obj in enumerate(objects,1):
        offsets.append(len(data));data+=str(i).encode()+b' 0 obj\n'+obj+b'\nendobj\n'
    start=len(data)
    return data+b'xref\n0 9\n0000000000 65535 f \n'+b''.join(f'{off:010d} 00000 n \n'.encode() for off in offsets[1:])+b'trailer\n<< /Size 9 /Root 1 0 R >>\nstartxref\n'+str(start).encode()+b'\n%%EOF\n'
def large_pdf(path, mib):
    # Genuine xref-based 75-page PDF with a large unused stream. Sparse payload
    # keeps fixture generation cheap but the browser sees the actual file size.
    count=75
    with open(path,'wb') as f:
        f.write(b'%PDF-1.4\n');offsets=[0]
        def obj(i,body):
            offsets.append(f.tell());f.write(str(i).encode()+b' 0 obj\n'+body+b'\nendobj\n')
        obj(1,b'<< /Type /Catalog /Pages 2 0 R >>')
        obj(2,b'<< /Type /Pages /Count 75 /Kids ['+b' '.join(str(i).encode()+b' 0 R' for i in range(3,78))+b'] >>')
        for i in range(3,78):
            obj(i,b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Resources << >> /Contents 78 0 R >>')
        drawing=b'0.15 0.5 0.8 rg 20 20 200 160 re f'
        obj(78,b'<< /Length '+str(len(drawing)).encode()+b' >>\nstream\n'+drawing+b'\nendstream')
        offsets.append(f.tell());size=mib*1024*1024
        f.write(b'79 0 obj\n<< /Length '+str(size).encode()+b' >>\nstream\n')
        f.seek(size-1,1);f.write(b'\x00\nendstream\nendobj\n')
        start=f.tell();f.write(b'xref\n0 80\n0000000000 65535 f \n'+b''.join(f'{off:010d} 00000 n \n'.encode() for off in offsets[1:])+b'trailer\n<< /Size 80 /Root 1 0 R >>\nstartxref\n'+str(start).encode()+b'\n%%EOF\n')
def req(path,body=None,headers=None):
    r=urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json',**(headers or {})})
    with urllib.request.urlopen(r,timeout=10) as f:return json.load(f)
server=subprocess.Popen(['node','test/beta-e2e-server.mjs'],cwd=root,env={**os.environ,'NOAH_FIXTURE_ADMIN_KEY':fixture_key})
try:
    for _ in range(60):
        try: req('/api/health');break
        except Exception: time.sleep(.25)
    else: raise RuntimeError('fixture unavailable')
    with sync_playwright() as p:
        engine=os.environ.get('NOAH_BROWSER_ENGINE','chromium')
        browser=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
        for width in ((390,820) if engine=='webkit' else (375,1280)):
            invite=req('/api/beta?op=create',{'label':'PDF '+str(width),'credits':30,'daily':3,'days':1},{'x-beta-admin':fixture_key})
            token=invite['link'].split('#beta=')[1]
            page=browser.new_page(viewport={'width':width,'height':800},service_workers='block',has_touch=width<1000,is_mobile=width<500,reduced_motion='reduce')
            external=[]
            def route(r):
                if r.request.url.startswith(base):r.continue_()
                else:external.append(r.request.url);r.abort()
            page.route('**/*',route)
            page.goto(invite['link']);page.wait_for_function('dataReady===true');page.locator('#na-create').click()
            page.locator('[data-na-design="7"]').click();page.locator('#na-dialog [name=name]').fill('PDF QA');page.locator('.na-submit').click()
            page.wait_for_function("currentSubject==='PDF QA'")
            page.locator('[data-na-tab=scaninput]').click()
            sample=pdf_fixture()
            # iOS Files may deliver a generic MIME. Extension and bytes must suffice.
            assert '.pdf' in page.locator('#scan-file').get_attribute('accept')
            assert 'application/pdf' in page.locator('#scan-file').get_attribute('accept')
            page.locator('#scan-file').set_input_files({'name':'sample.pdf','mimeType':'application/octet-stream','buffer':sample})
            page.locator('#pp-grid .pp').first.wait_for(timeout=60000)
            assert page.locator('#pp-grid .pp').count()==2
            page.locator('#pp-go').click()
            page.wait_for_function("scanFiles.length===2 && scanFiles.every(f=>f.type==='image/jpeg'&&f.size>100)",timeout=60000)
            assert page.locator('#scan-thumbs .ni-view').count()==2
            # Verify actual text extraction and nonblank raster-only page, not only mocked PDF APIs.
            check=page.evaluate("""async (b64)=>{
                const f=new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'test.pdf',{type:'application/pdf'});
                return NoahPdfQuick.withDocument(f,loadPdfJs,async d=>{
                  const p1=await NoahPdfQuick.getPage(d,1),p2=await NoahPdfQuick.getPage(d,2);
                  const text=NoahPdfQuick.text(await NoahPdfQuick.readText(p1));
                  const canvas=document.createElement('canvas'),v=p2.getViewport({scale:1});canvas.width=v.width;canvas.height=v.height;
                  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
                  await NoahPdfQuick.waitRender(p2.render({canvasContext:ctx,viewport:v}));
                  const rgb=Array.from(ctx.getImageData(120,120,1,1).data);
                  const font=await (await import(new URL('pdf-resources-5.6.205.mjs',document.baseURI).href)).fetchAsset('cMapUrl','Adobe-Korea1-UCS2.bcmap');
                  return {pages:d.numPages,text,rgb,cmap:font.length};
                });
            }""",base64.b64encode(sample).decode())
            assert check['pages']==2 and 'NOAH PDF QA 2 + 2 = 4' in check['text'],check
            assert check['rgb'][0]<250 or check['rgb'][1]<250 or check['rgb'][2]<250, check
            assert check['cmap']>1000,check
            assert not any('pdfjs' in x or 'cdn.jsdelivr' in x for x in external),external
            # Check a PDF beyond both original limits, last-page conversion,
            # sequential preview and bounded DOM on the actual production engine.
            with tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp)/'large.pdf'
                large_pdf(path,199 if engine=='chromium' and width==1280 else 33)
                page.locator('#scan-file').set_input_files(str(path))
                page.locator('#pp-grid .pp').first.wait_for(timeout=120000)
                assert page.locator('#pp-grid .pp').count()==12
                page.locator('#pp-range').fill('74,75')
                page.locator('#pp-range').press('Enter')
                assert page.locator('#pp-grid .pp').count()==3
                assert page.locator('#pp-window').inner_text()=='73–75 / 75쪽'
                page.wait_for_function("document.querySelector('#pp-preview-bar').value===3",timeout=90000)
                assert '실패' not in page.locator('#pp-preview-progress').inner_text()
                page.locator('#pp-go').click()
                page.wait_for_function("scanFiles.length===4 && scanFiles[2].name.endsWith('-p74.jpg') && scanFiles[3].name.endsWith('-p75.jpg')",timeout=90000)
            # A long PDF starts with nothing selected; a mistyped range must not import an old selection.
            # Two PDFs open one after the other, and an unreadable page is left out by number.
            page.locator('#scan-file').set_input_files([{'name':'broken.pdf','mimeType':'application/pdf','buffer':sample.replace(b'4 0 R]',b'9 0 R]',1)},{'name':'second.pdf','mimeType':'application/pdf','buffer':sample}])
            page.locator('#pp-grid .pp').first.wait_for(timeout=60000)
            page.locator('#pp-range').fill('9');page.locator('#pp-go').click()
            assert '쪽까지 있어요' in page.locator('#pp-info').inner_text() and page.evaluate('scanFiles.length')==4
            page.locator('#pp-none').click();page.locator('#pp-all').click();page.locator('#pp-go').click()
            page.wait_for_function("document.querySelector('.pp-name b')?.textContent==='second.pdf'",timeout=60000)
            page.locator('#pp-go').click()
            page.wait_for_function("document.getElementById('aipanel').style.display==='none'",timeout=60000)
            names=page.evaluate('scanFiles.slice(4).map(f=>f.name)')
            assert names==['broken-p1.jpg','second-p1.jpg','second-p2.jpg'],names
            assert 'broken.pdf 2쪽은 열지 못해서' in page.locator('#scan-notice').inner_text()
            page.evaluate('scanFiles.length=4;renderScanThumbs()')
            page.locator('#scan-file').set_input_files({'name':'invalid.pdf','mimeType':'application/pdf','buffer':b'not a pdf file'})
            page.locator('#pp-retry').wait_for(timeout=20000)
            assert page.locator('#ai-body [role=alert]').inner_text()
            assert page.evaluate('scanFiles.length')==4 # failed PDF never deletes earlier pages
            assert req('/api/beta?op=status',{}, {'x-beta-token':token})['used']==0
            # Concept cards: two PDF pages become one key point per concept, with the page image kept, then recalled.
            answers=[[{'kind':'note','category':'문법 / 가정법','title':'가정법 과거','core':'지금 사실과 반대로 말할 때 써요.','shape':'formula','body':['If + 과거동사, would + 동사원형'],'example':'If I were you, I would go.','gloss':'내가 너라면 갈 텐데.','trap':[]},
                      {'kind':'note','category':'','title':'during과 while','core':'뒤에 오는 말이 달라요.','shape':'compare','body':[{'name':'during','rule':'+ 명사'},{'name':'while','rule':'+ 주어 + 동사'}]}],
                     [{'kind':'note','category':'','title':'조선 건국','core':'새 나라를 세웠어요.','shape':'order','body':[{'mark':'1392','name':'조선 건국','desc':'왕위에 올랐어요.'}]}]]
            answers[0][0]['quiz']={'question':'If I _____ you','A':'am','B':'were','C':'be','D':'is','answer':'B','explanation':'were'}
            answers[0][1].update(made=[{'en':'He slept **during** the movie.','ko':'그는 영화를 보는 동안 잤어요.'}],quiz={'question':'He slept _____ the movie.','A':'during','B':'while','C':'because','D':'although','answer':'A','explanation':'뒤가 명사예요.'})
            asked=[]
            def scan(r):
                asked.append(r.request.post_data_json['messages'][0]['content'][1]['text'])
                i=page.evaluate("async b=>{for(let i=0;i<scanFiles.length;i++){const c=await neCompressImage(scanFiles[i],2000);if(await fileToBase64(c.blob)===b)return i;}return -1;}",r.request.post_data_json['messages'][0]['content'][0]['source']['data'])
                r.fulfill(json={'content':[{'type':'text','text':json.dumps(answers[i],ensure_ascii=False)}],'stop_reason':'end_turn'})
            page.route('**/api/scan*',scan)
            page.locator('#ai-close').click()
            page.evaluate("scanFiles.length=2;renderScanThumbs();document.getElementById('scan-kind').value='note';refreshScanAction()")
            page.evaluate('startScan()')
            page.locator('.kp-paper').nth(2).wait_for(timeout=60000)
            assert len(asked)==2 and all('이번에는 note만' in x for x in asked)
            assert page.locator('.kp-paper h3').all_inner_texts()==['가정법 과거','during과 while','조선 건국']
            assert page.locator('.kp-part').all_inner_texts()==['문법 › 가정법']*3
            assert page.locator('.kp-q').is_visible()
            assert page.locator('.kp-paper').nth(1).locator('.kp-key').inner_text()=='during' and page.locator('.kp-qrow').count()==2
            page.locator('.kp-paper').nth(1).locator('.kp-top input').uncheck()
            assert page.locator('.kp-qrow').count()==1 # a question leaves together with its key point
            assert page.locator('#kp-save').inner_text()=='요점 2장과 문제 1개 저장'
            page.locator('#kp-save').click();assert page.evaluate('data.notes.length')==0 # must confirm against the source first
            page.locator('#kp-verified').check()
            if engine=='webkit':page.locator('#kp-original').uncheck() # ephemeral WebKit cannot store Blobs
            page.locator('#kp-save').click()
            page.wait_for_function('data.notes.length===2',timeout=60000)
            assert page.evaluate("data.questions.length===1&&data.questions[0].answer==='B'&&data.questions[0].part==='문법/가정법'")
            if engine!='webkit':assert page.evaluate('data.notes.every(n=>n.att.length===1)&&data.notes[0].att[0].id!==data.notes[1].att[0].id')
            page.locator('[data-na-tab=study]').click()
            page.locator('[data-na-tab=note]').click()
            # Saved key points become fill-in cards by themselves; a wrong choice is counted, and one's own picks are kept.
            assert page.locator('.kp-dock button:visible').count()==0 # study buttons are only inside a unit
            page.locator('.kp-file:not(.kp-again) .sn-folder').first.click();page.locator('#kp-blank-start').click()
            assert page.locator('#kp-blank .kb-b.now').count()>=1 and page.locator('[data-kb-chip]').count()>=3
            page.locator('[data-kb-show]').click();assert page.locator('#kp-blank .kb-b.no').count()>=1
            page.locator('[data-kb-edit]').click();page.locator('.kb-w[aria-pressed=true]').first.click();page.locator('.kb-w[aria-pressed=false]').first.click()
            page.locator('[data-kb-save]').click();page.wait_for_function('data.notes.some(n=>Array.isArray(n.kb)&&n.kb.length)')
            page.locator('#kp-blank .kp-x').click();page.wait_for_function("!document.getElementById('kp-blank')");page.locator('#kp-back').click()
            assert page.locator('#s-ways [data-way=blank],#rv-modes [data-mode=blank]').count()==0
            # The missed blank is kept with its key point, which waits for tomorrow and then comes first.
            page.wait_for_function('data.notes.filter(n=>n.kp?.m===1&&n.kp.b?.length&&n.kp.d===addDays(todayStr(),1)).length===1')
            assert page.evaluate('kpQueue(data.notes,todayStr()).length')==1
            missed=page.evaluate('data.notes.find(n=>n.kp).title')
            page.evaluate('for(const n of data.notes)if(n.kp){n.kp.d=todayStr();n.kp.t=addDays(todayStr(),-1);}renderNotesListView()')
            page.locator('.kp-file:not(.kp-again) .sn-folder').first.click();page.locator('#kp-start').click();assert page.locator('#kp-recall h2').inner_text()==missed
            assert page.locator('#kp-recall .kp-body:visible').count()==0
            page.locator('#kp-recall [data-kp-open]').first.click()
            assert page.locator('#kp-recall .kp-body:visible').count()==1
            page.locator('#kp-recall [data-kp-g="0"]').click();page.locator('#kp-recall [data-kp-next]').click()
            page.locator('#kp-recall [data-kp-g="1"]').click();page.locator('#kp-recall [data-kp-next]').click()
            page.locator('#kp-recall .kp-end [data-kp-x]').click();page.locator('#kp-back').click()
            page.locator('.kp-again .sn-folder').click();page.locator('.kp-row').first.wait_for()
            assert page.locator('.kp-row').count()==1 and '2번 잊음' in page.locator('.kp-row').inner_text()
            page.locator('.kp-row').click()
            assert page.locator('.kp-note.expanded .kp-tag').first.is_visible()
            page.locator('#kp-back').click()
            # Explaining aloud: the answer only marks which of my own lines were said, and nothing is sent until there is a voice.
            spoken=[]
            def explain(r):
                spoken.append(r.request.post_data_json['messages'][0]['content'])
                r.fulfill(json={'content':[{'type':'text','text':json.dumps({'heard':'지금과 반대로 말해요','points':[{'n':0,'s':'o'}],'wrong':[{'said':'<b>x</b>','fix':'고침'}]},ensure_ascii=False)}],'stop_reason':'end_turn'})
            page.unroute('**/api/scan*');page.route('**/api/scan*',explain)
            page.locator('.kp-file:not(.kp-again) .sn-folder').first.click();page.locator('#kp-say-start').click()
            # 영어 예문이 있는 단원이라 설명하기와 따라 말하기 가운데 고르는 화면이 먼저 열린다 (v20261230-Q)
            assert page.locator('[data-say-pick] b').all_inner_texts()==['설명하기','따라 말하기'];page.locator('[data-say-pick]').first.click()
            title=page.locator('#kp-say h2').inner_text()
            page.evaluate("""()=>{window.micOff=0;window.micLevel=0;
              class Ctx{constructor(){this.sampleRate=48000;this.destination={}}async resume(){}async close(){}createMediaStreamSource(){return {connect(){}}}
                createScriptProcessor(){const n={connect(){n.t=setInterval(()=>n.onaudioprocess?.({inputBuffer:{getChannelData:()=>new Float32Array(4096).fill(window.micLevel)}}),20)},disconnect(){clearInterval(n.t)}};return n}}
              window.AudioContext=Ctx;Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{if(window.micDenied)throw new DOMException('x','NotAllowedError');const t={stop(){window.micOff++}};return {getTracks:()=>[t],getAudioTracks:()=>[t]}}}});}""")
            page.evaluate('window.micDenied=true');page.locator('[data-say-go]').click()
            page.wait_for_function("document.querySelector('#kp-say [role=status]')?.textContent.includes('마이크가 막혀')")
            page.evaluate('window.micDenied=false');page.locator('[data-say-go]').click()
            page.wait_for_function("document.querySelector('.say-time')?.textContent>='0:02'");page.locator('[data-say-done]').click()
            page.wait_for_function("document.querySelector('#kp-say [role=status]')?.textContent.includes('들리지 않았어요')")
            assert not spoken and page.evaluate('window.micOff')==1 # silence costs nothing and the microphone is off
            page.evaluate('window.micLevel=.4');page.locator('[data-say-go]').click()
            page.wait_for_function("document.querySelector('.say-time')?.textContent>='0:02'");page.locator('[data-say-done]').click()
            page.locator('.say-list.told').wait_for()
            assert page.locator('.told .yes').count()==1 and page.locator('.told .blank').count()>=1 and page.locator('.told .no').count()==0 # what was missed is asked for, not shown
            assert [x['type'] for x in spoken[0]]==['audio','text'] and spoken[0][0]['source']['data'].startswith('UklGR') and title in spoken[0][1]['text']
            assert page.evaluate('window.micOff')==2;page.locator('[data-say-show]').click()
            assert page.locator('.say-list .yes').count()==1 and page.locator('.say-list .no').count()>=1
            assert page.locator('.say-fix b').count()==0 and page.locator('.say-fix s').inner_text()=='<b>x</b>'
            page.locator('[data-say-back]').click();page.locator('[data-say-write]').click();page.locator('.say-write').fill('반대로 말할 때 써요');page.locator('[data-say-check]').click()
            page.locator('.say-list.told').wait_for();page.locator('[data-say-write]').click();page.locator('.say-write').fill('이어서 답해요');page.locator('[data-say-check]').click()
            page.wait_for_function("!document.querySelector('.say-write')&&document.querySelector('.say-list')");assert '되물은_질문' in spoken[2][0]['text'];page.locator('[data-say-show]').click() if page.locator('[data-say-show]').count() else None
            page.locator('[data-say-g]').first.wait_for();assert [x['type'] for x in spoken[1]]==['text'] and '반대로 말할 때 써요' in spoken[1][0]['text']
            kept=page.evaluate("t=>data.notes.find(n=>n.title===t).kp.m",title)
            page.locator('[data-say-g="0"]').click();page.wait_for_function("([t,m])=>data.notes.find(n=>n.title===t).kp.m===m+1",arg=[title,kept])
            page.locator('#kp-say [data-kp-x]').first.click();page.wait_for_function("!document.getElementById('kp-say')")
            page.locator('#kp-back').click();page.unroute('**/api/scan*')
            # Saved key points without an example, and grammar kept in the memo tab, get examples from text alone. Nothing changes until saved.
            page.evaluate("data.questions.push({id:'g1',type:'memo',part:'명사',question:'명사 자리',answer:'[관사 _____ 전치사]는 명사',explanation:'메모',box:2,correctCount:3,nextReviewDate:todayStr()});data.notes.push({id:'e1',part:'형용사',title:'형용사 자리',content:'■ 한 줄 핵심\\n명사 앞은 형용사예요.\\n■ 자주 틀려요\\n부사는 안 돼요.',createdAt:todayStr()});saveData().then(()=>renderNotesListView())")
            before=page.evaluate("JSON.stringify([data.notes,data.questions])")
            def fill(r):
                ask=r.request.post_data_json['messages'][0]['content'];assert len(ask)==1
                rows=json.loads(ask[0]['text'].split('\n')[-1]);filled.append([x['이름'] for x in rows])
                made={'조선 건국':[], '형용사 자리':[{'en':'The **annual** report is ready.','ko':'연례 보고서가 준비됐어요.'}],'명사 자리':[{'en':'the **delivery** of goods','ko':'물건의 배송'}]}
                quiz={'question':'The _____ report is ready.','A':'annual','B':'annually','C':'annuals','D':'annualize','answer':'A','explanation':'명사 앞이에요.'}
                r.fulfill(json={'content':[{'type':'text','text':json.dumps([{'n':x['n'],'made':made[x['이름']],'quiz':None if x['이름']=='조선 건국' else quiz} for x in rows],ensure_ascii=False)}],'stop_reason':'end_turn'})
            filled=[];page.unroute('**/api/scan*',scan);page.route('**/api/scan*',fill)
            page.locator('#kp-fill').click();assert page.locator('#kp-filling [data-kp-pick]').count()==3
            page.locator('#kp-filling [data-kp-do]').click()
            page.locator('#kp-filling article').first.wait_for()
            assert filled==[['조선 건국','형용사 자리','명사 자리']] and page.locator('#kp-filling article').count()==2
            assert page.evaluate("JSON.stringify([data.notes,data.questions])")==before
            page.locator('#kp-filling [data-kp-x]').click();assert page.locator('#kp-filling').count()==1 # unsaved work asks once more
            page.locator('#kp-filling [data-kp-do]').click()
            page.wait_for_function("!document.querySelector('#kp-filling')")
            assert page.evaluate("(()=>{const n=data.notes.find(n=>n.id==='e1'),g=data.questions.find(q=>q.id==='g1');return kpParse(n.content).map(x=>x.head).join()==='한 줄 핵심,AI 예문,자주 틀려요'&&g.kpx.includes('delivery')&&g.answer==='[관사 _____ 전치사]는 명사'&&g.explanation==='메모'&&g.box===2&&g.correctCount===3&&data.questions.filter(q=>q.src==='ai').length===3&&kpTargets(data).length===0})()")
            assert 'The annual report' in page.locator('.note-item[data-id=e1] .kp-eg').inner_text()
            # Grammar stored as memos is read on the key point tab, with its example under the revealed answer, also in a book without key points.
            page.evaluate("window.keptNotes=data.notes;data.notes=[];data.questions.push({id:'g2',type:'memo',part:'명사',question:'주어 자리',answer:'동사 앞은 명사',explanation:''});renderNotesListView()")
            assert page.locator('#kp-fill').is_visible() and page.locator('.kp-rule').count()==1
            page.locator('.kp-file .sn-folder').click();page.locator('.kp-rule .note-item-title').click()
            rule=page.locator('.kp-rule .memo-row[data-id=g1]');assert rule.locator('.kp-memo').is_hidden()
            rule.locator('.memo-click-area').click();assert 'delivery' in rule.locator('.kp-memo').inner_text()
            assert page.evaluate("Object.values(recentLog()[todayStr()]||{}).reduce((a,b)=>a+b,0)")==1  # 요점에서 본 문법도 최근 공부한 단원에 센다
            page.locator('#sn-tools-toggle').click();page.fill('#v-find','the delivery of');assert page.locator('.kp-rule:visible').count()==1;page.fill('#v-find','')
            page.evaluate("data.notes=window.keptNotes;data.questions=data.questions.filter(q=>q.id!=='g2');renderNotesListView()")
            page.reload();page.wait_for_function('dataReady===true')
            assert page.evaluate("Object.values(allSubjects).flatMap(b=>b.notes.concat(b.questions)).filter(n=>/AI 예문/.test(n.content)||n.kpx).length")==2
            assert page.evaluate("Object.values(allSubjects).flatMap(b=>b.notes).filter(n=>n.kp).length")==2
            page.close()
            print('PDF upload passed',engine,width,'2 pages, text+raster, invalid file, no AI credits, concept cards')
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
