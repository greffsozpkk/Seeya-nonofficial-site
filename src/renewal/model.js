'use strict';
const {chaptersFor}=require('../shared/stage-chapters');
const calendar = require('../shared/calendar-data');
const types = require('../data/archive-types.json');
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
