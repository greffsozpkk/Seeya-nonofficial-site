'use strict';
const {archiveFilter,pagination,recordRows,recordDetail,monthEvents,calendarGrid,agenda,eventDetail,calendar}=require('./model');
const $=id=>document.getElementById(id),screen=document.body.dataset.screen,UI=window.RenewalUI;
const payload=$('renewal-page-data'),dialog=$('renewal-detail');
let data={},opener,syncing=false;
try{data=payload?JSON.parse(payload.textContent):{};}catch{UI.error(screen==='archive'?'archive-results':'calendar-agenda');}
function openDetail(html,source){opener=source||document.activeElement;$('renewal-detail-body').innerHTML=html;if(!dialog.open)dialog.showModal();document.body.classList.add('sa-menu-open');dialog.querySelector('[data-detail-close]').focus();}
function hideDetail(){syncing=true;if(dialog.open)dialog.close();document.body.classList.remove('sa-menu-open');setTimeout(()=>syncing=false,0);}
if(dialog){dialog.querySelector('[data-detail-close]').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{const b=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close();});dialog.addEventListener('close',()=>{document.body.classList.remove('sa-menu-open');opener?.focus({preventScroll:true});});}
function initial(id,render){UI.loading(id);requestAnimationFrame(()=>{try{render();UI.ready(id);}catch{UI.error(id);}});}
if(screen==='archive'){
 const keys=['q','member','type','year','sort','page','from','to','record','view'];
 const read=()=>Object.fromEntries([...new URLSearchParams(location.search)].filter(([k])=>keys.includes(k)));
 let state=read();
 function save(push=false){const q=new URLSearchParams(Object.entries(state).filter(([,v])=>v&&v!=='newest'&&v!=='1'));const url=location.pathname+(q.size?'?'+q:'');history[push?'pushState':'replaceState'](push?{renewalDetail:true,scrollY}:history.state,'',url);}
 function render(){const r=archiveFilter(data.rows,state);state.page=String(r.page);$('archive-q').value=state.q||'';$('archive-type').value=state.type||'';$('archive-year').value=state.year||'';$('archive-sort').value=state.sort||'newest';document.querySelectorAll('[data-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.member===(state.member||''))));$('archive-count').textContent=`${r.total.toLocaleString('ko-KR')}개 기록${state.from||state.to?' · '+(state.from||'처음')+' ~ '+(state.to||'최근'):''}`;$('archive-results').innerHTML=r.total?recordRows(r.rows):UI.empty();$('archive-results').classList.toggle('sa-record-list--cards',state.view==='cards');document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===(state.view||'list'))));$('archive-pagination').innerHTML=pagination(r.page,r.pages);$('archive-page-status').textContent=`${r.page} / ${r.pages} 페이지`;UI.ready('archive-results');}
 function reset(){state={};render();save();}
 UI.watch('archive-results',{reset,retry:()=>{try{render();}catch{UI.error('archive-results');}}});
 function change(values){state={...state,...values,page:'1'};delete state.record;render();save();}
 function syncDetail(){const row=(data.details||data.rows).find(r=>r.id===state.record);if(row)openDetail(recordDetail(row));else hideDetail();}
 $('archive-search').onsubmit=e=>{e.preventDefault();change({q:$('archive-q').value.trim()});};['type','year','sort'].forEach(k=>$('archive-'+k).onchange=e=>change({[k]:e.target.value}));$('archive-reset').onclick=reset;
 document.addEventListener('click',e=>{const m=e.target.closest('[data-member]'),p=e.target.closest('[data-page]'),r=e.target.closest('[data-record-id]'),v=e.target.closest('[data-view]');if(m)change({member:m.dataset.member});if(p&&!p.disabled){state.page=p.dataset.page;render();save();$('archive-results').scrollIntoView({block:'start'});$('archive-pagination').querySelector('[aria-current]')?.focus({preventScroll:true});}if(r){const row=(data.details||data.rows).find(x=>x.id===r.dataset.recordId);if(row){state.record=row.id;save(true);openDetail(recordDetail(row),r);}}if(v){state.view=v.dataset.view;render();save();}});
 dialog.addEventListener('close',()=>{if(syncing||!state.record)return;if(history.state?.renewalDetail){history.back();}else{delete state.record;save();}});
 addEventListener('popstate',()=>{state=read();render();syncDetail();});initial('archive-results',()=>{render();syncDetail();});
}
if(screen==='calendar'){
 let month,selected,member,view,eventId;
 function read(){const q=new URLSearchParams(location.search);month=/^\d{4}-(0[1-9]|1[0-2])$/.test(q.get('month')||'')?q.get('month'):data.today.slice(0,7);selected=calendar.exactDate(q.get('date'))&&q.get('date').startsWith(month)?q.get('date'):month===data.today.slice(0,7)?data.today:'';if(q.get('date')==='all')selected='';member=q.get('member')||'';view=q.get('view')==='list'?'list':'calendar';eventId=q.get('event')||'';}
 function save(push=false){const q=new URLSearchParams({month,date:selected||'all',...(member?{member}:{}),...(view==='list'?{view}:{}),...(eventId?{event:eventId}:{})});history[push?'pushState':'replaceState'](push?{renewalDetail:true,scrollY}:history.state,'',location.pathname+'?'+q);}
 function render(){const rows=monthEvents(data.events,month,member);$('calendar-month').textContent=month.replace('-','.');$('calendar-grid').innerHTML=calendarGrid(rows,month,selected,data.today);$('calendar-grid').hidden=view==='list';$('agenda-title').textContent=(selected||month).replaceAll('-','.')+(selected?' 일정':' 전체 일정');const html=agenda(rows,selected);$('calendar-agenda').innerHTML=html.includes('class="sa-empty"')?UI.empty('등록된 일정이 없어요','다른 날짜나 멤버의 일정을 살펴보세요.','이번 달 전체 보기'):html;document.querySelectorAll('[data-calendar-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.calendarMember===member)));document.querySelectorAll('[data-calendar-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.calendarView===view)));UI.ready('calendar-agenda');}
 function syncDetail(){const r=monthEvents(data.events,month).find(r=>r.id===eventId);if(r)openDetail(eventDetail(r));else hideDetail();}
 function reset(){month=data.today.slice(0,7);member='';selected='';eventId='';render();save();}
 UI.watch('calendar-agenda',{reset});
 function move(n){const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);month=d.toISOString().slice(0,7);selected='';eventId='';render();save();}
 $('calendar-prev').onclick=()=>move(-1);$('calendar-next').onclick=()=>move(1);$('calendar-today').onclick=()=>{month=data.today.slice(0,7);selected=data.today;render();save();};$('calendar-all').onclick=()=>{selected='';render();save();};
 document.addEventListener('click',e=>{const d=e.target.closest('[data-date]'),f=e.target.closest('[data-calendar-member]'),v=e.target.closest('[data-calendar-view]'),event=e.target.closest('[data-event-id]');if(d){selected=d.dataset.date;render();save();$('calendar-grid').querySelector(`[data-date="${selected}"]`)?.focus({preventScroll:true});}if(f){member=f.dataset.calendarMember;render();save();}if(v){view=v.dataset.calendarView;if(view==='list')selected='';render();save();}if(event){const r=monthEvents(data.events,month).find(x=>x.id===event.dataset.eventId);if(r){eventId=r.id;save(true);openDetail(eventDetail(r),event);}}});
 dialog.addEventListener('close',()=>{if(syncing||!eventId)return;if(history.state?.renewalDetail)history.back();else{eventId='';save();}});
 addEventListener('popstate',()=>{read();render();syncDetail();});read();initial('calendar-agenda',()=>{render();syncDetail();});
}
if(screen==='music'){const cards=[...$('album-list').children],select=$('album-sort');select.value=new URLSearchParams(location.search).get('sort')==='oldest'?'oldest':'newest';const draw=()=>(select.value==='newest'?cards:[...cards].reverse()).forEach(c=>$('album-list').append(c));select.onchange=()=>{draw();UI.query({sort:select.value});};draw();}
if(screen==='history')document.querySelectorAll('.sa-history-nav a').forEach(a=>a.onclick=e=>{e.preventDefault();history.replaceState(history.state,'',a.hash);document.querySelector(a.hash)?.scrollIntoView({block:'start'});document.querySelectorAll('.sa-history-nav a').forEach(b=>b.toggleAttribute('aria-current',b===a));});
document.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{if(img.closest('.sa-member-photo')){img.src='/images/members/seeya-members-character.png';img.alt='씨야 멤버 일러스트 · 프로필 사진을 불러오지 못했어요';}else{img.classList.add('sa-image-unavailable');img.alt+=' · 이미지를 불러오지 못했어요';}},{once:true}));

if(screen==='home'){
 const {refreshHomeDays,untilNextKoreaDay}=require('./home-days');
 let dayTimer;
 const updateDays=()=>{clearTimeout(dayTimer);refreshHomeDays();dayTimer=setTimeout(updateDays,untilNextKoreaDay());};
 updateDays();
 addEventListener('pageshow',updateDays);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDays();});
 const tabs=[...document.querySelectorAll('[data-week-date]')];
 const choose=tab=>{tabs.forEach(b=>{const active=b===tab;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;$(b.getAttribute('aria-controls')).hidden=!active;});};
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>choose(tab));
  tab.addEventListener('keydown',e=>{
   const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
   if(!delta&&e.key!=='Home'&&e.key!=='End')return;
   e.preventDefault();const next=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs[(i+delta+tabs.length)%tabs.length];choose(next);next.focus({preventScroll:true});
  });
 });
}
