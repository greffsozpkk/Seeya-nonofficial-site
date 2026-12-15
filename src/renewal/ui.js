/* Shared feedback and navigation for renewal pages only. No game runtime imports. */
(() => {
 'use strict';
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const empty=(title='이 조건에 맞는 기록이 없어요',desc='검색어나 필터를 바꿔 보세요.',label='필터 초기화',action='reset')=>`<div class="sa-empty" role="status"><h3 class="sa-empty__title">${escape(title)}</h3><p class="sa-empty__desc">${escape(desc)}</p><button class="sa-btn sa-btn--secondary" data-state-action="${action}">${escape(label)}</button></div>`;
 const skeleton=(cards=false)=>`<div class="sa-loading${cards?' sa-loading--cards':''}" aria-busy="true" role="status"><span class="sa-visually-hidden">기록을 불러오는 중이에요.</span>${'<div class="sa-skeleton" aria-hidden="true"></div>'.repeat(3)}</div>`;
 const registry=new Map();
 function watch(id,{reset=()=>location.reload(),retry=()=>location.reload(),cards=false}={}) {
  const node=document.getElementById(id);if(!node)return;
  const exists=registry.has(id);registry.set(id,{node,reset,retry,cards});if(exists)return;
  node.addEventListener('click',e=>{const b=e.target.closest('[data-state-action]');if(!b)return;e.preventDefault();const current=registry.get(id);(b.dataset.stateAction==='retry'?current.retry:current.reset)();});
 }
 function loading(id){const item=registry.get(id);if(item){item.node.setAttribute('aria-busy','true');item.node.innerHTML=skeleton(item.cards);}}
 function ready(id){registry.get(id)?.node.removeAttribute('aria-busy');}
 function error(id,desc=navigator.onLine?'잠시 후 다시 시도해 주세요.':'인터넷 연결을 확인해 주세요.') {const item=registry.get(id);if(item){ready(id);item.node.innerHTML=empty('기록을 불러오지 못했어요',desc,'다시 시도','retry');}}
 async function busy(button,label,action){if(button.getAttribute('aria-busy')==='true')return;const old=button.innerHTML,disabled=button.disabled;button.disabled=true;button.setAttribute('aria-busy','true');button.innerHTML=`<span class="sa-spinner" aria-hidden="true"></span>${escape(label)}`;try{return await action();}finally{button.innerHTML=old;button.disabled=disabled;button.removeAttribute('aria-busy');}}
 function query(values){const u=new URL(location.href);Object.entries(values).forEach(([k,v])=>v==null||v===''?u.searchParams.delete(k):u.searchParams.set(k,v));history.replaceState(history.state,'',u);}
 let toastTimer;function toast(text){let n=document.getElementById('renewal-toast');if(!n){n=document.createElement('div');n.id='renewal-toast';n.className='sa-toast';n.setAttribute('role','status');document.body.append(n);}n.textContent=text;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,2000);}
 window.RenewalUI={empty,skeleton,watch,loading,ready,error,busy,query,toast};
 // A failed page bundle has a visible recovery path, even when its handlers never mount.
 const listId={archive:'archive-results',calendar:'calendar-agenda',news:'extra-results',gallery:'extra-results',fans:'extra-results',radio:'radioList',map:'mapList',diary:'passportApp'}[document.body.dataset.screen];
 if(listId){watch(listId,{cards:['gallery','fans'].includes(document.body.dataset.screen)});const node=document.getElementById(listId);if(node&&document.body.dataset.screen!=='fans')loading(listId);}
 // Only a failed first-party page controller can replace a loading list.
 addEventListener('error',e=>{
  if(!listId||!registry.get(listId)?.node.hasAttribute('aria-busy'))return;
  const src=e.target?.tagName==='SCRIPT'?e.target.src:e.filename;
  if(!src)return;
  const url=new URL(src,location.href);
  if(url.origin===location.origin&&/^\/(?:assets\/renewal|renewal\/test\/assets)\/[\w-]+-client\.js$/.test(url.pathname))error(listId);
 },true);
 document.addEventListener('click',e=>{const a=e.target.closest('a[aria-disabled="true"]');if(a)e.preventDefault();},true);
 // Tab bar routes replace the current tab; normal list/detail links retain browser history.
 document.querySelectorAll('.sa-tabbar a').forEach(a=>a.addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();location.replace(a.href);}));
 const scrollKey=()=>`seeya-renewal-scroll:${location.pathname}${location.search}${location.hash}`;
 addEventListener('pagehide',()=>{try{sessionStorage.setItem(scrollKey(),String(scrollY));}catch{}});
 addEventListener('pageshow',e=>{if(!e.persisted&&performance.getEntriesByType('navigation')[0]?.type==='back_forward'){let y=0;try{y=Number(sessionStorage.getItem(scrollKey()))||0;}catch{}requestAnimationFrame(()=>scrollTo(0,y));}});
 // Disabled reasons follow the control group, never inside a button.
 function reasons(){document.querySelectorAll('.sa-pagination,.radio-pagination,.pp-pagination,.sa-recap-controls').forEach(group=>{let note=group.querySelector('.sa-disabled-reason');const first=group.querySelector('button:first-child')?.disabled,last=[...group.querySelectorAll('button')].at(-1)?.disabled;const text=first&&last?'한 페이지만 있어요.':first?'첫 페이지예요.':last?'마지막 페이지예요.':'';if(text&&!note){note=document.createElement('p');note.className='sa-disabled-reason';group.append(note);}if(note&&note.textContent!==text)note.textContent=text;if(note)note.hidden=!text;});}
 let scheduled=false;new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;reasons();});}}).observe(document.getElementById('renewal-content'),{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});reasons();
})();
