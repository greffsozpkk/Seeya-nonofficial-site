(function(){'use strict';const modules={"src/renewal/client.js":function(module,exports,__require){
(() => {
  'use strict';
  __require("src/renewal/home-event-client.js").initHomeEvent();
 const {refreshHomeDays,untilNextKoreaDay}=__require("src/renewal/home-days.js");
 let dayTimer;
 const updateDays=()=>{clearTimeout(dayTimer);refreshHomeDays();dayTimer=setTimeout(updateDays,untilNextKoreaDay());};
 updateDays();
 addEventListener('pageshow',updateDays);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDays();});

  const items = JSON.parse(document.getElementById('renewal-navigation').textContent);
  const dialog = document.getElementById('renewal-menu');
  const openButtons = [...document.querySelectorAll('[data-menu-open]')];
  const fontButtons = [...document.querySelectorAll('[data-font-toggle]')];
  let opener;
  let focusContentAfterClose = false;
  function applyFont(large) {
    document.documentElement.classList.toggle('sa-large-type', large);
    fontButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(large));
      button.setAttribute('aria-label', large ? '기본 글자 크기로' : '글자 크게');
      const label = button.querySelector('span');
      if (label) label.textContent = large ? '기본 크기' : '글자 크게';
      else button.textContent = large ? '기본 크기' : '글자 크게';
    });
  }
  try { applyFont(localStorage.getItem('seeya-renewal-font-size') === 'large'); } catch { applyFont(false); }
  fontButtons.forEach(button => button.addEventListener('click', () => {
    const large = !document.documentElement.classList.contains('sa-large-type');
    applyFont(large);
    try { localStorage.setItem('seeya-renewal-font-size', large ? 'large' : 'normal'); } catch { /* Works without persistent storage, too. */ }
  }));
  openButtons.forEach(button => button.addEventListener('click', () => {
    if (dialog.open) return;
    opener = button;
    dialog.showModal();
    document.body.classList.add('sa-menu-open');
    openButtons.forEach(trigger => trigger.setAttribute('aria-expanded', 'true'));
    dialog.querySelector('[data-menu-close]').focus();
  }));
  function closeMenu() { if (dialog.open) dialog.close(); }
  dialog.querySelector('[data-menu-close]').addEventListener('click', closeMenu);
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) closeMenu();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('sa-menu-open');
    openButtons.forEach(button => button.setAttribute('aria-expanded', 'false'));
    if (focusContentAfterClose) document.getElementById('renewal-content').focus();
    else opener?.focus();
    focusContentAfterClose = false;
  });
  function selectScreen(key, moveFocus = false) {
    const selected = items.find(item => item.key === key) || ({stages:'곡별 무대',fanchant:'응원법',live:'라이브 도감'}[key] ? {key,label:{stages:'곡별 무대',fanchant:'응원법',live:'라이브 도감'}[key]} : items[0]);
    document.querySelectorAll('[data-nav-key]').forEach(link => {
      if (link.dataset.navKey === (['stages','fanchant','live'].includes(selected.key)?'music':selected.key)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.querySelector('[data-page-label]').textContent = selected.label;
    document.title = `${selected.label} | 씨야 아카이브`;
    const note = document.querySelector('.sa-preview-note');
    if (note && key && !document.body.dataset.screen) note.innerHTML = '<strong>' + selected.label + ' · 다음 단계 준비 중</strong><p>아직 새 본문을 연결하지 않은 메뉴예요. 왼쪽 또는 전체 메뉴에서 홈·기록 찾기·일정·멤버·히스토리·음악·라디오를 살펴보세요.</p>';
    const quickKeys = ['home', 'archive', 'calendar'];
    document.querySelector('.sa-tabbar button').classList.toggle('sa-tab-context', !quickKeys.includes(selected.key));
    if (moveFocus) document.getElementById('renewal-content').focus();
  }
  selectScreen(document.body.dataset.screen || new URL(location.href).searchParams.get('screen'));
  document.querySelectorAll('a[href^="/renewal/test/?screen="]').forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (document.body.dataset.screen) return;
    event.preventDefault();
    const url = new URL(link.href);
    history.replaceState(history.state, '', url);
    const menuWasOpen = dialog.open;
    focusContentAfterClose = menuWasOpen;
    closeMenu();
    selectScreen(url.searchParams.get('screen'), !menuWasOpen);
  }));
  addEventListener('popstate', () => { closeMenu(); selectScreen(document.body.dataset.screen || new URL(location.href).searchParams.get('screen')); });
  const form = document.getElementById('sample-search');
  if (!form) return;
  const search = form.elements.query;
  const member = form.elements.member;
  const records = [...document.querySelectorAll('[data-record]')];
  function filter() {
    const query = search.value.trim().normalize('NFKC').toLocaleLowerCase('ko');
    let count = 0;
    records.forEach(record => {
      const match = record.dataset.search.normalize('NFKC').toLocaleLowerCase('ko').includes(query) && (!member.value || record.dataset.members.split('|').includes(member.value));
      record.hidden = !match;
      if (match) count++;
    });
    document.getElementById('result-count').textContent = `${count}개 기록`;
    document.getElementById('sample-empty').hidden = count !== 0;
    document.querySelectorAll('[data-search-term]').forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.searchTerm === search.value.trim())));
  }
  form.addEventListener('submit', event => { event.preventDefault(); filter(); });
  member.addEventListener('change', filter);
  search.addEventListener('input', filter);
  document.querySelectorAll('[data-search-term]').forEach(chip => chip.addEventListener('click', () => { search.value = chip.dataset.searchTerm; filter(); }));
  document.getElementById('clear-search').addEventListener('click', () => { form.reset(); filter(); search.focus(); });
})();

},
"src/renewal/home-event-client.js":function(module,exports,__require){
'use strict';
const {EVENT,STORAGE_KEY,koreaDay,active,suppressed}=__require("src/renewal/home-event.js");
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

},
"src/renewal/home-event.js":function(module,exports,__require){
'use strict';
const EVENT={
 id:'gyuri-billboard-20261207',
 start:'2026-12-07T00:00:00+09:00',
 end:'2026-12-22T00:00:00+09:00',
 url:'https://www.instagram.com/p/DgZxjiQGR6V/'
};
const STORAGE_KEY='seeya-home-event:'+EVENT.id;
function koreaDay(date){return new Date(date.getTime()+9*60*60*1000).toISOString().slice(0,10);}
function active(date){const time=date.getTime();return Number.isFinite(time)&&time>=Date.parse(EVENT.start)&&time<Date.parse(EVENT.end);}
function suppressed(value,date){return value==='never'||value===koreaDay(date);}
function render(){return `<dialog class="sa-home-event" id="homeEvent" aria-labelledby="homeEventTitle" aria-describedby="homeEventPeriod">
 <button class="sa-icon-button sa-home-event-close" type="button" data-event-dismiss="close" aria-label="이벤트 안내 닫기" autofocus>×</button>
 <div class="sa-home-event-body"><p class="sa-eyebrow">NAM GYU RI · EVENT</p><p class="sa-home-event-song">첫눈이 뭐길래</p><h2 id="homeEventTitle">강남에서 만나는 남규리<br>전광판 인증 이벤트</h2><p class="sa-home-event-period" id="homeEventPeriod">2026.12.07 – 12.21</p>
 <p>서로 다른 전광판 9곳 이상에서 남규리를 찾아<br>인증샷을 남겨주세요.</p><p class="sa-meta">참여 방법과 선물 안내는 공식 공지에서 확인해 주세요.</p>
 <a class="sa-btn sa-btn--primary" href="${EVENT.url}" target="_blank" rel="noopener noreferrer">인스타그램 이벤트 보러 가기 ↗</a></div>
 <div class="sa-home-event-actions"><button type="button" data-event-dismiss="today">오늘 하루 보지 않기</button><button type="button" data-event-dismiss="never">다시 보지 않기</button></div>
</dialog>`;}
module.exports={EVENT,STORAGE_KEY,koreaDay,active,suppressed,render};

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

}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/renewal/client.js");})();