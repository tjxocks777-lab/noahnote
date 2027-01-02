"""Synthetic UI and canvas smoke; never accesses real notebooks or AI/network."""
import os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
import quiet_noah
root=Path(__file__).resolve().parents[1]
src=(root/'index.html').read_text()
errors=src[src.index(' function errorsView('):src.index(' function practice(',src.index(' function errorsView('))]
plan=src[src.index(' const weekday=d=>'):src.index(' const hubIcons=',src.index(' const weekday=d=>'))]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox'])
    for width in [390,1280]:
        page=browser.new_page(viewport={'width':width,'height':800})
        page.route('**/*',lambda r:r.abort())
        page.set_content('<main id="v-body"></main>')
        for x in ['noah-pro-core.js','noah-variant-core.js','noah-planner-core.js','noah-ocr-review.js']:
            page.add_script_tag(path=str(root/x))
        page.add_script_tag(content="""
          window.body=document.getElementById('v-body');window.el=id=>document.getElementById(id);
          window.data={questions:[{id:'a',question:'Repeated example',answer:'A',part:'RC5',wrongCount:3,lastWrong:'2026-12-20',nextReviewDate:'2026-12-22',mistake:{tags:['concept']}},{id:'b',question:'Other sample',answer:'B',part:'RC6',wrongCount:1,lastWrong:'2026-12-19'},{id:'c',question:'New sample',answer:'C',part:'RC5'}],goal:{examDate:'2026-12-25',week:[1,3,4]}};
          window.currentSubject='Synthetic';window.today=()=> '2026-12-21';
          window.esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');window.attr=esc;
          window.modal=(title,html)=>{body.innerHTML=html};window.btn=(id,label)=>'<button id="'+id+'">'+label+'</button>';
          window.causes=q=>NoahProCore.errorTags(q);window.WY=[['concept','개념 부족']];window.expText=()=>'';window.reasonButton=()=>{};window.teacher=()=>{};window.practice=()=>{};
          window.close=()=>{};window.openVariantGen=items=>window.picked=items.map(q=>q.id);window.showToast=()=>{};
          window.csPrefs=()=>({cats:null,includePast:true});window.courseUniqueBank=x=>x;window.courseNew=x=>!x.wrongCount;
          window.csPlan=()=>({old:['a','b']});window.effDailyLimit=()=>1;window.meter=()=>'';window.addDays=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
          window.loadFailed=false;window.storageBlocked=false;window.Rescue={lock:()=>false};window.saveData=async()=>true;window.renderStatStrip=()=>{};
          window.before=JSON.stringify(data);
        """)
        page.add_script_tag(content=errors+'\n'+plan)
        page.evaluate('errorsView()')
        page.select_option('#f-error-part','RC5');page.fill('#f-error-find','Repeated');page.click('#f-error-filter')
        assert 'Repeated example' in page.locator('#f-errors').inner_text()
        assert 'Other sample' not in page.locator('#f-errors').inner_text()
        page.click('#f-error-variant');assert page.evaluate('picked')==['a']
        page.evaluate('planner()')
        assert '예정 복습' in page.locator('#f-agenda').inner_text()
        assert '한도 초과' in page.locator('#f-agenda').inner_text()
        assert page.evaluate('JSON.stringify(data)===before')
        assert page.evaluate("""()=>{const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
          const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,64,64);const id=ctx.getImageData(0,0,64,64);
          const r=NoahOCRReview.rectify(id.data,64,64,[{x:4,y:1},{x:60,y:4},{x:55,y:60},{x:1,y:56}]);const out=document.createElement('canvas');out.width=r.width;out.height=r.height;out.getContext('2d').putImageData(new ImageData(r.pixels,r.width,r.height),0,0);
          return out.width>50&&out.height>50&&out.getContext('2d').getImageData(0,0,1,1).data[0]===255;}""")
        page.close()
    browser.close()
print('Priority bundle: actual error-note navigation, variant handoff, planner and canvas tested at mobile/desktop width with synthetic records')
