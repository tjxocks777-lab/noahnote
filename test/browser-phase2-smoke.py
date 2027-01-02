"""Synthetic UI smoke; no real data or external AI requests."""
import os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
import quiet_noah
root=Path(__file__).resolve().parents[1]
src=(root/'noah-studio.js').read_text()
code=src[src.index('function verify(){'):src.index('function semantic(){')]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox'])
    for width in [390,1280]:
        page=browser.new_page(viewport={'width':width,'height':800})
        page.route('**/*',lambda r:r.abort())
        page.set_content('<main id="root"></main>')
        for file in ['noah-studio-core.js','noah-pro-core.js','noah-variant-core.js','noah-tutor-evidence.js']:
            page.add_script_tag(path=str(root/file))
        page.add_script_tag(content="""
        const C=NoahStudioCore,P=NoahProCore,D=id=>document.getElementById(id),E=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
        const B=(id,label)=>'<button id="'+id+'">'+label+'</button>',card=s=>'<section>'+s+'</section>',field=(id,label)=>'<label>'+label+'<input id="'+id+'"></label>',area=(id,label)=>'<label>'+label+'<textarea id="'+id+'"></textarea></label>',choices=(id,items,label)=>'<select id="'+id+'">'+items.map((x,i)=>'<option value="'+i+'">'+E(x.title)+'</option>').join('')+'</select>',stat='<p id="studio-status"></p>';
        const data={questions:[{id:'q',question:'Source question',answer:'A',choices:{A:'one',B:'two',C:'three',D:'four'},recall:[['2026-12-20',0],['2026-12-19',1]]}],notes:[{id:'n',title:'Selected source',content:'Source facts'}]};
        const currentSubject='A',allSubjects={A:data,B:{notes:[{id:'n2',title:'Other source',content:'DO NOT SEND'}],questions:[]}};
        let saved=[],pending,request;const today=()=> '2026-12-21',uid=()=> 'new-'+saved.length,safe=()=>true,guard=()=>{},confirm=()=>true;
        const show=(title,html)=>{D('root').innerHTML='<div id="screen">'+html+'</div>';return D('screen')},status=x=>D('studio-status').textContent=x;
        const action=(id,root,fn)=>D(id).onclick=async()=>{try{await fn()}catch(e){status(e.message)}};
        const invoke=(kind,prompt)=>{request=prompt;return new Promise(resolve=>pending=resolve)};
        const sharedCommitNote=async(owner,book,note,valid)=>{if(!valid())return false;saved.push(note);return true};
        const Voyage={close:()=>{}},openVariantGen=(items,opts)=>{window.variant={ids:items.map(q=>q.id),opts}};
        const before=JSON.stringify(data);
        """)
        page.add_script_tag(content=code)
        page.evaluate('textbook()')
        page.check('[data-material="0"]')
        page.click('#studio-run')
        assert page.evaluate("request.includes('Source facts')&&!request.includes('DO NOT SEND')")
        page.evaluate("pending({title:'Study book',sections:[{heading:'Concept',content:'Source facts',question:'What?',answer:'Answer',sources:[0]}]})")
        page.wait_for_selector('#studio-keep')
        assert 'Selected source' in page.locator('#studio-output').inner_text()
        assert not page.locator('#studio-output details').get_attribute('open')
        page.click('#studio-keep')
        assert page.evaluate("saved.length===1&&JSON.stringify(data)===before")
        page.evaluate('verify()')
        page.click('#studio-run')
        page.evaluate("pending({verdict:'uncertain',reason:'Need reference',proposal:'Proposed explanation'})")
        page.wait_for_selector('#studio-keep')
        page.evaluate("data.questions[0].answer='B'")
        page.click('#studio-keep')
        assert page.evaluate('saved.length===1')
        assert '변경' in page.locator('#studio-status').inner_text()
        page.evaluate("data.questions[0].answer='A';verify()")
        page.click('#studio-run')
        page.evaluate("pending({verdict:'conflict',reason:'Possible mismatch',proposal:'Proposed explanation'})")
        page.wait_for_selector('#studio-keep')
        page.click('#studio-keep')
        assert page.evaluate("saved.length===2&&JSON.stringify(data)===before")
        page.evaluate('sourceqa()')
        page.check('[data-qa-source="0"]')
        page.fill('#studio-qa-question','What are the source facts?')
        page.click('#studio-qa-run')
        assert page.evaluate("request.includes('Source facts')&&!request.includes('DO NOT SEND')")
        page.evaluate("pending({status:'supported',answer:'Source facts',citations:[{index:0,quote:'Source facts'}]})")
        page.wait_for_selector('#studio-qa-save')
        assert 'Selected source' in page.locator('#studio-output').inner_text()
        page.fill('#studio-qa-question','Changed question')
        assert page.locator('#studio-qa-save').count()==0
        page.click('#studio-qa-run')
        page.evaluate("pending({status:'supported',answer:'Invalid',citations:[{index:0,quote:'Fabricated quote'}]})")
        page.wait_for_function("document.getElementById('studio-status').textContent.includes('일치하지')")
        assert page.locator('#studio-qa-save').count()==0
        page.click('#studio-qa-run')
        page.evaluate("pending({status:'supported',answer:'Source facts',citations:[{index:0,quote:'Source facts'}]})")
        page.wait_for_selector('#studio-qa-save')
        page.click('#studio-qa-save')
        assert page.evaluate("saved.length===3&&JSON.stringify(data)===before")
        page.evaluate('difficulty()')
        page.select_option('#studio-level','hard')
        page.click('#studio-generate')
        assert page.evaluate("variant.ids[0]==='q'&&variant.opts.level==='hard'&&variant.opts.recheck===true")
        page.close()
    browser.close()
print('Second-priority study tools: source selection, AI response preview, stale-source rejection, separate durable save and variant handoff at mobile/desktop widths.')
