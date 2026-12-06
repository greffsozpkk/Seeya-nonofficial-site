(function(){'use strict';const modules={"src/renewal/pages-client.js":function(module,exports,__require){
'use strict';
const {archiveFilter,pagination,recordRows,recordDetail,monthEvents,calendarGrid,agenda,eventDetail,calendar}=__require("src/renewal/model.js");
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
 const {refreshHomeDays,untilNextKoreaDay}=__require("src/renewal/home-days.js");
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

},
"src/renewal/model.js":function(module,exports,__require){
'use strict';
const calendar = __require("src/shared/calendar-data.js");
const types = __require("src/data/archive-types.json");
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
const href = (key, query = {}) => (key === 'home' ? '/home/test/' : `/renewal/test/${key}/`) + (Object.keys(query).length ? '?' + new URLSearchParams(query) : '');
const members = ['씨야', '남규리', '김연지', '이보람'];
const memberMatches = (list, member) => !member || member === 'all' || (member === '씨야' ? list.includes('씨야') || calendar.MEMBERS.every(m => list.includes(m)) : list.includes(member));
const external = (url, text, cls = 'sa-link') => /^(https?:\/\/|\/(?!\/))/.test(url || '') ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 4h6v6M20 4 10 14M10 4H4v16h16v-6"/></svg></a>` : '';
function archiveFilter(rows, state = {}) {
  const q = (state.q || '').trim().normalize('NFKC').toLocaleLowerCase('ko');
  const filtered = rows.filter(r => memberMatches(r.members || [], state.member) && (!state.type || r.type === state.type) && (!state.year || r.date.startsWith(state.year)) && (!state.from || r.date >= state.from) && (!state.to || r.date <= state.to) && (!q || [r.title, r.note, r.program, ...(r.members || []), ...(r.songs || []), r.source?.label].join(' ').normalize('NFKC').toLocaleLowerCase('ko').includes(q)));
  filtered.sort((a, b) => (state.sort === 'oldest' ? 1 : -1) * a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const pages = Math.max(1, Math.ceil(filtered.length / 8)), page = Math.min(pages, Math.max(1, Math.floor(Number(state.page)) || 1));
  return {total: filtered.length, pages, page, rows: filtered.slice((page - 1) * 8, page * 8)};
}
function pagination(page, pages) {
  return `<button class="sa-chip" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="이전 페이지">이전</button>${Array.from({length: Math.min(5, pages)}, (_, i) => i + Math.max(1, Math.min(page - 2, pages - 4))).map(p => `<button class="sa-chip" data-page="${p}" ${p === page ? 'aria-current="page"' : ''} aria-label="${p}페이지">${p}</button>`).join('')}<button class="sa-chip" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="다음 페이지">다음</button>`;
}
function recordRows(rows) {
  return rows.length ? rows.map(r => `<article class="sa-row"><time class="sa-row__date" datetime="${esc(r.date)}"><span>${esc(r.date.slice(0,4))}</span><strong>${esc(r.date.slice(5).replace('-', '.'))}</strong></time><div class="sa-row__body"><div class="sa-row__meta"><span class="sa-tag">${esc(types[r.type] || '기록')}</span><span class="sa-meta">${esc((r.members || []).join(' · '))}</span></div><h3 class="sa-row__title"><button class="sa-title-button" data-record-id="${esc(r.id)}">${esc(r.title)}</button></h3><p class="sa-row__source">${esc(r.source?.label || '')}</p></div><button class="sa-link sa-detail-link" data-record-id="${esc(r.id)}" aria-label="${esc(r.title)} 상세 보기">상세 보기</button></article>`).join('') : '<p class="sa-empty">찾는 기록이 없어요. 검색어나 필터를 바꿔 보세요.</p>';
}
function recordDetail(r) {
  const basis = {broadcast:'방송일',event:'행사일',release:'발매일',recording:'녹화일','video-published':'영상 게시일',published:'게시일'};
  return `<p class="sa-eyebrow">${esc(types[r.type] || 'ARCHIVE')}</p><h2 class="sa-h2" id="detail-title">${esc(r.title)}</h2><p class="sa-meta">${esc(r.date)} · ${esc(basis[r.dateBasis] || '기록 날짜')}${r.dateStatus !== 'confirmed' ? ' · 날짜 확인 중' : ''}</p><p>${esc((r.members || []).join(' · '))}</p>${r.note ? `<p class="sa-detail-note">${esc(r.note)}</p>` : ''}<div class="sa-detail-sources">${[r.source, ...(r.additionalSources || [])].filter(Boolean).map(s => external(s.url, s.label || '원본 보기', 'sa-btn sa-btn--secondary')).join('')}</div>`;
}
function monthEvents(events, month, member = 'all') {return calendar.occurrences(events, month).filter(e => memberMatches(e.members, member));}
function calendarGrid(events, month, selected, today) {
  const first = new Date(month + '-01T00:00:00Z'), days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate(), offset = first.getUTCDay();
  return ['일','월','화','수','목','금','토'].map(d => `<span class="sa-weekday">${d}</span>`).join('') + Array.from({length: Math.ceil((days + offset) / 7) * 7}, (_, i) => {
    const n = i - offset + 1;
    if (n < 1 || n > days) return '<div class="sa-day sa-day--outside" aria-hidden="true"></div>';
    const date = `${month}-${String(n).padStart(2,'0')}`, matches = events.filter(e => e.date <= date && (e.endDate || e.date) >= date);
    return `<div class="sa-day${date === today ? ' sa-day--today' : ''}${date === selected ? ' sa-day--selected' : ''}"><button class="sa-day-number" data-date="${date}" aria-label="${date}, 일정 ${matches.length}개" aria-pressed="${date === selected}">${n}${matches.length ? '<span class="sa-day-dot" aria-hidden="true"></span>' : ''}</button><div class="sa-day-events">${matches.slice(0, 3).map(e => `<button data-event-id="${esc(e.id)}" class="sa-day-event">${esc(e.time || '')} ${esc(e.title)}</button>`).join('')}${matches.length > 3 ? `<button data-date="${date}" class="sa-day-event">+${matches.length - 3}개 더 보기</button>` : ''}</div></div>`;
  }).join('');
}
function agenda(events, date) {
  const rows = events.filter(e => !date || e.date <= date && (e.endDate || e.date) >= date).sort((a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  return rows.length ? rows.map(e => `<article class="sa-agenda-row"><time datetime="${esc(e.date)}">${esc(e.date.slice(5).replace('-', '.'))}<small>${esc(calendar.timeText(e))}</small></time><div><span class="sa-tag">${esc(calendar.TYPES[e.type])}</span><h3><button class="sa-title-button" data-event-id="${esc(e.id)}">${esc(e.title)}</button></h3><p class="sa-meta">${esc(e.members.join(' · '))}${e.venue ? ' · ' + esc(e.venue) : ''}${e.state !== 'confirmed' ? ' · ' + calendar.stateText(e) : ''}</p></div><button class="sa-link sa-detail-link" data-event-id="${esc(e.id)}" aria-label="${esc(e.title)} 상세 보기">상세 보기</button></article>`).join('') : '<p class="sa-empty">등록된 일정이 없어요. 다른 날짜도 살펴보세요.</p>';
}
function eventDetail(e) {return `<p class="sa-eyebrow">${esc(calendar.TYPES[e.type])} · ${esc(calendar.stateText(e))}</p><h2 class="sa-h2" id="detail-title">${esc(e.title)}</h2><p>${esc(e.date)}${e.endDate && e.endDate !== e.date ? ' ~ ' + esc(e.endDate) : ''} · ${esc(calendar.timeText(e))}</p><p class="sa-meta">${esc(e.members.join(' · '))}${e.venue ? '<br>' + esc(e.venue) : ''}</p><p class="sa-detail-note">${esc(e.note)}</p><div class="sa-detail-sources">${e.sources.map(s => external(s.url.replace(/^\/archive\//, '/renewal/test/archive/').replace(/^\/members\//, '/renewal/test/members/'), s.label, 'sa-btn sa-btn--secondary')).join('')}${e.recordIds.map(id => `<a class="sa-btn sa-btn--primary" href="${href('archive', {record:id})}">아카이브 기록 보기</a>`).join('')}</div>`;}
module.exports = {esc,json,href,external,members,types,calendar,archiveFilter,pagination,recordRows,recordDetail,monthEvents,calendarGrid,agenda,eventDetail};

},
"src/shared/calendar-data.js":function(module,exports,__require){
'use strict';
const MEMBERS=['남규리','김연지','이보람'];
const TYPES={performance:'공연·행사',broadcast:'방송·라디오',release:'발매',booking:'예매',anniversary:'기념일'};
function exactDate(value){return /^\d{4}-\d{2}-\d{2}$/.test(value||'')&&!Number.isNaN(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;}
function koreaDate(now=new Date()){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');}
function addDays(date,n){return new Date(Date.parse(date+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);}
function weekBounds(date){
 const day=new Date(date+'T00:00:00Z').getUTCDay();
 const weekStart=addDays(date,-((day+6)%7));
 return {weekStart,weekEnd:addDays(weekStart,6)};
}
function safeUrl(value){try{const u=new URL(value);return u.protocol==='https:'||u.protocol==='http:'?u.href:'';}catch{return '';}}
function buildEvents(rows){
 const groups=new Map();
 for(const row of rows){
  const c=row.calendar||{};
  if(row.hidden||c.enabled===false||!exactDate(row.date)||row.dateStatus!=='confirmed'||!(['event','broadcast','release','recording'].includes(row.dateBasis)||(row.dateBasis==='video-published'&&c.enabled===true)))continue;
  const type=c.type||({concert:'performance',event:'performance','music-show':'broadcast',radio:'broadcast',variety:'broadcast',album:'release'}[row.type]);
  if(!TYPES[type]||type==='anniversary')continue;
  if(c.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.time))throw Error('Invalid calendar time: '+row.id);
  if(c.endTime&&(!c.time||!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.endTime)))throw Error('Invalid calendar end time: '+row.id);
  const endDate=c.endDate||row.endDate||row.date;
  if(!exactDate(endDate)||endDate<row.date||(c.endTime&&endDate===row.date&&c.endTime<=c.time))throw Error('Invalid calendar end: '+row.id);
  const id='activity-'+(c.groupId||row.id);
  if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid calendar id: '+id);
  const state=c.state||({cancelled:'cancelled',changed:'changed'}[row.eventState])||'confirmed';
  if(!['confirmed','changed','cancelled','tentative'].includes(state))throw Error('Invalid calendar state: '+row.id);
  const event={...(c.boundariesOnly?{boundariesOnly:true}:{}),id,date:row.date,endDate,time:c.time||'',endTime:c.endTime||'',timeLabel:c.timeLabel||'',title:c.title||row.title.replace(/\s*출연 예정$/,' 출연'),type,members:row.members.filter(m=>MEMBERS.includes(m)),state,venue:row.venue||'',note:c.note??row.note??'',basis:row.dateBasis,recordIds:[row.id],sources:[row.source,...(row.additionalSources||[])].filter(s=>s&&safeUrl(s.url)).map(s=>({label:s.label||'관련 자료',url:safeUrl(s.url)})),updatedAt:row.updatedAt||row.addedAt||row.date,sequence:c.sequence||0};
  if(!Number.isInteger(event.sequence)||event.sequence<0)throw Error('Invalid calendar sequence: '+row.id);
  if(groups.has(id)){
   const first=groups.get(id);
   if(first.date!==event.date||first.time!==event.time||first.type!==event.type||first.state!==event.state)throw Error('Calendar group mismatch: '+id);
   first.recordIds.push(row.id);first.members=[...new Set([...first.members,...event.members])];
   first.sources=[...new Map([...first.sources,...event.sources].map(s=>[s.url,s])).values()];
   first.updatedAt=[first.updatedAt,event.updatedAt].sort().at(-1);first.sequence=Math.max(first.sequence,event.sequence);
  }else groups.set(id,event);
 }
 return [...groups.values()].flatMap(({boundariesOnly,...event})=>{
  if(!boundariesOnly||event.endDate===event.date)return [event];
  // Keep the original UID for the start so subscribed calendars update the old span.
  return [
   {...event,endDate:event.date,endTime:'',title:event.title+' · 시작'},
   {...event,id:event.id+'-end',date:event.endDate,time:event.endTime||'',endTime:'',title:event.title+' · 마감'}
  ];
 }).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.id.localeCompare(b.id));
}
function buildAnniversaries(members,albums,debut){
 const base={type:'anniversary',state:'confirmed',time:'',endTime:'',timeLabel:'',venue:'',recordIds:[],updatedAt:'2026-09-30',sequence:0,annual:true};
 const list=members.map((m,i)=>{const md=m.birthday.match(/(\d+)월\s*(\d+)일/);if(!md)throw Error('Invalid birthday');return {...base,id:'birthday-'+['gyuri','yeonji','boram'][i],date:'2006-'+md[1].padStart(2,'0')+'-'+md[2].padStart(2,'0'),title:m.name+' 생일',members:[m.name],note:'매년 함께 기념하는 생일입니다.',sources:[{label:'멤버 소개',url:'/members/'}]};});
 list.push({...base,id:'seeya-debut',date:addDays(debut.date,0).replace(/^2006/,'2007'),title:'씨야 데뷔 기념일',members:MEMBERS,note:'2006년 3월 12일 첫 방송 데뷔를 기념합니다.',sources:[{label:'데뷔 기록',url:'/archive/?record='+encodeURIComponent(debut.id)}]});
 albums.filter(a=>/ALBUM/.test(a.type)).forEach(a=>{const d=a.type.match(/(\d{4})\.(\d{2})\.(\d{2})/),key=new URL(a.url).searchParams.get('albumId');if(!d||!key)throw Error('Invalid anniversary album');const date=`${Number(d[1])+1}-${d[2]}-${d[3]}`;list.push({...base,id:'album-'+key,date,title:a.name+' 발매 기념일',members:MEMBERS,note:`${d[1]}년 ${Number(d[2])}월 ${Number(d[3])}일 발매된 씨야 앨범입니다.`,sources:[{label:'앨범 정보',url:a.url}]});});
 return list;
}
function occurrences(events,month){return events.map(e=>e.annual?{...e,date:month.slice(0,4)+e.date.slice(4),endDate:month.slice(0,4)+e.date.slice(4)}:e).filter(e=>exactDate(e.date)&&e.date.slice(0,7)<=month&&(e.endDate||e.date).slice(0,7)>=month&&(!e.annual||e.date>=events.find(x=>x.id===e.id).date));}
function filterEvents(events,{member='all',type='all',anniversaries=true}={}){return events.filter(e=>(anniversaries||!e.annual)&&(member==='all'||(member==='group'?MEMBERS.every(m=>e.members.includes(m)):e.members.includes(member)))&&(type==='all'||e.type===type));}
function timeText(e){return e.annual?'매년 기념':e.time?`${e.time}${e.endTime?'–'+e.endTime:''}${e.timeLabel?' · '+e.timeLabel:''}`:e.type==='release'?'발매일 · 시간 미정':'시간 미정';}
function stateText(e){return {cancelled:'취소',changed:'변경',confirmed:'확정',tentative:'확인 중'}[e.state];}
module.exports={weekBounds,MEMBERS,TYPES,exactDate,koreaDate,addDays,safeUrl,buildEvents,buildAnniversaries,occurrences,filterEvents,timeText,stateText};

},
"src/data/archive-types.json":function(module,exports,__require){
module.exports={"all":"전체","album":"앨범·음원","music-show":"음악방송·무대","concert":"공연","milestone":"주요 기록","event":"행사","variety":"예능","radio":"라디오","interview":"인터뷰","news":"기사","official":"공식","etc":"기타"};
},
"src/renewal/home-days.js":function(module,exports,__require){
'use strict';
const {exactDate,koreaDate}=__require("src/shared/calendar-data.js");
const DAY=86400000;
const milestones=[
 {label:'데뷔',date:'2006-03-12',note:'첫 방송'},
 // Public reunion announcement, not the March 30 single/fan meeting.
 // Source: https://www.khan.co.kr/article/202603121616001
 {label:'다시 함께',date:'2026-03-12',note:'재결합 공식 발표'}
];

// Count calendar dates in Korea, including the starting date as day one.
function daysSince(start,today=koreaDate()){
 if(!exactDate(start)||!exactDate(today))return null;
 return Math.max(0,Math.round((Date.parse(today+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/DAY)+1);
}
function untilNextKoreaDay(now=new Date()){
 const next=Date.parse(koreaDate(now)+'T00:00:00+09:00')+DAY;
 return Math.max(1000,next-now.getTime()+100);
}
function refreshHomeDays(root=document){
 const today=koreaDate();
 root.querySelectorAll('[data-home-day-start]').forEach(item=>{
  const days=daysSince(item.dataset.homeDayStart,today);
  if(days!==null)item.textContent=days.toLocaleString('ko-KR');
 });
}
function renderHomeDays(today=koreaDate()){
 return `<dl class="sa-home-days" aria-label="씨야와 함께한 시간 · 시작일을 1일째로 계산">${milestones.map(m=>`<div title="${m.date.replaceAll('-','.')} · ${m.note}"><dt>${m.label}</dt><dd><span class="sa-home-day-value"><strong data-home-day-start="${m.date}">${daysSince(m.date,today).toLocaleString('ko-KR')}</strong>일째</span><span class="sa-visually-hidden"> · <time datetime="${m.date}">${m.date.replaceAll('-','.')}</time> ${m.note} 기준</span></dd></div>`).join('')}</dl>`;
}
module.exports={daysSince,untilNextKoreaDay,refreshHomeDays,renderHomeDays};

}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/renewal/pages-client.js");})();