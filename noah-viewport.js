/* Q — keep desktop and ordinary mobile browser scrolling unchanged. */
(function(){
  const root=document.documentElement, shell=document.getElementById('app-shell');
  const appleMobile=/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Mac/i.test(navigator.platform||'') && navigator.maxTouchPoints>1);
  const installed=appleMobile && (navigator.standalone===true || window.matchMedia('(display-mode: standalone)').matches);
  let sc=null;
  window.NoahViewport={
    scrollTo(y){if(sc && shell.style.display!=='none')sc.scrollTop=y;else window.scrollTo(0,y);},
    scrollY(){return sc && shell.style.display!=='none'?sc.scrollTop:window.scrollY;}
  };
  if(!installed || !shell)return;
  const wrap=shell.querySelector('.wrap'),nav=wrap?.querySelector('nav.tabs'),dock=shell.querySelector('.rc-dock');
  if(!wrap || !nav)return;
  root.classList.add('nn-ios-standalone');
  sc=document.createElement('div');sc.id='nn-app-scroll';
  shell.insertBefore(sc,wrap);sc.append(wrap);shell.append(nav);
  // Preserve the actual nav size (including user font scaling and home-indicator space).
  nav.style.zoom='var(--fs,1)';
  const probe=document.createElement('div');
  probe.setAttribute('aria-hidden','true');
  probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;width:0;height:env(safe-area-inset-top,0px);top:0';
  document.body.append(probe);
  let portrait=window.innerHeight>=window.innerWidth, keyboardPanel=null, bars=false;
  const panelSelector='#v-layer,#aipanel,#cz,#mm-editor,#note-editor';
  function updatePanel(panel){
    if(panel===keyboardPanel)return;
    keyboardPanel?.classList.toggle('nn-keyboard-panel',false);
    keyboardPanel=panel;
    keyboardPanel?.classList.toggle('nn-keyboard-panel',true);
  }
  function update(){
    const active=shell.style.display!=='none';
    root.classList.toggle('nn-app-active',active);
    const reported=probe.getBoundingClientRect().height;
    // Some installed iOS versions report zero with a translucent status bar.
    // Use a conservative fallback only when WebKit supplies no safe inset.
    const viewport=window.visualViewport, field=document.activeElement;
    const editable=!!field&&!field.disabled&&!field.readOnly&&((field.tagName==='INPUT'&&!['button','checkbox','radio','file','range','submit','reset','color','hidden'].includes(field.type))||field.tagName==='TEXTAREA'||field.isContentEditable===true);
    const layoutHeight=window.innerHeight;
    const height=viewport?.height;
    const valid=viewport&&Number.isFinite(height)&&height>0&&Math.abs((viewport.scale||1)-1)<.01;
    // A shifted visual viewport may hide the top as well as the bottom.
    const keyboard=active&&editable&&valid&&layoutHeight-height>120;
    const orientation=screen.orientation?.type;
    if(orientation?.startsWith('portrait'))portrait=true;
    else if(orientation?.startsWith('landscape'))portrait=false;
    else if(typeof window.orientation==='number'&&Number.isFinite(window.orientation))portrait=Math.abs(window.orientation)%180===0;
    else if(!keyboard)portrait=window.innerHeight>=window.innerWidth;
    const phone=/iPhone|iPod/i.test(navigator.userAgent);
    const tall=phone&&Math.max(screen.height,screen.width)>=812;
    const full=Math.max(screen.height,screen.width);
    // 다른 앱 안에서 열린 브라우저도 홈 화면 앱이라고 답할 때가 있다. 주소 줄과 아래 도구 줄만큼(140px 넘게) 짧으면
    // 화면이 상태 막대 밑으로 들어가지 않으므로 위를 비우지 않는다. 비우면 그 띠가 내용을 가린다 (v20261229-B)
    if(phone&&portrait&&!keyboard)bars=full-layoutHeight>140;
    root.style.setProperty('--nn-top-fallback',reported>0||bars?'0px':(portrait&&tall?'64px':'24px'));
    // 화면보다 짧게 잡힌 적이 있으면 계속 전체 높이를 요청한다. 되찾은 뒤에 풀면 다시 짧아진다.
    if(phone&&portrait&&!keyboard&&full-layoutHeight>20&&full-layoutHeight<=140)root.classList.toggle('nn-ios-short',true);
    root.style.setProperty('--nn-screen',portrait?full+'px':'0px');
    const top=keyboard?Math.min(layoutHeight, Math.max(0,Number.isFinite(viewport.offsetTop)?viewport.offsetTop:0)):0;
    const bottom=keyboard?Math.min(layoutHeight,top+height):layoutHeight;
    const inset=keyboard?Math.max(0,Math.round(layoutHeight-bottom)):0;
    root.classList.toggle('nn-ios-keyboard',!!keyboard);
    root.style.setProperty('--nn-keyboard-inset',inset+'px');
    root.style.setProperty('--nn-vv-top',Math.round(top)+'px');
    root.style.setProperty('--nn-vv-height',Math.max(0,Math.floor(bottom-top))+'px');
    updatePanel(keyboard?field.closest?.(panelSelector)||null:null);
    if(!active)return;
    const hidden=document.body.classList.contains('rv-hide-tabs');
    const h=(hidden?dock:nav)?.getBoundingClientRect().height||0;
    root.style.setProperty('--nn-dock-height',h>0?Math.ceil(h)+'px':'env(safe-area-inset-bottom,0px)');
    if(keyboard&&sc.contains?.(field)&&typeof field.getBoundingClientRect==='function'){
      const r=field.getBoundingClientRect(),bounds=sc.getBoundingClientRect();
      const visibleTop=Math.max(bounds.top,top)+8,visibleBottom=Math.min(bounds.bottom,bottom)-12;
      if(visibleBottom<=visibleTop)return;
      if(r.bottom-r.top>visibleBottom-visibleTop){
        // Do not bounce between the top and bottom of a tall editable region.
        if(r.top>visibleTop||r.bottom<visibleTop)sc.scrollTop+=r.top-visibleTop;
      }else if(r.bottom>visibleBottom)sc.scrollTop+=r.bottom-visibleBottom;
      else if(r.top<visibleTop)sc.scrollTop-=visibleTop-r.top;
    }
  }
  const observer=new MutationObserver(update);
  observer.observe(shell,{attributes:true,attributeFilter:['style']});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  if(window.ResizeObserver){const ro=new ResizeObserver(update);ro.observe(nav);if(dock)ro.observe(dock);}
  window.addEventListener('resize',update,{passive:true});
  window.addEventListener('orientationchange',update,{passive:true});
  window.addEventListener('pageshow',update);
  if(window.visualViewport){window.visualViewport.addEventListener('resize',update,{passive:true});window.visualViewport.addEventListener('scroll',update,{passive:true});}
  window.addEventListener('focusin',update);
  window.addEventListener('focusout',()=>setTimeout(update,0));
  update();
})();
