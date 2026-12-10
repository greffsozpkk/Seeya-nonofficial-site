'use strict';
const {EVENT,STORAGE_KEY,koreaDay,active,suppressed}=require('./home-event');
function initHomeEvent(doc=document,win=window,now=()=>new Date()){
 const dialog=doc.getElementById('homeEvent');
 if(!dialog||typeof dialog.showModal!=='function'||!active(now()))return;
 let memory=null,timer;
 const saved=()=>{try{return win.localStorage.getItem(STORAGE_KEY)||memory;}catch{return memory;}};
 if(suppressed(saved(),now()))return;
 const cleanup=()=>{win.clearTimeout(timer);doc.documentElement.classList.remove('sa-home-event-open');};
 const close=()=>{if(dialog.open)dialog.close();cleanup();};
 const expire=()=>{if(!active(now())||suppressed(saved(),now()))close();};
 for(const button of dialog.querySelectorAll('[data-event-dismiss]'))button.addEventListener('click',()=>{
  const mode=button.dataset.eventDismiss;
  if(mode==='today'||mode==='never'){
   memory=mode==='never'?'never':koreaDay(now());
   try{win.localStorage.setItem(STORAGE_KEY,memory);}catch{/* Closing still works with storage disabled. */}
  }
  close();
 });
 dialog.addEventListener('close',cleanup);
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 doc.addEventListener('visibilitychange',expire);
 win.addEventListener('pageshow',expire);
 win.addEventListener('storage',e=>{if(e.key===STORAGE_KEY||e.key===null)expire();});
 const tick=()=>{expire();if(dialog.open)timer=win.setTimeout(tick,Math.max(1,Math.min(60000,Date.parse(EVENT.end)-now().getTime())));};
 dialog.showModal();doc.documentElement.classList.add('sa-home-event-open');tick();
}
module.exports={initHomeEvent};
