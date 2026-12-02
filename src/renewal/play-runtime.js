// Test-only presentation boundary. Gameplay scripts and their original CSS are reused byte for byte.
(() => {
 'use strict';
 if(parent===window){document.getElementById('renewal-entry-style').disabled=true;return;}
 const kind=document.body.dataset.renewalGame,style=document.getElementById('renewal-entry-style');
 const q=s=>document.querySelector(s);let scheduled=false,last='',entry=false;
 function update(){
  scheduled=false;
  const intro={lyrics:'#lyricLevelSelect',exam:'.exam-welcome',clinic:'.clinic-start',worldcup:'.wc-type-select,.wc-welcome'}[kind];
  const node=intro?q(intro):null;
  entry=!!node&&(kind!=='lyrics'||node.style.display!=='none');
  // Do not announce readiness until the original dynamic intro has mounted.
  if(!entry&&((kind==='clinic'&&!q('.clinic-question,.clinic-result,.clinic-review'))||(kind==='worldcup'&&!q('#worldcupApp button'))))return;
  style.disabled=!entry;document.body.toggleAttribute('data-renewal-entry',entry);
  const opt=q('#wcJoinStats');if(entry&&opt&&!opt.dataset.previewDefault){opt.checked=false;opt.dataset.previewDefault='true';}
  const height=entry?Math.ceil(q('#app').offsetTop+q('#app').offsetHeight+32):0;
  const value=JSON.stringify({type:'renewal-game-state',entry,height});
  if(value!==last){last=value;parent.postMessage(JSON.parse(value),location.origin);}
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 new MutationObserver(queue).observe(document.getElementById('app'),{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
 new ResizeObserver(queue).observe(document.getElementById('app'));
 window.addEventListener('resize',queue);document.fonts.ready.then(queue);
 window.addEventListener('message',event=>{if(event.source!==parent||event.origin!==location.origin)return;if(event.data?.type==='renewal-open-storage'&&kind==='our-stage'){q('[data-action="storage"]')?.click();return;}if(event.data?.type!=='renewal-font')return;document.body.classList.toggle('rp-large-type',!!event.data.large);queue();});
 // Keep navigation within the preview where a matching test page exists.
 document.addEventListener('click',event=>{const a=event.target.closest('a[href]');if(!a||a.target==='_blank')return;const url=new URL(a.href,location.href);if(url.origin!==location.origin)return;
  const routes={'/game/':'/renewal/test/play/','/game/test/':'/renewal/test/play/','/diary/':'/diary/','/':'/home/test/','/archive/':'/renewal/test/archive/','/music/':'/renewal/test/music/','/calendar/':'/renewal/test/calendar/'};
  if(routes[url.pathname]){event.preventDefault();parent.location.href=routes[url.pathname]+url.search+url.hash;}
 });
 queue();
})();
