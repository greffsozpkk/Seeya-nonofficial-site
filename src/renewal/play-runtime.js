// Test-only presentation boundary. Gameplay and original CSS are preserved; links and storage are isolated.
(() => {
 'use strict';
 if(parent===window){document.getElementById('renewal-entry-style').disabled=true;return;}
 document.body.setAttribute('data-renewal-embedded','');
 const kind=document.body.dataset.renewalGame,style=document.getElementById('renewal-entry-style');
 const q=s=>document.querySelector(s);let scheduled=false,last='',entry=false;
 function fold(container,title,children){
  const nodes=children.filter(Boolean);if(!nodes.length)return;
  const box=document.createElement('details');box.className='rp-entry-fold';
  const summary=document.createElement('summary');summary.textContent=title;box.append(summary);
  nodes.forEach(n=>box.append(n));container.append(box);return box;
 }
 function compactEntry(node){
  if(node.dataset.rpCompact)return;node.dataset.rpCompact='true';
  if(kind==='exam'){
   const body=node.querySelector('.exam-welcome-body');
   body.querySelector('.exam-area-heading').textContent='어떤 기억을 펼쳐볼까요?';
   const selected=body.querySelector('[data-area][aria-pressed="true"]'),area=selected.querySelector('strong').textContent;
   const description={reunion:'다시 만난 씨야의 2026년 활동을 돌아봐요.',memory:'처음 씨야를 만났던 2006–2011년의 추억을 펼쳐요.',hard:'데뷔부터 재회까지, 씨야의 모든 시간을 만나봐요.'};
   body.querySelector('.exam-area-summary').textContent=description[selected.dataset.area]||area;
   body.querySelector('.exam-facts').innerHTML='<div>25문항</div><div>100점 만점</div><div>시간 제한 없음</div>';
   const name=body.querySelector('.exam-name-field');name.querySelector('label').innerHTML='닉네임 <small>선택</small>';name.querySelector('.exam-help').textContent='입력하지 않아도 시작할 수 있어요.';
   const native=body.querySelector('.exam-actions');native.classList.add('rp-native-actions');
   const start=document.createElement('button');start.type='button';start.className='rp-exam-start';start.textContent=area+' 시작하기 →';native.before(start);
   const format=document.createElement('label');format.className='rp-exam-format';format.textContent='문제 표시 방식';
   const select=document.createElement('select');select.setAttribute('aria-label','문제 표시 방식');select.innerHTML='<option value="paper">시험지형 · 한 번에 보기</option><option value="card">카드형 · 한 문제씩 보기</option>';format.append(select);
   start.onclick=()=>native.querySelector('[data-start="'+select.value+'"]').click();
   const pref=body.querySelector('.play-passport-pref,.play-passport');if(pref)fold(body,'다이어리 자동 저장',[pref.parentElement]);
   fold(body,'문제 표시·인쇄·풀이 안내',[format,...body.querySelectorAll(':scope > .exam-help'),body.querySelector('[data-print]')]);
  }else if(kind==='lyrics'){
   const pref=node.querySelector('.play-passport-pref,.play-passport');if(pref)fold(node,'다이어리 자동 저장',[pref.parentElement]);
  }else if(kind==='worldcup'&&node.classList.contains('wc-welcome')){
   const start=node.querySelector('.wc-start'),name=start.querySelector('.wc-name-field'),rounds=start.querySelector('fieldset');
   if(rounds&&name)start.insertBefore(rounds,name);
   const intro=node.querySelector('.wc-intro-copy');
   if(intro)fold(start,'후보 구성·멤버별 수록 안내',[...intro.querySelectorAll(':scope > p:not(.wc-label),.wc-member-summary')]);
  }
 }
 function update(){
  scheduled=false;
  const intro={lyrics:'#lyricLevelSelect',exam:'.exam-welcome',clinic:'.clinic-start',worldcup:'.wc-type-select,.wc-welcome'}[kind];
  const node=intro?q(intro):null;
  entry=!!node&&(kind!=='lyrics'||node.style.display!=='none');
  // Do not announce readiness until the original dynamic intro has mounted.
  if(!entry&&((kind==='clinic'&&!q('.clinic-question,.clinic-result,.clinic-review'))||(kind==='worldcup'&&!q('#worldcupApp button'))))return;
  style.disabled=!entry;document.body.toggleAttribute('data-renewal-entry',entry);
  if(entry)compactEntry(node);
  const opt=q('#wcJoinStats');if(entry&&opt&&!opt.dataset.previewDefault){opt.checked=false;opt.dataset.previewDefault='true';}
  const height=entry?Math.ceil(q('#app').offsetTop+q('#app').offsetHeight+32):0;
  const value=JSON.stringify({type:'renewal-game-state',entry,height});
  if(value!==last){last=value;parent.postMessage(JSON.parse(value),location.origin);}
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 new MutationObserver(queue).observe(document.getElementById('app'),{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
 new ResizeObserver(queue).observe(document.getElementById('app'));
 window.addEventListener('resize',queue);document.fonts.ready.then(queue);
 window.addEventListener('message',event=>{if(event.source!==parent||event.origin!==location.origin)return;if(event.data?.type==='renewal-open-storage'&&kind==='our-stage'){q('[data-action="storage"]')?.click();return;}if(event.data?.type!=='renewal-font')return;document.body.classList.toggle('rp-large-type',!!event.data.large);if(/^#[a-f\d]{3,8}$/i.test(event.data.surface||''))document.body.style.setProperty('--rp-surface',event.data.surface);queue();});
 // Keep navigation within the preview where a matching test page exists.
 document.addEventListener('click',event=>{const a=event.target.closest('a[href]');if(!a||a.target==='_blank')return;const url=new URL(a.href,location.href);if(url.origin!==location.origin)return;
  const routes={'/game/':'/renewal/test/play/','/game/test/':'/renewal/test/play/','/diary/':'/renewal/test/diary/','/':'/home/test/','/archive/':'/renewal/test/archive/','/music/':'/renewal/test/music/','/calendar/':'/renewal/test/calendar/'};
  const destination=routes[url.pathname]||(url.pathname.startsWith('/renewal/test/')?url.pathname:null);
  if(destination){event.preventDefault();parent.location.href=destination+url.search+url.hash;}
 });
 queue();
})();
