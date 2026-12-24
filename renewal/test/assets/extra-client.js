(function(){'use strict';const modules={"src/renewal/extra-client.js":function(module,exports,__require){
'use strict';
const {esc,external,pagination}=__require("src/renewal/model.js");
const screen=document.body.dataset.screen,$=id=>document.getElementById(id),data=JSON.parse($('renewal-extra-data')?.textContent||'{}');
const UI=window.RenewalUI;
let page=1,member='',sort='newest';
function pager(total,size){const count=Math.max(1,Math.ceil(total/size));page=Math.max(1,Math.min(page,count));$('extra-count').textContent=`${total.toLocaleString('ko-KR')}개 · ${page} / ${count} 페이지`;$('extra-pages').innerHTML=pagination(page,count);return (page-1)*size;}
let characters=screen==='gallery'&&new URL(location.href).searchParams.get('tab')==='characters';
let galleryRows=[];
function fanEmbedFailed(){
 $('fan-embed-notice').hidden=false;
 $('extra-results').classList.add('sa-embed-failed');
}
function renderFanEmbeds(){
 if(!window.instgrm?.Embeds?.process)return;
 try{window.instgrm.Embeds.process();}catch{fanEmbedFailed();}
}
function draw(){
 if(screen==='news'){
  const rows=__require("src/shared/latest-news.js")(member?data.groups[member]:Object.values(data.groups).flat());
  page=1;
  $('extra-pages').hidden=true;
  $('extra-count').textContent='최근 기사 '+rows.length+'개';
  $('news-check').textContent=data.statuses[member];$('extra-results').innerHTML=rows.map(r=>{const date=new Date(r.pubDate),label=Number.isNaN(date.getTime())?'날짜 확인 중':date.toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});return `<article class="sa-news-row"><time>${label}</time><div><p class="sa-eyebrow">${esc(r.source||'뉴스')}</p><h2>${external(r.link,r.title,'sa-news-link')}</h2></div></article>`;}).join('')||UI.empty('등록된 기사가 없어요','다른 멤버의 소식도 살펴보세요.');
 }
 if(screen==='gallery'){
  galleryRows=[...(characters?data.characters:data.photos)];if(!characters)galleryRows.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(a.order||999)-(b.order||999));if(sort==='oldest')galleryRows.reverse();
  const start=pager(galleryRows.length,8);$('extra-results').innerHTML=galleryRows.slice(start,start+8).map((p,i)=>`<article class="sa-photo-card"><button class="sa-photo-button" data-photo="${start+i}"><img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy"></button><h3>${esc(p.title)}</h3><p class="sa-meta">${esc(p.date||p.member||'씨야')}</p></article>`).join('')||UI.empty('등록된 사진이 없어요','다른 목록을 살펴보세요.','사진 목록 보기');
 }
 if(screen==='fans'){
  const {cards,PAGE_SIZE}=__require("src/shared/fan-gallery.js"),rows=data.posts.filter(p=>!member||p.label===member||p.label.includes(member));const start=pager(rows.length,PAGE_SIZE);
  $('extra-results').innerHTML=rows.length?cards(rows.slice(start,start+PAGE_SIZE)):UI.empty();
  renderFanEmbeds();
 }
 UI.ready('extra-results');
}
if(['news','gallery','fans'].includes(screen)){
 if(characters){document.querySelector('.sa-gallery-feature').hidden=true;document.querySelectorAll('.sa-music-tabs a').forEach((a,i)=>{a.removeAttribute('aria-current');if(i===1)a.setAttribute('aria-current','page');});}
 const query=new URL(location.href).searchParams;sort=query.get('sort')==='oldest'?'oldest':'newest';if($('gallery-sort'))$('gallery-sort').value=sort;member=query.get('member')||'';if(!['','씨야','남규리','김연지','이보람'].includes(member))member='';page=Math.max(1,Math.floor(Number(query.get('page')))||1);
 function selected(){document.querySelectorAll('[data-extra-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.extraMember===member)));}selected();UI.watch('extra-results',{reset:()=>{member='';page=1;sort='newest';selected();draw();url();},cards:screen!=='news'});
 if(screen==='fans')draw();
 else{UI.loading('extra-results');requestAnimationFrame(()=>{try{draw();}catch{UI.error('extra-results');}});}
 function url(){const u=new URL(location.href);u.searchParams.set('page',page);if(member)u.searchParams.set('member',member);else u.searchParams.delete('member');u.searchParams.set('sort',sort);history.replaceState(history.state,'',u);}
 $('extra-pages').onclick=e=>{const b=e.target.closest('[data-page]');if(!b||b.disabled)return;page=Number(b.dataset.page);draw();url();$('extra-count').scrollIntoView({block:'center'});};
 document.querySelectorAll('[data-extra-member]').forEach(b=>b.onclick=()=>{member=b.dataset.extraMember;page=1;selected();draw();url();});
 $('gallery-sort')?.addEventListener('change',e=>{sort=e.target.value;page=1;draw();url();});
}
if(screen==='gallery'){
 document.querySelectorAll('.sa-music-tabs a').forEach(a=>{if(new URL(a.href).pathname!==location.pathname)return;a.onclick=e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();characters=new URL(a.href).searchParams.get('tab')==='characters';page=1;UI.query({tab:characters?'characters':null,page:1});document.querySelector('.sa-gallery-feature').hidden=characters;document.querySelectorAll('.sa-music-tabs a').forEach(x=>{if(x===a)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});draw();};});
 const dialog=$('photo-viewer');let opener;
 function openPhoto(key){const row=key==='featured'?data.photos[0]:galleryRows[Number(key)];if(!row)return;dialog.querySelector('img').src=row.image;dialog.querySelector('img').alt=row.title;dialog.querySelector('figcaption').textContent=row.title;if(!dialog.open)dialog.showModal();}
 function closePhoto(){if(history.state?.renewalPhoto)history.back();else{UI.query({photo:null});dialog.close();}}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-photo]');if(!b)return;opener=b;const key=b.closest('.sa-gallery-feature')?'featured':b.dataset.photo,u=new URL(location.href);u.searchParams.set('photo',key);history.pushState({renewalPhoto:true},'',u);openPhoto(key);});
 dialog.querySelector('[data-photo-close]').onclick=closePhoto;
 dialog.addEventListener('cancel',e=>{e.preventDefault();closePhoto();});
 dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
 addEventListener('popstate',()=>{const key=new URLSearchParams(location.search).get('photo');if(key!==null)openPhoto(key);else dialog.close();});
 requestAnimationFrame(()=>{const key=new URLSearchParams(location.search).get('photo');if(key!==null)openPhoto(key);});
}
if(screen==='fans'){const script=document.createElement('script');script.src='https://www.instagram.com/embed.js';script.async=true;script.onerror=fanEmbedFailed;script.onload=()=>window.instgrm?.Embeds?.process?renderFanEmbeds():fanEmbedFailed();document.head.append(script);}
const tabs=[...document.querySelectorAll('[data-panel]')];
function panel(id){const selected=tabs.find(b=>b.dataset.panel===id)||tabs[0];if(!selected)return;tabs.forEach(b=>{b.setAttribute('aria-selected',String(b===selected));b.tabIndex=b===selected?0:-1;});document.querySelectorAll('[data-panel-body]').forEach(p=>p.hidden=p.id!==selected.dataset.panel);}
panel(new URLSearchParams(location.search).get('tab')||document.querySelector('[data-default-about-panel]')?.dataset.defaultAboutPanel);
if(screen==='about')__require("src/renewal/about-client.js");
tabs.forEach((b,i)=>{b.onclick=()=>{panel(b.dataset.panel);UI.query({tab:b.dataset.panel});};b.onkeydown=e=>{const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!delta&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();const next=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs[(i+delta+tabs.length)%tabs.length];next.click();next.focus();};});
$('term-search')?.addEventListener('input',e=>{const q=e.target.value.trim().normalize('NFKC').toLowerCase();let n=0;document.querySelectorAll('[data-term]').forEach(t=>{t.hidden=!t.dataset.term.normalize('NFKC').includes(q);if(!t.hidden)n++;});$('term-count').textContent=n+'개의 표현';UI.query({q:e.target.value});});
if($('term-search')){$('term-search').value=new URLSearchParams(location.search).get('q')||'';$('term-search').dispatchEvent(new Event('input'));}

},
"src/renewal/model.js":function(module,exports,__require){
'use strict';
const {chaptersFor}=__require("src/shared/stage-chapters.js");
const calendar = __require("src/shared/calendar-data.js");
const types = __require("src/data/archive-types.json");
// Preserve imported IDs while grouping both historical miscellaneous codes.
const archiveType = type => type === 'other' ? 'etc' : type;
const typeLabel = type => types[archiveType(type)] || '기록';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
const href = (key, query = {}) => (key === 'home' ? '/home/test/' : `/renewal/test/${key}/`) + (Object.keys(query).length ? '?' + new URLSearchParams(query) : '');
const members = ['씨야', '남규리', '김연지', '이보람'];
const memberMatches = (list, member) => !member || member === 'all' || (member === '씨야' ? list.includes('씨야') || calendar.MEMBERS.every(m => list.includes(m)) : list.includes(member));
const external = (url, text, cls = 'sa-link') => /^(https?:\/\/|\/(?!\/))/.test(url || '') ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 4h6v6M20 4 10 14M10 4H4v16h16v-6"/></svg></a>` : '';
function archiveFilter(rows, state = {}) {
  const q = (state.q || '').trim().normalize('NFKC').toLocaleLowerCase('ko');
  const filtered = rows.filter(r => memberMatches(r.members || [], state.member) && (!state.type || archiveType(r.type) === archiveType(state.type)) && (!state.year || r.date.startsWith(state.year)) && (!state.from || r.date >= state.from) && (!state.to || r.date <= state.to) && (!q || [r.title, r.note, r.program, ...(r.members || []), ...(r.songs || []), r.source?.label].join(' ').normalize('NFKC').toLocaleLowerCase('ko').includes(q)));
  filtered.sort((a, b) => (state.sort === 'oldest' ? 1 : -1) * a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const pages = Math.max(1, Math.ceil(filtered.length / 8)), page = Math.min(pages, Math.max(1, Math.floor(Number(state.page)) || 1));
  return {total: filtered.length, pages, page, rows: filtered.slice((page - 1) * 8, page * 8)};
}
function pagination(page, pages) {
  return `<button class="sa-chip" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="이전 페이지">이전</button>${Array.from({length: Math.min(5, pages)}, (_, i) => i + Math.max(1, Math.min(page - 2, pages - 4))).map(p => `<button class="sa-chip" data-page="${p}" ${p === page ? 'aria-current="page"' : ''} aria-label="${p}페이지">${p}</button>`).join('')}<button class="sa-chip" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="다음 페이지">다음</button>`;
}
function recordRows(rows) {
  return rows.length ? rows.map(r => `<article class="sa-row"><time class="sa-row__date" datetime="${esc(r.date)}"><span>${esc(r.date.slice(0,4))}</span><strong>${esc(r.date.slice(5).replace('-', '.'))}</strong></time><div class="sa-row__body"><div class="sa-row__meta"><span class="sa-tag">${esc(typeLabel(r.type))}</span><span class="sa-meta">${esc((r.members || []).join(' · '))}</span></div><h3 class="sa-row__title"><button class="sa-title-button" data-record-id="${esc(r.id)}">${esc(r.title)}</button></h3><p class="sa-row__source">${esc(r.source?.label || '')}</p></div><button class="sa-link sa-detail-link" data-record-id="${esc(r.id)}" aria-label="${esc(r.title)} 상세 보기">상세 보기</button></article>`).join('') : '<p class="sa-empty">찾는 기록이 없어요. 검색어나 필터를 바꿔 보세요.</p>';
}
function recordDetail(r,unavailable=new Set()) {
  const sources = [r.source, ...(r.additionalSources || [])].filter(Boolean);
  const missing = sources.filter(s=>unavailable.has(s.url));
  const notice = missing.length ? '<p class="sa-meta" role="note">원본이 내려간 자료예요.</p>' : '';
  const sourceLink = s => external(s.url, (s.label || '원본 보기')+
    (missing.includes(s) && missing.length<sources.length ? ' (내려감)' : ''), 'sa-btn sa-btn--secondary');
  const tracks = chaptersFor(r.source);
  const chapters = tracks.length ? '<details><summary>곡별 바로 듣기 · '+tracks.length+'곡</summary><div class="sa-detail-sources">'+tracks.map(c=>external(c.url,c.time+' '+c.title,'sa-btn sa-btn--secondary')).join('')+'</div></details>' : '';
  const basis = {broadcast:'방송일',event:'행사일',release:'발매일',recording:'녹화일','video-published':'영상 게시일',published:'게시일'};
  return `<p class="sa-eyebrow">${esc(typeLabel(r.type))}</p><h2 class="sa-h2" id="detail-title">${esc(r.title)}</h2><p class="sa-meta">${esc(r.date)} · ${esc(basis[r.dateBasis] || '기록 날짜')}${r.dateStatus !== 'confirmed' ? ' · 날짜 확인 중' : ''}</p><p>${esc((r.members || []).join(' · '))}</p>${r.note ? `<p class="sa-detail-note">${esc(r.note)}</p>` : ''}${chapters}${notice}<div class="sa-detail-sources">${sources.map(sourceLink).join('')}</div>`;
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
module.exports = {archiveType,typeLabel,esc,json,href,external,members,types,calendar,archiveFilter,pagination,recordRows,recordDetail,monthEvents,calendarGrid,agenda,eventDetail};

},
"src/shared/stage-chapters.js":function(module,exports,__require){
'use strict';
// Timestamps belong to a specific recording. Never reuse them for another camera.
function chaptersFor(source) {
 if (!Array.isArray(source?.chapters) || !/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(source.url)) return [];
 const pad = n => String(n).padStart(2, '0');
 return source.chapters.filter(c => c?.title && Number.isSafeInteger(c.start) && c.start >= 0)
  .map(({title,start}) => ({title, time:pad(Math.floor(start/60))+':'+pad(start%60), url:source.url+'&t='+start+'s'}));
}
module.exports={chaptersFor};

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
module.exports={"all":"전체","album":"앨범·음원","music-show":"음악방송·무대","concert":"공연","video":"영상","milestone":"주요 기록","event":"행사","variety":"예능","radio":"라디오","interview":"인터뷰","news":"기사","official":"공식","etc":"기타"};
},
"src/shared/latest-news.js":function(module,exports,__require){
'use strict';

// Keep the archive review pool intact. Limit only the public list, after deduplication.
module.exports = function latestNews(items) {
  const seen = new Set();
  return [...items]
    .sort((a,b) => (Date.parse(b.pubDate) || 0) - (Date.parse(a.pubDate) || 0))
    .filter(item => {
      const key = item.link || item.title;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0,7);
};

},
"src/shared/fan-gallery.js":function(module,exports,__require){
'use strict';
const PAGE_SIZE=6;
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function prepare(data){
 const accounts=new Map();
 for(const a of data.accounts){
  if(!/^[a-zA-Z0-9._]{1,30}$/.test(a.handle)||!a.name||accounts.has(a.handle))throw new Error('Invalid fan gallery account');
  accounts.set(a.handle,a);
 }
 const seen=new Set();
 return data.posts.map(p=>{
  if(!/^[A-Za-z0-9_-]+$/.test(p.id)||seen.has(p.id)||!accounts.has(p.account)||!p.label||!/^\d{4}-\d{2}-\d{2}$/.test(p.postedOn))throw new Error('Invalid fan gallery post: '+p.id);
  if(p.kind!==undefined&&!['post','reel'].includes(p.kind))throw new Error('Invalid fan gallery kind: '+p.id);
  seen.add(p.id);return {...p,accountName:accounts.get(p.account).name};
 }).sort((a,b)=>b.postedOn.localeCompare(a.postedOn));
}
function pageSlice(posts,requested){
 const totalPages=Math.max(1,Math.ceil(posts.length/PAGE_SIZE));
 const value=Number(requested);
 const page=Number.isSafeInteger(value)&&value>0?Math.min(value,totalPages):1;
 return {page,totalPages,items:posts.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE)};
}
function cards(items){return items.map(p=>{
 const url='https://www.instagram.com/'+(p.kind==='reel'?'reel':'p')+'/'+p.id+'/';
 const credit=p.accountName===p.account?'@'+escape(p.account):`${escape(p.accountName)}<span>@${escape(p.account)}</span>`;
 return `<article class="fan-photo-card"><h3>${escape(p.label)}</h3><p class="fan-photo-date">게시일 <time datetime="${p.postedOn}">${p.postedOn}</time></p><div class="fan-photo-embed"><blockquote class="instagram-media" data-instgrm-permalink="${url}" data-instgrm-version="14"><a href="${url}" target="_blank" rel="noopener noreferrer">Instagram에서 게시물 보기</a></blockquote></div><div class="fan-photo-credit"><a href="https://www.instagram.com/${p.account}/" target="_blank" rel="noopener noreferrer">${credit}</a><a href="${url}" target="_blank" rel="noopener noreferrer">원본 게시물 보기 ↗</a></div></article>`;
}).join('')||'<p class="fan-photo-empty">함께 간직할 사진을 기다리고 있어요.</p>';}
function pagination(page,totalPages){
 if(totalPages<=1)return '';
 return `<button type="button" data-fan-page="${page-1}"${page===1?' disabled':''}>이전</button><span>${page} / ${totalPages}</span><button type="button" data-fan-page="${page+1}"${page===totalPages?' disabled':''}>다음</button>`;
}
module.exports={PAGE_SIZE,prepare,pageSlice,cards,pagination};

},
"src/renewal/about-client.js":function(module,exports,__require){
'use strict';
document.querySelectorAll('[data-about-panel]').forEach(link=>link.addEventListener('click',event=>{
 event.preventDefault();const tab=document.querySelector('[data-panel="'+link.dataset.aboutPanel+'"]');tab?.click();tab?.focus();tab?.scrollIntoView({block:'center'});
}));
document.querySelectorAll('[data-feed]').forEach(button=>button.addEventListener('click',async()=>{
 const status=document.getElementById('rsCopyStatus');
 try{await navigator.clipboard.writeText('https://seeya-fanpage.com/calendar/'+button.dataset.feed+'.ics');status.textContent='구독 주소를 복사했어요.';}
 catch{status.textContent='복사하지 못했어요. 입력창의 주소를 선택해 복사해 주세요.';}
}));
const connect=document.getElementById('aboutPushConnect');
// The existing push service permits only this origin. Do not send local preview requests.
if(location.origin!=='https://seeya-fanpage.com'){
 connect.disabled=true;document.getElementById('aboutPushNote').textContent='알림 신청·변경은 seeya-fanpage.com에서 이용할 수 있어요. 아래에서 설정 항목과 설치·캘린더 구독 방법을 확인해 주세요.';
 const time=document.getElementById('pushTime');for(let minutes=0;minutes<1440;minutes+=30){const option=document.createElement('option');option.value=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');option.textContent=option.value;time.append(option);}time.value='09:00';
}else connect.addEventListener('click',()=>{
 connect.disabled=true;
 try{__require("src/client/notifications.js");connect.hidden=true;document.getElementById('aboutPushNote').textContent='아래에서 연결 상태와 알림 설정을 확인해 주세요.';}
 catch{connect.disabled=false;document.getElementById('aboutPushNote').textContent='설정을 불러오지 못했어요. 다시 눌러 주세요.';}
});

},
"src/client/notifications.js":function(module,exports,__require){
'use strict';
const API='https://seeya-notifications.seeya-push-test.workers.dev/api/';
const $=id=>document.getElementById('push'+id),storage='seeya-notifications-token-v1';
let token='',config,reg,sub,busy=false,selected,lastTime='09:00',lastTypes=1;
const typeInputs=[...$('Types').querySelectorAll('input')];
const types=()=>typeInputs.reduce((mask,input)=>mask|(input.checked?Number(input.value):0),0);
function setTypes(mask){for(const input of typeInputs)input.checked=!!(mask&Number(input.value));}
try{token=localStorage.getItem(storage)||'';}catch{}
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const supported=isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window&&(!ios||installed);
for(let m=0;m<1440;m+=30){const o=document.createElement('option');o.value=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');o.textContent=o.value;$('Time').append(o);}$('Time').value=lastTime;
function say(text,error=false){$('Status').textContent=text;$('Status').classList.toggle('error',error);}
function saveToken(value){token=value;try{if(value)localStorage.setItem(storage,value);else localStorage.removeItem(storage);}catch{throw Error('구독 연결을 저장하지 못했어요. 브라우저의 사이트 저장 공간을 허용해 주세요.');}}
function controls(){const connected=!!(sub&&token);$('Subscribe').hidden=connected;$('Subscribe').disabled=busy||!supported||!config;$('Time').disabled=busy||!supported||!config;$('Types').disabled=busy||!config;$('DailyWrap').hidden=!connected;$('Daily').disabled=busy;$('Unsubscribe').hidden=!sub&&!token;$('Unsubscribe').disabled=busy;$('Test').disabled=busy||!connected||!selected?.payload;$('Refresh').disabled=busy;}
async function api(path,data){const r=await fetch(API+path,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data||{}),signal:AbortSignal.timeout(15000)});const d=await r.json();if(!r.ok){if(r.status===401){token='';try{localStorage.removeItem(storage);}catch{}}throw Error(d.error||'알림 연결을 확인하지 못했어요.');}return d;}
async function action(fn){if(busy)return;busy=true;controls();try{await fn();}catch(e){say(e.name==='TimeoutError'?'연결이 늦어지고 있어요. 잠시 뒤 다시 확인해 주세요.':e instanceof TypeError?'알림 서버에 연결하지 못했어요. 인터넷 연결을 확인한 뒤 다시 눌러 주세요.':e.message,true);}finally{busy=false;controls();}}
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
async function loadPreview(){
 selected=null;$('Title').textContent='선택한 알림을 확인하고 있어요.';$('Body').textContent='';$('PreviewNote').textContent='';
 const r=await fetch(API+'config?types='+types(),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('알림 서버에 연결하지 못했어요. 잠시 뒤 다시 확인해 주세요.');config=await r.json();
 selected=config.previews.find(p=>p.key==='today'&&p.payload)||config.previews.find(p=>p.payload);
 $('Title').textContent=selected?.payload?.title||'선택한 종류에 해당하는 오늘 일정이 없어요.';$('Body').textContent=selected?.payload?.body||'';$('PreviewNote').textContent=selected?.key==='today'?'선택한 종류에 해당하는 오늘 일정과 기념일이에요.':selected?'오늘은 선택한 알림이 없어 '+selected.date+'의 실제 일정을 예시로 보여드려요.':'선택한 종류에 해당하는 내용이 없는 날에는 알림을 보내지 않아요.';$('Link').href=selected?.payload?.url||'/calendar/';

}
async function refresh(){
 $('Install').hidden=!ios||!!installed;$('Environment').textContent=ios&&!installed?'아이폰은 홈 화면에 추가한 앱에서 신청할 수 있어요.':!supported?'이 환경에서는 웹 푸시를 지원하지 않아요. 지원하는 브라우저나 설치한 웹 앱에서 확인해 주세요.':Notification.permission==='denied'?'알림이 차단되어 있어요. 기기 또는 브라우저 설정에서 씨야 아카이브의 알림을 허용해 주세요.':'원할 때만 알림을 신청하고, 언제든 해제할 수 있어요.';

 if(supported){reg=await navigator.serviceWorker.register('/about/notifications/sw.js',{scope:'/about/notifications/',updateViaCache:'none'});if(!reg.active)await new Promise((resolve,reject)=>{const worker=reg.installing||reg.waiting,timer=setTimeout(()=>reject(Error('알림 준비가 늦어져요. 잠시 뒤 다시 확인해 주세요.')),15000);function check(){if(reg.active||worker?.state==='activated'){clearTimeout(timer);resolve();}else if(worker?.state==='redundant'){clearTimeout(timer);reject(Error('알림 준비에 실패했어요.'));}}worker?.addEventListener('statechange',check);check();});sub=await reg.pushManager.getSubscription();}
 if(sub&&token){const d=await api('status');$('Daily').checked=d.daily;lastTime=d.dailyTime;$('Time').value=lastTime;lastTypes=d.types??1;setTypes(lastTypes);say(d.expired?'알림 연결이 만료됐어요. 해제 후 다시 신청해 주세요.':d.lastResult||(d.daily?'선택한 알림이 있는 날 '+lastTime+'에 알려드릴게요.':'자동 알림이 일시 중지되어 있어요.'),d.expired);}else say('받을 종류와 시간을 고른 뒤 알림을 신청해 주세요.');
 await loadPreview();
}
$('Subscribe').onclick=()=>action(async()=>{
 say('기기의 알림 허용 창에서 허용을 선택해 주세요.');const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('알림이 허용되지 않았어요. 기기·브라우저 설정에서 변경할 수 있어요.');
 if(!reg?.active)throw Error('알림을 준비 중이에요. 잠시 뒤 다시 눌러주세요.');if(sub&&!token){await sub.unsubscribe();sub=null;}
 sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(config.publicKey)});const d=await api('subscribe',{subscription:sub.toJSON()});saveToken(d.token);
 await api('daily',{enabled:true,time:$('Time').value,types:types()});lastTypes=types();lastTime=$('Time').value;$('Daily').checked=true;say('신청했어요. 선택한 알림이 있는 날 '+lastTime+'에 알려드릴게요. 테스트 알림도 받아보세요.');
});
$('Unsubscribe').onclick=()=>action(async()=>{if(token){try{await api('unsubscribe');}catch(e){if(token)throw e;}}if(sub)await sub.unsubscribe();sub=null;saveToken('');$('Daily').checked=false;say('이 기기의 알림 신청과 서버 구독 정보를 삭제했어요.');});
function preference(toggle){
 const chosen=types();if(!chosen){setTypes(lastTypes);say('알림 종류를 하나 이상 선택해 주세요. 잠시 끄려면 자동 알림 체크를 해제해 주세요.',true);return;}
 const enabled=$('Daily').checked;
 action(async()=>{
  try{if(token)await api('daily',{enabled,time:$('Time').value,types:chosen});}
  catch(e){if(toggle)$('Daily').checked=!enabled;$('Time').value=lastTime;setTypes(lastTypes);throw e;}
  lastTime=$('Time').value;lastTypes=chosen;
  say(!token?'종류와 시간을 선택했어요. 알림을 신청해 주세요.':enabled?'저장했어요. 선택한 알림이 있는 날 '+lastTime+'에 알려드릴게요.':'설정을 저장했어요. 자동 알림은 일시 중지되어 있어요.');
  await loadPreview();
 });
}
$('Time').onchange=()=>preference(false);$('Daily').onchange=()=>preference(true);$('Types').onchange=()=>preference(false);
$('Test').onclick=()=>action(async()=>{await api('test',{kind:'preview',ticket:selected.ticket});say('약 15초 뒤 위 미리보기 내용으로 보내요. 화면을 닫거나 잠가보세요.');});
$('Refresh').onclick=()=>action(refresh);window.addEventListener('pageshow',()=>{if(config&&!busy)action(refresh);});action(refresh);

}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/renewal/extra-client.js");})();