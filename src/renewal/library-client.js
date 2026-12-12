'use strict';
require('../client/stages').initStages();
require('../client/live');
(() => {
 const dialog=document.getElementById('rlChantDialog');
 if(dialog){
  const data=JSON.parse(document.getElementById('rlChants').textContent);let index=0,trigger,startX;
  const draw=()=>{const x=data[index];document.getElementById('rlChantTitle').textContent=x.title;const image=document.getElementById('rlChantImage');image.src='/'+x.image;image.alt=x.title+' 응원법';document.getElementById('rlChantOriginal').href='/'+x.image;const source=document.getElementById('rlChantSource');source.hidden=!x.source;if(x.source)source.href=x.source;else source.removeAttribute('href');document.getElementById('rlChantCount').textContent=`${index+1} / ${data.length}`;dialog.querySelector('.rl-image-scroll').scrollTo(0,0);};
  const move=step=>{index=(index+step+data.length)%data.length;draw();};
  document.querySelectorAll('[data-chant]').forEach(b=>b.addEventListener('click',()=>{trigger=b;index=Number(b.dataset.chant);draw();dialog.showModal();}));
  dialog.querySelector('[data-chant-close]').onclick=()=>dialog.close();
  dialog.querySelectorAll('[data-chant-step]').forEach(b=>b.onclick=()=>move(Number(b.dataset.chantStep)));
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}});
  dialog.addEventListener('close',()=>trigger?.focus());
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  const image=document.getElementById('rlChantImage');image.addEventListener('touchstart',e=>{startX=e.touches.length===1?e.touches[0].clientX:null;},{passive:true});image.addEventListener('touchend',e=>{if(startX!=null&&Math.abs(e.changedTouches[0].clientX-startX)>70)move(e.changedTouches[0].clientX<startX?1:-1);startX=null;},{passive:true});
 }
 const select=document.getElementById('rlMagazinePage'),reader=document.getElementById('rlMagazine');
 if(reader){
  const jump=id=>{document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'});select.value=id;};
  select.onchange=()=>{const id=select.value;history.replaceState(history.state,'',location.pathname+'#'+id);jump(id);};
  document.getElementById('rlMagazineZoom').onclick=e=>{const id=select.value,active=reader.classList.toggle('rl-magazine--zoom');e.currentTarget.setAttribute('aria-pressed',String(active));e.currentTarget.textContent=active?'화면에 맞추기':'크게 보기';jump(id);};
  if(/^#page-\d+$/.test(location.hash))select.value=location.hash.slice(1);
 }
})();
