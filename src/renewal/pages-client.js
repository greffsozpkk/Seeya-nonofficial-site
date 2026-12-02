'use strict';
const {esc,archiveFilter,pagination,recordRows,recordDetail,monthEvents,calendarGrid,agenda,eventDetail,calendar} = require('./model');
const byId = id => document.getElementById(id), screen = document.body.dataset.screen;
const payload = byId('renewal-page-data');
const data = payload ? JSON.parse(payload.textContent) : {};
const dialog = byId('renewal-detail');
let opener;
function openDetail(html, source) {
  opener = source || document.activeElement;
  byId('renewal-detail-body').innerHTML = html;
  if (!dialog.open) dialog.showModal();
  document.body.classList.add('sa-menu-open');
  dialog.querySelector('[data-detail-close]').focus();
}
if (dialog) {
  dialog.querySelector('[data-detail-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {const b = dialog.getBoundingClientRect(); if (e.target === dialog && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) dialog.close();});
  dialog.addEventListener('close', () => {document.body.classList.remove('sa-menu-open'); opener?.focus();});
}
if (screen === 'archive') {
  const allowed = ['q','member','type','year','sort','page','from','to','record'];
  const read = () => Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => allowed.includes(k)));
  let state = read(), view = 'list';
  function updateUrl() {const query = new URLSearchParams(Object.entries(state).filter(([,v]) => v && v !== 'newest' && v !== '1')); history.pushState({},'',location.pathname + (query.size ? '?' + query : ''));}
  function render() {
    const result = archiveFilter(data.rows, state); state.page = String(result.page);
    byId('archive-q').value = state.q || ''; byId('archive-type').value = state.type || ''; byId('archive-year').value = state.year || ''; byId('archive-sort').value = state.sort || 'newest';
    document.querySelectorAll('[data-member]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.member === (state.member || ''))));
    byId('archive-count').textContent = `${result.total.toLocaleString('ko-KR')}개 기록${state.from || state.to ? ' · ' + (state.from || '처음') + ' ~ ' + (state.to || '최근') : ''}`;
    byId('archive-results').innerHTML = recordRows(result.rows);
    byId('archive-pagination').innerHTML = pagination(result.page,result.pages);
    byId('archive-page-status').textContent = `${result.page} / ${result.pages} 페이지`;
  }
  function change(values) {state = {...state,...values,page:'1'}; delete state.record; render(); updateUrl();}
  byId('archive-search').addEventListener('submit', e => {e.preventDefault(); change({q:byId('archive-q').value.trim()});});
  ['type','year','sort'].forEach(k => byId('archive-'+k).addEventListener('change',e => change({[k]:e.target.value})));
  byId('archive-reset').addEventListener('click',() => {state={}; render(); updateUrl();});
  document.addEventListener('click', e => {
    const member=e.target.closest('[data-member]'), page=e.target.closest('[data-page]'), record=e.target.closest('[data-record-id]'), toggle=e.target.closest('[data-view]');
    if(member) change({member:member.dataset.member});
    if(page && !page.disabled) {state.page=page.dataset.page; delete state.record; render(); updateUrl(); byId('archive-results').scrollIntoView({block:'start'}); byId('archive-pagination').querySelector('[aria-current]')?.focus({preventScroll:true});}
    if(record) {const row=(data.details||data.rows).find(r=>r.id===record.dataset.recordId); if(row) {state.record=row.id; updateUrl(); openDetail(recordDetail(row),record);}}
    if(toggle) {view=toggle.dataset.view; byId('archive-results').classList.toggle('sa-record-list--cards',view==='cards'); document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===toggle)));}
  });
  function openFromUrl() {const row=(data.details||data.rows).find(r=>r.id===state.record); if(row) openDetail(recordDetail(row)); else if(dialog.open) dialog.close();}
  dialog.addEventListener('close', () => {if(state.record) {delete state.record; const q=new URLSearchParams(Object.entries(state).filter(([,v])=>v));history.replaceState({},'',location.pathname+(q.size?'?'+q:''));}});
  addEventListener('popstate',()=>{state=read();render();openFromUrl();}); render(); openFromUrl();
}
if (screen === 'calendar') {
  let month, selected, member='', view='calendar';
  const read=()=>{const q=new URLSearchParams(location.search); month=/^\d{4}-(0[1-9]|1[0-2])$/.test(q.get('month')||'') ? q.get('month') : data.today.slice(0,7); selected=calendar.exactDate(q.get('date')) && q.get('date').startsWith(month) ? q.get('date') : month===data.today.slice(0,7)?data.today:''; member=q.get('member')||'';};
  function render() {
    const rows=monthEvents(data.events,month,member);
    byId('calendar-month').textContent=month.replace('-','.');
    byId('calendar-grid').innerHTML=calendarGrid(rows,month,selected,data.today);
    byId('calendar-grid').hidden=view==='list';
    byId('agenda-title').textContent=selected ? selected.replaceAll('-','.')+' 일정' : month.replace('-','.')+' 전체 일정';
    byId('calendar-agenda').innerHTML=agenda(rows,selected);
    document.querySelectorAll('[data-calendar-member]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.calendarMember===member)));
  }
  function save() {const q=new URLSearchParams({month,...(selected?{date:selected}:{}),...(member?{member}:{})});history.pushState({},'',location.pathname+'?'+q);}
  function move(delta) {const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);month=d.toISOString().slice(0,7);selected='';render();save();}
  byId('calendar-prev').addEventListener('click',()=>move(-1));byId('calendar-next').addEventListener('click',()=>move(1));
  byId('calendar-today').addEventListener('click',()=>{month=data.today.slice(0,7);selected=data.today;render();save();});
  byId('calendar-all').addEventListener('click',()=>{selected='';render();save();});
  document.addEventListener('click',e=>{
    const date=e.target.closest('[data-date]'), filter=e.target.closest('[data-calendar-member]'), toggle=e.target.closest('[data-calendar-view]'), event=e.target.closest('[data-event-id]');
    if(date) {selected=date.dataset.date;render();save(); byId('calendar-grid').querySelector(`[data-date="${selected}"]`)?.focus({preventScroll:true});}
    if(filter) {member=filter.dataset.calendarMember;render();save();}
    if(toggle) {view=toggle.dataset.calendarView; if(view==='list') selected='';document.querySelectorAll('[data-calendar-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===toggle)));render();}
    if(event) {const row=monthEvents(data.events,month).find(r=>r.id===event.dataset.eventId);if(row)openDetail(eventDetail(row),event);}
  });
  addEventListener('popstate',()=>{if(dialog.open)dialog.close();read();render();});read();render();
  const event=monthEvents(data.events,month).find(r=>r.id===new URLSearchParams(location.search).get('event'));if(event)openDetail(eventDetail(event));
}
if(screen==='music') {
  const cards=[...byId('album-list').children];
  byId('album-sort').addEventListener('change',e=>(e.target.value==='newest'?cards:[...cards].reverse()).forEach(card=>byId('album-list').appendChild(card)));
}
// Failed third-party photos keep a quiet, explicit fallback instead of a broken image icon.
document.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{if(img.closest('.sa-member-photo')) {img.src='/images/members/seeya-members-character.png';img.alt='씨야 멤버 일러스트 · 프로필 사진을 불러오지 못했어요';} else {img.classList.add('sa-image-unavailable');img.alt=img.alt+' · 이미지를 불러오지 못했어요';}}, {once:true}));
