(() => {
 'use strict';
 const saved=key=>{try{const x=JSON.parse(localStorage.getItem(key));return x&&typeof x==='object'?x:null;}catch{return null;}};
 const stage=saved('seeya-our-stage-public-v1');
 const resume=document.getElementById('rpContinue');if(resume&&stage?.version)resume.hidden=false;
 const host=document.querySelector('[data-game]');if(!host)return;
 const frame=document.getElementById('rpRuntime'),loading=document.getElementById('rpLoading'),error=document.getElementById('rpError'),launch=document.getElementById('rpLaunch');
 const runtimeUrl=()=>{const u=new URL(frame.dataset.src,location.origin);u.search=location.search;u.hash=location.hash;return u.href;};
 const direct=!!launch;let ready=false,armed=!direct,timer,command=null;
 document.title=host.querySelector('h1').textContent+' · SEEYA PLAY';
 const crumb=document.querySelector('[data-page-label]');if(crumb)crumb.textContent='SEEYA PLAY / '+host.querySelector('h1').textContent;
 const record=host.dataset.game==='our-stage'?stage:saved('seeya-my-concert-test-v1');
 if(direct&&record){document.getElementById('rpSaved').hidden=false;launch.textContent=host.dataset.game==='our-stage'?'이어서 연습실로':'이어서 콘서트 만들기';}
 function timeout(){clearTimeout(timer);timer=setTimeout(()=>{if(!ready){loading.hidden=true;error.hidden=false;}},20000);}
 if(!direct)timeout();
 document.getElementById('rpRetry').addEventListener('click',()=>{ready=false;error.hidden=true;loading.hidden=false;frame.src=runtimeUrl();timeout();});
 function frameBounds(){
  const top=document.querySelector('.sa-topbar'),bottom=document.querySelector('.sa-tabbar');
  document.body.style.setProperty('--rp-frame-top',Math.ceil(top.getBoundingClientRect().height)+'px');
  document.body.style.setProperty('--rp-frame-bottom',Math.ceil(bottom.getBoundingClientRect().height)+'px');
 }
 const chromeObserver=new ResizeObserver(frameBounds);['.sa-topbar','.sa-tabbar'].forEach(s=>chromeObserver.observe(document.querySelector(s)));window.addEventListener('resize',frameBounds);
 function showGame(){const entering=!document.body.classList.contains('rp-playing');frame.hidden=false;document.body.classList.add('rp-playing');if(entering)window.scrollTo(0,0);frameBounds();frame.title=host.querySelector('h1').textContent+' · 게임과 결과';}
 function openGame(storage=false){armed=true;command=storage?'storage':null;if(ready){showGame();if(command)frame.contentWindow.postMessage({type:'renewal-open-storage'},location.origin);}else{loading.hidden=false;launch.disabled=true;launch.textContent='불러오는 중…';frame.src=runtimeUrl();timeout();}}
 launch?.addEventListener('click',()=>openGame());document.getElementById('rpStorage')?.addEventListener('click',()=>openGame(true));
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.type!=='renewal-game-state')return;
  const data=event.data,first=!ready,wasPlaying=document.body.classList.contains('rp-playing');ready=true;clearTimeout(timer);loading.hidden=true;error.hidden=true;
  if(data.entry){document.body.classList.remove('rp-playing');frame.style.height=Math.min(30000,Math.max(200,Number(data.height)||700))+'px';frame.title=host.querySelector('h1').textContent+' 시작 설정';if(first||wasPlaying)window.scrollTo(0,0);}
  else if(armed){showGame();if(command){frame.contentWindow.postMessage({type:'renewal-open-storage'},location.origin);command=null;}}
 });
 const syncFont=()=>frame.contentWindow?.postMessage({type:'renewal-font',surface:getComputedStyle(document.documentElement).getPropertyValue('--surface-soft').trim(),large:document.documentElement.classList.contains('sa-large-type')},location.origin);
 new MutationObserver(syncFont).observe(document.documentElement,{attributes:true,attributeFilter:['class']});frame.addEventListener('load',syncFont);
 if(!direct)frame.src=runtimeUrl();
 else if(host.dataset.game==='my-concert'&&new URLSearchParams(location.search).has('concert'))openGame();
})();
