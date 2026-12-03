(function(){'use strict';const modules={"src/renewal/extra-client.js":function(module,exports,__require){
'use strict';
const {esc,external,pagination}=__require("src/renewal/model.js");
const screen=document.body.dataset.screen,$=id=>document.getElementById(id),data=JSON.parse($('renewal-extra-data')?.textContent||'{}');
const UI=window.RenewalUI;
let page=1,member='',sort='newest';
function pager(total,size){const count=Math.max(1,Math.ceil(total/size));page=Math.max(1,Math.min(page,count));$('extra-count').textContent=`${total.toLocaleString('ko-KR')}개 · ${page} / ${count} 페이지`;$('extra-pages').innerHTML=pagination(page,count);return (page-1)*size;}
let characters=screen==='gallery'&&new URL(location.href).searchParams.get('tab')==='characters';
let galleryRows=[];
function draw(){
 if(screen==='news'){
  const all=member?data.groups[member]:Object.values(data.groups).flat(),seen=new Set(),rows=all.filter(r=>{const k=r.link||r.title;if(seen.has(k))return false;seen.add(k);return true;}).sort((a,b)=>new Date(b.pubDate)-new Date(a.pubDate));
  const start=pager(rows.length,10);$('news-check').textContent=data.statuses[member||'씨야'];$('extra-results').innerHTML=rows.slice(start,start+10).map(r=>{const date=new Date(r.pubDate),label=Number.isNaN(date.getTime())?'날짜 확인 중':date.toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});return `<article class="sa-news-row"><time>${label}</time><div><p class="sa-eyebrow">${esc(r.source||'뉴스')}</p><h2>${external(r.link,r.title,'sa-news-link')}</h2></div></article>`;}).join('')||UI.empty('등록된 기사가 없어요','다른 멤버의 소식도 살펴보세요.');
 }
 if(screen==='gallery'){
  galleryRows=[...(characters?data.characters:data.photos)];if(!characters)galleryRows.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(a.order||999)-(b.order||999));if(sort==='oldest')galleryRows.reverse();
  const start=pager(galleryRows.length,8);$('extra-results').innerHTML=galleryRows.slice(start,start+8).map((p,i)=>`<article class="sa-photo-card"><button class="sa-photo-button" data-photo="${start+i}"><img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy"></button><h3>${esc(p.title)}</h3><p class="sa-meta">${esc(p.date||p.member||'씨야')}</p></article>`).join('')||UI.empty('등록된 사진이 없어요','다른 목록을 살펴보세요.','사진 목록 보기');
 }
 if(screen==='fans'){
  const {cards}=__require("src/shared/fan-gallery.js"),rows=data.posts.filter(p=>!member||p.label===member||p.label.includes(member));const start=pager(rows.length,6);$('extra-results').innerHTML=rows.length?cards(rows.slice(start,start+6)):UI.empty();window.instgrm?.Embeds?.process();
 }
 UI.ready('extra-results');
}
if(['news','gallery','fans'].includes(screen)){
 if(characters){document.querySelector('.sa-gallery-feature').hidden=true;document.querySelectorAll('.sa-music-tabs a').forEach((a,i)=>{a.removeAttribute('aria-current');if(i===1)a.setAttribute('aria-current','page');});}
 const query=new URL(location.href).searchParams;sort=query.get('sort')==='oldest'?'oldest':'newest';if($('gallery-sort'))$('gallery-sort').value=sort;member=query.get('member')||'';if(!['','씨야','남규리','김연지','이보람'].includes(member))member='';page=Math.max(1,Math.floor(Number(query.get('page')))||1);
 function selected(){document.querySelectorAll('[data-extra-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.extraMember===member)));}selected();UI.watch('extra-results',{reset:()=>{member='';page=1;sort='newest';selected();draw();url();},cards:screen!=='news'});UI.loading('extra-results');requestAnimationFrame(()=>{try{draw();}catch{UI.error('extra-results');}});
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
if(screen==='fans'){const script=document.createElement('script');script.src='https://www.instagram.com/embed.js';script.async=true;script.onload=()=>window.instgrm?.Embeds?.process();document.head.append(script);}
const tabs=[...document.querySelectorAll('[data-panel]')];
function panel(id){const selected=tabs.find(b=>b.dataset.panel===id)||tabs[0];if(!selected)return;tabs.forEach(b=>{b.setAttribute('aria-selected',String(b===selected));b.tabIndex=b===selected?0:-1;});document.querySelectorAll('[data-panel-body]').forEach(p=>p.hidden=p.id!==selected.dataset.panel);}
panel(new URLSearchParams(location.search).get('tab'));
tabs.forEach((b,i)=>{b.onclick=()=>{panel(b.dataset.panel);UI.query({tab:b.dataset.panel});};b.onkeydown=e=>{const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!delta&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();const next=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs[(i+delta+tabs.length)%tabs.length];next.click();next.focus();};});
$('term-search')?.addEventListener('input',e=>{const q=e.target.value.trim().normalize('NFKC').toLowerCase();let n=0;document.querySelectorAll('[data-term]').forEach(t=>{t.hidden=!t.dataset.term.normalize('NFKC').includes(q);if(!t.hidden)n++;});$('term-count').textContent=n+'개의 표현';UI.query({q:e.target.value});});
if($('term-search')){$('term-search').value=new URLSearchParams(location.search).get('q')||'';$('term-search').dispatchEvent(new Event('input'));}
if(screen==='recap'){
 let slide=0;const slides=[...document.querySelectorAll('[data-recap-slide]')];
 function show(n){slide=Math.max(0,Math.min(slides.length-1,n));slides.forEach((s,i)=>s.hidden=i!==slide);document.querySelectorAll('[data-recap-go]').forEach((b,i)=>{b.removeAttribute('aria-current');if(i===slide)b.setAttribute('aria-current','step');});$('recap-prev').disabled=slide===0;$('recap-next').disabled=slide===slides.length-1;$('recap-status').textContent=`${slide+1} / ${slides.length}`;UI.query({slide:slide+1});}
 show((Number(new URLSearchParams(location.search).get('slide'))||1)-1);
 $('recap-prev').onclick=()=>show(slide-1);$('recap-next').onclick=()=>show(slide+1);document.querySelectorAll('[data-recap-go]').forEach(b=>b.onclick=()=>show(Number(b.dataset.recapGo)));
 document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();show(slide+1);}if(e.key==='ArrowLeft'){e.preventDefault();show(slide-1);}});
 let down;const stage=document.querySelector('.sa-recap-stage');stage.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});stage.addEventListener('pointerup',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5)show(slide+(dx<0?1:-1));down=null;});stage.addEventListener('pointercancel',()=>down=null);
 $('recap-share').onclick=async()=>{const text='씨야와 함께한 2026년의 기록',url=location.href.split('#')[0];try{if(navigator.share)await navigator.share({title:'2026 SEEYA RECAP',text,url});else{await navigator.clipboard.writeText(url);$('recap-feedback').textContent='링크를 복사했어요. 로컬 주소는 같은 컴퓨터에서만 열 수 있어요.';}}catch(e){if(e.name!=='AbortError')$('recap-feedback').textContent='주소창의 링크를 복사해 주세요.';}};
 $('recap-save').onclick=async()=>{try{await document.fonts.ready;const c=document.createElement('canvas');c.width=1080;c.height=1350;const ctx=c.getContext('2d'),css=getComputedStyle(document.documentElement),ink=css.getPropertyValue('--plum-deep').trim(),paper=css.getPropertyValue('--surface-soft').trim();ctx.fillStyle=paper;ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle=css.getPropertyValue('--line-strong');ctx.lineWidth=3;ctx.strokeRect(40,40,1000,1270);ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='500 32px Outfit';ctx.fillText('2026 · SEEYA ARCHIVE',540,170);ctx.font='700 52px "Noto Sans KR"';ctx.fillText('올해도 씨야와 함께한 우리',540,290);const stats=[[data.total,'올해 날짜로 등록된 기록'],[data.fanCount,'팬의 공개 게시물'],[data.all,'전체 아카이브 기록']];stats.forEach(([n,label],i)=>{ctx.font='700 100px Outfit';ctx.fillText(n.toLocaleString('ko-KR'),540,490+i*230);ctx.font='400 30px "Noto Sans KR"';ctx.fillText(label,540,550+i*230);});ctx.font='400 25px "Noto Sans KR"';ctx.fillText(`${data.today} 기준 · 연말 전 중간 집계`,540,1170);ctx.fillText('재생·방문 통계가 아닌 아카이브 등록 기록 기준',540,1220);await new Promise(resolve=>c.toBlob(blob=>{if(!blob){$('recap-feedback').textContent='이미지를 만들지 못했어요. 다시 시도해 주세요.';resolve();return;}const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='seeya-recap-2026.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);$('recap-feedback').textContent='요약 이미지를 만들었어요. 저장된 파일을 확인해 주세요.';resolve();},'image/png'));}catch{$('recap-feedback').textContent='이미지를 만들지 못했어요. 다시 시도해 주세요.';}};
}

['recap-share','recap-save'].forEach(id=>{const b=$(id);if(b){const fn=b.onclick;b.onclick=()=>UI.busy(b,id==='recap-save'?'이미지 만드는 중…':'공유하는 중…',fn);}});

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

}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}__require("src/renewal/extra-client.js");})();