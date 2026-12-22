"""Real PDF page decoding and scan upload using local assets; no AI charge or user data."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, shutil, subprocess, time, json, urllib.request, secrets, base64, tempfile, random, hashlib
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
def dense_pdf(path):
    # Exactly 200 MiB, 75 pages with independent, real embedded RGB image
    # streams (~199.6 MiB total) and extractable page-specific text.
    target=200*1024*1024;count=75;w,h=1000,930
    with open(path,'wb') as f:
        f.write(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');offsets=[0]
        def obj(i,body):
            assert i==len(offsets)
            offsets.append(f.tell());f.write(str(i).encode()+b' 0 obj\n'+body+b'\nendobj\n')
        def stream(content,more=b''):
            return b'<< /Length '+str(len(content)).encode()+b' '+more+b' >>\nstream\n'+content+b'\nendstream'
        obj(1,b'<< /Type /Catalog /Pages 2 0 R >>')
        obj(2,b'<< /Type /Pages /Count 75 /Kids ['+b' '.join(str(4+3*j).encode()+b' 0 R' for j in range(count))+b'] >>')
        obj(3,b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
        for j in range(count):
            page=4+3*j;image=page+2;content=page+1
            obj(page,b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 420] /Resources << /Font << /F1 3 0 R >> /XObject << /Im0 '+str(image).encode()+b' 0 R >> >> /Contents '+str(content).encode()+b' 0 R >>')
            drawing=b'q 360 0 0 335 20 20 cm /Im0 Do Q BT /F1 18 Tf 20 385 Td (NOAH DENSE PAGE '+str(j+1).encode()+b') Tj ET'
            obj(content,stream(drawing))
            pixels=random.Random(20000+j).randbytes(w*h*3)
            obj(image,stream(pixels,b'/Type /XObject /Subtype /Image /Width 1000 /Height 930 /ColorSpace /DeviceRGB /BitsPerComponent 8'))
        xref=f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode()+b''.join(f'{off:010d} 00000 n \n'.encode() for off in offsets[1:])
        def tail(start):return xref+b'trailer\n<< /Size '+str(len(offsets)).encode()+b' /Root 1 0 R >>\nstartxref\n'+str(start).encode()+b'\n%%EOF\n'
        padding=target-f.tell()-len(tail(target))
        assert 0<padding<1024*1024
        f.write(b' ' * (padding-1)+b'\n');f.write(tail(f.tell()))
    assert path.stat().st_size==target
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()

def verify_dense_pdf(page,engine,width,token):
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'dense-exact-200.pdf';digest=dense_pdf(path)
        print('Exact 200 MiB dense fixture',engine,width,path.stat().st_size,digest,flush=True)
        # Seed a normal question and remember it; later assertions verify it is unchanged.
        page.locator('#ai-close').click()
        page.locator('[data-na-tab=scaninput]').click()
        if not page.locator('.bulk-acc').evaluate('(e)=>e.open'):page.locator('.bulk-acc summary').click()
        page.locator('#bulk-text').fill('번호: 1\n문제: 기존 기록 보존 확인\n정답: 42')
        page.locator('#bulk-add-btn').click()
        page.wait_for_function("data.questions.some(q=>q.question==='기존 기록 보존 확인')")
        existing=page.evaluate('JSON.stringify(data.questions)')
        before=req('/api/beta?op=status',{}, {'x-beta-token':token})
        page.locator('#scan-file').set_input_files(str(path))
        page.locator('#pp-grid .pp').first.wait_for(timeout=120000)
        page.locator('#pp-range').fill('1,75');page.locator('#pp-range-go').click()
        page.locator('#pp-page').fill('75');page.locator('#pp-jump').click()
        page.wait_for_function("document.querySelector('#pp-preview-progress').textContent.includes('미리보기 완료 3 / 3')",timeout=120000)
        page.locator('#pp-go').click()
        page.wait_for_function("scanFiles.some(f=>f.name==='dense-exact-200-p75.jpg'&&f.size>10000)&&scanFiles.some(f=>f.name==='dense-exact-200-p1.jpg'&&f.size>10000)",timeout=120000)
        print('200 MiB scan selection and first/last-page conversion PASS',engine,flush=True)
        # The original PDF is stored in the real IndexedDB by the existing studio UI.
        page.evaluate('resetScan(); NoahStudio.open()')
        page.locator('#studio-pdf').click()
        page.locator('#studio-file').set_input_files(str(path))
        page.locator('#studio-import').click()
        page.locator('#studio-open-0').wait_for(timeout=120000)
        page.locator('#studio-open-0').click()
        page.wait_for_function("document.querySelector('#studio-text')?.value.includes('NOAH DENSE PAGE 1')&&!document.querySelector('#studio-jump').disabled",timeout=120000)
        page.locator('#studio-page').fill('75');page.locator('#studio-jump').click()
        page.wait_for_function("document.querySelector('#studio-text')?.value.includes('NOAH DENSE PAGE 75')&&!document.querySelector('#studio-memo').disabled",timeout=120000)
        assert page.locator('#studio-canvas').evaluate("e=>e.width>100&&e.height>100")
        page.locator('#studio-memo').fill('200MB 마지막 페이지 메모')
        page.locator('#studio-memo-save').click()
        page.wait_for_function("document.querySelector('#studio-status').textContent.includes('메모를 저장')&&!document.querySelector('#studio-bookmark').disabled",timeout=60000)
        page.locator('#studio-bookmark').click()
        page.wait_for_function("document.querySelector('#studio-bm-75')&&!document.querySelector('#studio-note').disabled",timeout=60000)
        page.locator('#studio-note').click()
        page.wait_for_function("data.notes.some(n=>n.title.includes('dense-exact-200.pdf')&&n.content.includes('NOAH DENSE PAGE 75')&&n.content.includes('200MB 마지막 페이지 메모'))",timeout=120000)
        saved=page.evaluate("data.notes.find(n=>n.title.includes('dense-exact-200.pdf')).id")
        assert page.evaluate("async (id)=>{const n=data.notes.find(n=>n.id===id);const blob=await AttDB.getPersistent(n.att[0].id);return blob instanceof Blob&&blob.size>10000}",saved)
        assert page.evaluate('JSON.stringify(data.questions)')==existing
        print('200 MiB original stored, page 75 note, memo, bookmark and attachment PASS',engine,flush=True)
        page.reload();page.wait_for_function('dataReady===true')
        page.locator('#subject-list .subject-row[data-name="PDF QA"]').click()
        page.wait_for_function("currentSubject==='PDF QA'")
        assert page.evaluate('JSON.stringify(data.questions)')==existing
        assert page.evaluate("async (id)=>{const n=data.notes.find(n=>n.id===id);return !!n&&n.content.includes('200MB 마지막 페이지 메모')&&(await AttDB.getPersistent(n.att[0].id))?.size>10000}",saved)
        assert page.evaluate("localStorage.getItem('noah-note-beta-access-v1')")==token
        page.evaluate('NoahStudio.open()');page.locator('#studio-pdf').click()
        page.locator('#studio-open-0').click()
        page.wait_for_function("document.querySelector('#studio-text')?.value.includes('NOAH DENSE PAGE 75')&&!document.querySelector('#studio-memo').disabled",timeout=120000)
        assert page.locator('#studio-memo').input_value()=='200MB 마지막 페이지 메모'
        assert page.locator('#studio-bm-75').count()==1
        # Read back the complete saved binary via the actual download control.
        with page.expect_download(timeout=120000) as download:
            page.locator('#studio-export-0').click()
        saved_path=Path(download.value.path())
        assert saved_path.stat().st_size==200*1024*1024
        with open(saved_path,'rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==digest
        after=req('/api/beta?op=status',{}, {'x-beta-token':token})
        assert before['used']==after['used'] and before['today']==after['today']
        print('Exact 200 MiB original download SHA256 MATCH, reload state and tester balance PASS',engine,flush=True)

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
            page.locator('[data-na-design="7"]').click();page.locator('#na-dialog [name=name]').fill('PDF QA');page.locator('#na-dialog [name=subject]').fill('PDF QA');page.locator('.na-submit').click()
            page.wait_for_function("currentSubject==='PDF QA'")
            page.locator('[data-na-tab=scaninput]').click()
            sample=pdf_fixture()
            # iOS Files may deliver a generic MIME. Extension and bytes must suffice.
            page.locator('#scan-file').set_input_files({'name':'sample.pdf','mimeType':'application/octet-stream','buffer':sample})
            page.locator('#pp-grid .pp').first.wait_for(timeout=60000)
            assert page.locator('#pp-grid .pp').count()==2
            page.locator('#pp-go').click()
            page.wait_for_function("scanFiles.length===2 && scanFiles.every(f=>f.type==='image/jpeg'&&f.size>100)",timeout=60000)
            assert page.locator('#scan-thumbs .scan-thumb').count()==2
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
                page.locator('#pp-range-go').click()
                assert page.locator('#pp-grid .pp').count()==3
                assert page.locator('#pp-window').inner_text()=='73–75 / 75쪽'
                page.wait_for_function("document.querySelector('#pp-preview-bar').value===3",timeout=90000)
                assert '실패' not in page.locator('#pp-preview-progress').inner_text()
                page.locator('#pp-go').click()
                page.wait_for_function("scanFiles.length===4 && scanFiles[2].name.endsWith('-p74.jpg') && scanFiles[3].name.endsWith('-p75.jpg')",timeout=90000)
            page.locator('#scan-file').set_input_files({'name':'invalid.pdf','mimeType':'application/pdf','buffer':b'not a pdf file'})
            page.locator('#pp-retry').wait_for(timeout=20000)
            assert page.locator('#ai-body [role=alert]').inner_text()
            assert page.evaluate('scanFiles.length')==4 # failed PDF never deletes earlier pages
            assert req('/api/beta?op=status',{}, {'x-beta-token':token})['used']==0
            if (engine=='chromium' and width==1280) or (engine=='webkit' and width==390):
                verify_dense_pdf(page,engine,width,token)
            page.close()
            print('PDF upload passed',engine,width,'2 pages, text+raster, invalid file, no AI credits')
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
