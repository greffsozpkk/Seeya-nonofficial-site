'use strict';
const { groups, items, previewHref } = require('./navigation');
const {footer} = require('./footer');
const {renderHomeDays}=require('./home-days');
const archiveTypes = require('../data/archive-types.json');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const paths = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  archive: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  calendar: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6 6 18',
  arrow: 'M5 12h14M14 7l5 5-5 5'
};
const icon = key => `<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key] || paths.arrow}"></path></svg>`;
const brand = () => `<a class="sa-brand" href="${previewHref('home')}" aria-label="씨야 아카이브 홈"><img src="/renewal/test/assets/seeya-archive-logo.svg" alt="SEEYA UNOFFICIAL ARCHIVE"></a>`;
function navigation(label, active) {
  return `<nav class="sa-menu-groups" aria-label="${label}">${groups.map(group => `<section role="group" aria-label="${esc(group.title)}"><p class="sa-nav-group" aria-hidden="true">${esc(group.title)}</p>${group.items.map(item => `<a class="sa-nav-item" href="${previewHref(item.key)}" data-nav-key="${item.key}"${item.key === active ? ' aria-current="page"' : ''}>${item.label}</a>`).join('')}</section>`).join('')}</nav>`;
}
function recordRows(rows) {
  return rows.map(row => `<article class="sa-row" data-record data-search="${esc([row.title, row.program, ...(row.members || [])].join(' '))}" data-members="${esc((row.members || []).join('|'))}">
    <time class="sa-row__date" datetime="${esc(row.date)}"><span>${esc(row.date.slice(0, 4))}</span><strong>${esc(row.date.slice(5).replace('-', '.'))}</strong></time>
    <div class="sa-row__body"><div class="sa-row__meta"><span class="sa-tag">${esc(archiveTypes[row.type] || row.type || '기록')}</span>${(row.members || []).map(member => `<span class="sa-tag">${esc(member)}</span>`).join('')}</div><h3 class="sa-row__title">${esc(row.title)}</h3><p class="sa-row__source">${esc(row.source?.label || row.program || '아카이브 기록')}</p></div>
    <a class="sa-link sa-record-source" href="${esc(row.source.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(row.title)} 원본 보기">원본 보기 ${icon('arrow')}</a>
  </article>`).join('');
}
function showcase(rows, total) {
  return `<header class="sa-page-heading"><p class="sa-eyebrow">DESIGN PREVIEW</p><h1 class="sa-h1">공통 화면 미리보기</h1><p class="sa-lede">색과 글꼴, 메뉴와 버튼을 먼저 살펴봐요.</p></header>
  <aside class="sa-preview-note"><strong>1단계 · 공통 디자인</strong><p>메뉴를 누르면 선택 표시와 경로가 바뀌어요. 각 페이지의 본문은 다음 단계에서 차례로 연결해요.</p></aside>
  <section class="sa-card sa-card--soft sa-component-search" aria-labelledby="search-title">
    <div class="sa-section-head"><div class="sa-section-head__titles"><p class="sa-eyebrow">THE ARCHIVE</p><h2 class="sa-h2" id="search-title">기록으로 살펴봐요</h2></div><span class="sa-count">전체 <b>${total.toLocaleString('ko-KR')}</b>개 기록</span></div>
    <p class="sa-lede">최근 기록 ${rows.length}개로 검색창과 필터의 동작을 확인해요.</p>
    <form class="sa-search" id="sample-search"><label class="sa-visually-hidden" for="sample-member">출연 멤버</label><select id="sample-member" name="member"><option value="">전체 멤버</option><option>씨야</option><option>남규리</option><option>김연지</option><option>이보람</option></select><label class="sa-visually-hidden" for="sample-query">기록 제목 또는 프로그램 검색</label><input id="sample-query" name="query" type="search" placeholder="노래·방송·멤버 검색"><button type="submit">검색</button></form>
    <div class="sa-chip-list" aria-label="검색어 추천">${['첫눈이 뭐길래', '한밤의 꿈', '불후의 명곡'].map(term => `<button type="button" class="sa-chip" data-search-term="${term}" aria-pressed="false">${term}</button>`).join('')}<button type="button" class="sa-link" id="clear-search">초기화</button></div>
  </section>
  <section class="sa-card" aria-labelledby="record-title"><div class="sa-section-head"><h2 class="sa-h2--sm" id="record-title">최근 기록</h2><p class="sa-count" id="result-count" role="status" aria-live="polite">${rows.length}개 기록</p></div><div id="sample-results">${recordRows(rows)}</div><p id="sample-empty" class="sa-lede" hidden>일치하는 기록이 없어요. 다른 검색어로 찾아보세요.</p></section>
  <section class="sa-card" aria-labelledby="palette-title"><div class="sa-section-head__titles"><p class="sa-eyebrow">DESIGN SYSTEM</p><h2 class="sa-h2" id="palette-title">따뜻한 색, 또렷한 글씨</h2><p class="sa-lede">같은 색과 글꼴로 모든 테스트 화면을 이어가요.</p></div><div class="sa-swatches">${[['surface', '기본 바탕'], ['surface-soft','강조 카드'], ['surface-tint','선택 영역'], ['plum-deep','주 버튼']].map(([token, name]) => `<div><span class="sa-swatch sa-swatch--${token}" aria-hidden="true"></span><strong>${name}</strong><small>${token}</small></div>`).join('')}</div><div class="sa-button-examples"><button class="sa-btn sa-btn--primary" type="button" data-menu-open aria-controls="renewal-menu" aria-expanded="false">전체 메뉴 열기 ${icon('menu')}</button><button class="sa-btn sa-btn--secondary" type="button" data-font-toggle aria-pressed="false">글자 크게</button></div></section>`;
}
function render({ rows = [], total = 0, key = '', content, script = '', featureCss = '', subpage = '', extraHead = '' }) {
  const label = items.find(item => item.key === key)?.label || ({stages:'곡별 무대',fanchant:'응원법',live:'라이브 도감'}[key] || '공통 디자인');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>${label}${subpage ? " "+subpage : ""} | 씨야 아카이브</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/renewal/test/assets/tokens.css"><link rel="stylesheet" href="/renewal/test/assets/components.css"><link rel="stylesheet" href="/renewal/test/assets/layout.css">${featureCss ? `<link rel="stylesheet" href="/renewal/test/assets/${featureCss}">` : ''}<link rel="stylesheet" href="/renewal/test/assets/pages.css"><link rel="stylesheet" href="/renewal/test/assets/extra.css"><link rel="stylesheet" href="/renewal/test/assets/review.css"><script defer src="/renewal/test/assets/ui.js"></script><script defer src="/renewal/test/assets/client.js"></script>${key==='home'?'<script defer src="/renewal/test/assets/footer-client.js"></script>':''}${script ? `<script defer src="/renewal/test/assets/${script}"></script>` : ''}${extraHead}</head>
  <body class="sa-root" data-screen="${key}"${key==='letters'?' data-page="fan-letters"':''}><a class="sa-skip" href="#renewal-content">본문으로 바로가기</a>
  <aside class="sa-sidebar" aria-label="데스크톱 메뉴"><p class="sa-sidebar-title">전체 메뉴</p>${navigation('주 메뉴', ['stages','fanchant','live'].includes(key)?'music':key)}</aside>
  <div class="sa-shell"><header class="sa-topbar sa-topbar--with-days"><div class="sa-mobile-brand">${brand()}</div><nav class="sa-breadcrumb" aria-label="현재 위치"><a href="${previewHref('home')}" aria-label="씨야 아카이브 홈"><img class="sa-breadcrumb-logo" src="/renewal/test/assets/seeya-archive-logo.svg" alt="SEEYA UNOFFICIAL ARCHIVE"></a><span aria-hidden="true">/</span>${subpage ? `<a href="${previewHref(key)}" data-page-label>${label}</a><span aria-hidden="true">/</span><strong data-subpage>${subpage}</strong>` : `<strong data-page-label>${label}</strong>`}</nav>${renderHomeDays()}<div class="sa-topbar-tools"><button type="button" class="sa-btn sa-btn--secondary sa-font-button" data-font-toggle aria-label="글자 크게" aria-pressed="false"><b aria-hidden="true">가</b><span>글자 크게</span></button><button type="button" class="sa-icon-button sa-mobile-menu-button" data-menu-open aria-label="전체 메뉴 열기" aria-controls="renewal-menu" aria-expanded="false">${icon('menu')}</button></div></header>
  <main class="sa-content" id="renewal-content" tabindex="-1">${content ?? showcase(rows, total)}${key==='home'?footer():''}</main></div>
  <nav class="sa-tabbar" aria-label="모바일 빠른 메뉴">${['home','archive','calendar'].map(tab => `<a href="${previewHref(tab)}" data-nav-key="${tab}"${tab === key ? ' aria-current="page"' : ''}>${icon(tab)}<span>${items.find(item => item.key === tab).label}</span></a>`).join('')}<button type="button" data-menu-open aria-label="전체 메뉴 열기" aria-controls="renewal-menu" aria-expanded="false">${icon('menu')}<span>전체</span></button></nav>
  <dialog id="renewal-menu" aria-labelledby="menu-title"><div class="sa-dialog-heading"><p id="menu-title" class="sa-h2--sm">전체 메뉴</p><button class="sa-icon-button" type="button" data-menu-close aria-label="전체 메뉴 닫기">${icon('close')}</button></div><div class="sa-dialog-body">${navigation('전체 메뉴', ['stages','fanchant','live'].includes(key)?'music':key)}</div></dialog>
  <script type="application/json" id="renewal-navigation">${JSON.stringify(items).replace(/</g, '\\u003c')}</script></body></html>`;
}
module.exports = { render };
